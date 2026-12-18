// Benchmark for the hardening changes. Run on your machine with:  npm run bench --prefix server
//   (optional) node scripts/bench.js --notes=5000 --runs=30
//
// It starts an in-memory MongoDB (mongodb-memory-server downloads the mongod binary on first
// run), seeds synthetic notes and PRINTS WHAT IT MEASURES. Nothing in here is a stored result.
//
// What is compared:
//   1. notes list queries: explain('executionStats') without vs with the new indexes
//   2. response payload size: full documents vs without embedding vs without embedding+content
//   3. GET /notes/:id: DB operations and wall time, old sequential approach vs the real new controller
//
// Caveat: everything runs against a local in-memory server, so network round-trip time (what makes
// sequential queries slow against MongoDB Atlas) is ~0 here. The number of operations and the
// number of sequential steps are the portable part of the comparison; absolute milliseconds are not.
import process from 'node:process';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'bench-only-secret';

const { default: Note } = await import('../src/models/Note.js');
const { default: User } = await import('../src/models/User.js');
const { default: Comment } = await import('../src/models/Comment.js');
const { default: Upvote } = await import('../src/models/Upvote.js');
const { getNoteById } = await import('../src/controllers/note.controller.js');

const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? Number(hit.split('=')[1]) : fallback;
};
const NOTE_COUNT = arg('notes', 5000);
const RUNS = arg('runs', 20);
const EMBEDDING_DIM = 384; // size of Hugging Face all-MiniLM-L6-v2 vectors
const PAGE_SIZE = 30; // default page size of GET /api/notes

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const fmt = (n, digits = 2) => (Number.isFinite(n) ? n.toFixed(digits) : String(n));
const heading = (text) => console.log(`\n=== ${text} ===`);

// ---------------------------------------------------------------- seeding
const randomEmbedding = () => {
  const v = Array.from({ length: EMBEDDING_DIM }, () => Math.random() * 2 - 1);
  const norm = Math.sqrt(v.reduce((a, x) => a + x * x, 0));
  return v.map((x) => x / norm);
};

const COURSES = Array.from({ length: 20 }, (_, i) => `CS${100 + i * 10}`);
const DEPARTMENTS = ['Computer Science', 'Mathematics', 'Electrical Engineering', 'Mechanical Engineering'];
const WORDS = 'graph tree heap sort queue stack hash dynamic greedy lock thread paging cache matrix vector eigen limit series'.split(' ');
const sentence = (n) => Array.from({ length: n }, () => WORDS[Math.floor(Math.random() * WORDS.length)]).join(' ');

const AUTHOR_COUNT = 50; // notes are spread over 50 authors so the author index is selective

const seed = async (authorId) => {
  const now = Date.now();
  const authorIds = [authorId, ...Array.from({ length: AUTHOR_COUNT - 1 }, () => new mongoose.Types.ObjectId())];
  const docs = Array.from({ length: NOTE_COUNT }, (_, i) => {
    const createdAt = new Date(now - Math.floor(Math.random() * 365 * 24 * 3600 * 1000));
    return {
      title: `Note ${i}: ${sentence(4)}`,
      courseCode: COURSES[i % COURSES.length],
      courseTitle: '',
      department: DEPARTMENTS[i % DEPARTMENTS.length],
      semester: (i % 8) + 1,
      description: sentence(30),
      content: sentence(500), // ~3 KB of text, like an extracted PDF excerpt
      fileUrl: '',
      fileName: '',
      fileType: 'pdf',
      fileSize: 0,
      tags: [WORDS[i % WORDS.length], WORDS[(i * 7) % WORDS.length]],
      author: authorIds[i % AUTHOR_COUNT],
      upvotesCount: Math.floor(Math.random() * 200),
      viewsCount: Math.floor(Math.random() * 1000),
      downloadsCount: 0,
      isApproved: true,
      embedding: randomEmbedding(),
      textHash: '',
      createdAt,
      updatedAt: createdAt,
      __v: 0
    };
  });
  // Raw driver insert: bypasses mongoose validation/hooks for speed.
  for (let i = 0; i < docs.length; i += 500) {
    await Note.collection.insertMany(docs.slice(i, i + 500));
  }
};

// ---------------------------------------------------------------- 1. explain()
const UPVOTE_SORT = { upvotesCount: -1, createdAt: -1, _id: -1 };
const QUERIES = [
  { label: 'list (isApproved, sort upvotes)', filter: { isApproved: true }, sort: UPVOTE_SORT },
  { label: `list for one course (${COURSES[2]})`, filter: { isApproved: true, courseCode: COURSES[2] }, sort: UPVOTE_SORT },
  { label: 'notes by one author (1 of 50 authors)', filter: { author: null /* filled in later */ }, sort: { createdAt: -1 } }
];

const describePlan = (plan) => {
  const text = JSON.stringify(plan);
  const indexName = /"indexName":"([^"]+)"/.exec(text)?.[1];
  return [
    text.includes('COLLSCAN') ? 'COLLSCAN' : null,
    text.includes('IXSCAN') ? `IXSCAN(${indexName})` : null,
    /"stage":"SORT"/.test(text) ? 'in-memory SORT' : null
  ]
    .filter(Boolean)
    .join(' + ');
};

const explainQuery = async ({ filter, sort }) => {
  const explain = await Note.collection
    .find(filter, { projection: { embedding: 0, content: 0 } })
    .sort(sort)
    .limit(PAGE_SIZE)
    .explain('executionStats');
  const stats = explain.executionStats;
  return {
    docsExamined: stats.totalDocsExamined,
    keysExamined: stats.totalKeysExamined,
    returned: stats.nReturned,
    executionTimeMillis: stats.executionTimeMillis,
    plan: describePlan(explain.queryPlanner.winningPlan)
  };
};

const timeQuery = async ({ filter, sort }) => {
  const times = [];
  for (let i = 0; i < RUNS; i++) {
    const t0 = performance.now();
    await Note.collection.find(filter, { projection: { embedding: 0, content: 0 } }).sort(sort).limit(PAGE_SIZE).toArray();
    times.push(performance.now() - t0);
  }
  return median(times);
};

const indexSpecs = () =>
  Note.schema.indexes().map(([key, options]) => ({ key, ...options }));

const benchIndexes = async (authorId) => {
  heading(`1. Notes list queries (${NOTE_COUNT} notes, limit ${PAGE_SIZE}): explain('executionStats')`);
  QUERIES[2].filter.author = authorId;
  console.log('Indexes defined on the Note schema now:');
  indexSpecs().forEach((s) => console.log('  ', JSON.stringify(s.key)));
  console.log('"Without" = only the default _id index (the previous schema only had a $text index, which none of these queries can use).');

  await Note.collection.dropIndexes().catch(() => {}); // keeps _id
  const without = [];
  for (const q of QUERIES) without.push({ ...(await explainQuery(q)), medianMs: await timeQuery(q) });

  await Note.collection.createIndexes(indexSpecs());
  const withIdx = [];
  for (const q of QUERIES) withIdx.push({ ...(await explainQuery(q)), medianMs: await timeQuery(q) });

  QUERIES.forEach((q, i) => {
    console.log(`\n${q.label}`);
    for (const [name, r] of [['without new indexes', without[i]], ['with new indexes   ', withIdx[i]]]) {
      console.log(
        `  ${name}: docsExamined=${r.docsExamined} keysExamined=${r.keysExamined} returned=${r.returned} ` +
          `executionTimeMillis=${r.executionTimeMillis} medianWall(${RUNS} runs)=${fmt(r.medianMs)}ms plan=${r.plan}`
      );
    }
  });
};

// ---------------------------------------------------------------- 2. payload size
const benchPayload = async () => {
  heading(`2. Response payload for one page (${PAGE_SIZE} notes, JSON bytes, author not populated)`);
  const base = () => Note.find({ isApproved: true }).sort(UPVOTE_SORT).limit(PAGE_SIZE);
  const bytes = (notes) => Buffer.byteLength(JSON.stringify({ success: true, count: notes.length, notes }));

  const full = bytes(await base().lean());
  const noEmbedding = bytes(await base().select('-embedding').lean());
  const lean = bytes(await base().select('-embedding -content').lean());

  console.log(`  full documents (old list response)      : ${full} bytes`);
  console.log(`  .select('-embedding')                   : ${noEmbedding} bytes (${fmt((noEmbedding / full) * 100, 1)}% of full)`);
  console.log(`  .select('-embedding -content') (new)    : ${lean} bytes (${fmt((lean / full) * 100, 1)}% of full)`);
  console.log(`  (embeddings here are synthetic ${EMBEDDING_DIM}-d random vectors; the 128-d fallback vectors are about a third of that)`);
};

// ---------------------------------------------------------------- 3. GET /notes/:id
// The previous implementation, kept verbatim in behaviour: every lookup waits for the previous one.
const getNoteByIdOld = async (noteId, user) => {
  const note = await Note.findById(noteId)
    .populate('author', 'name email university avatar reputationPoints')
    .lean();
  await Note.findByIdAndUpdate(noteId, { $inc: { viewsCount: 1 } });
  const comments = await Comment.find({ note: noteId }).populate('author', 'name avatar university').sort({ createdAt: -1 });
  let isUpvoted = false;
  let isBookmarked = false;
  if (user) {
    isUpvoted = !!(await Upvote.findOne({ user: user.id, note: noteId }));
    const fresh = await User.findById(user.id);
    isBookmarked = !!fresh?.bookmarkedNotes?.some((id) => id.toString() === noteId);
  }
  return { ...note, isUpvoted, isBookmarked, comments };
};

// The real new controller, driven with a minimal fake req/res.
const getNoteByIdNew = async (noteId, user) => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
  await getNoteById({ params: { id: noteId }, user }, res, (err) => { throw err; });
  return res.body.note;
};

const benchGetNote = async (noteId, reader) => {
  heading('3. GET /notes/:id, signed-in reader: database operations and time per request');
  let ops = 0;
  mongoose.set('debug', () => { ops++; });

  const measure = async (fn) => {
    const opCounts = [];
    const times = [];
    for (let i = 0; i < RUNS; i++) {
      ops = 0;
      const t0 = performance.now();
      await fn(noteId, reader);
      times.push(performance.now() - t0);
      opCounts.push(ops);
    }
    return { ops: median(opCounts), medianMs: median(times) };
  };

  const oldResult = await measure(getNoteByIdOld);
  const newResult = await measure(getNoteByIdNew);
  mongoose.set('debug', false);

  console.log(`  old (sequential)   : ${oldResult.ops} DB operations (populate counts as an extra query), median ${fmt(oldResult.medianMs)}ms`);
  console.log(`  new (concurrent)   : ${newResult.ops} DB operations, median ${fmt(newResult.medianMs)}ms`);
  console.log('  Sequential steps (each waits one network round trip to the database):');
  console.log('    old: note -> author populate -> view update -> comments -> comment authors -> upvote -> user  (7 in a row)');
  console.log('    new: [note + comments + upvote + view update run together] -> populates                     (2 in a row)');
  console.log('  On a local in-memory server a round trip is ~0 ms, so expect little wall-clock difference here;');
  console.log('  against a remote cluster the saving is roughly (sequential steps removed) x (round-trip time).');
};

// ---------------------------------------------------------------- main
const main = async () => {
  console.log(`Starting in-memory MongoDB (first run downloads the mongod binary)...`);
  const mongod = await MongoMemoryServer.create();
  try {
    await mongoose.connect(mongod.getUri(), { autoIndex: false });
    const info = await mongoose.connection.db.admin().serverInfo();
    console.log(`MongoDB ${info.version}, Node ${process.version}, notes=${NOTE_COUNT}, runs=${RUNS}`);

    const author = await User.create({ name: 'Bench Author', email: 'author@bench.test', password: 'benchpass1' });
    const reader = await User.create({ name: 'Bench Reader', email: 'reader@bench.test', password: 'benchpass1' });
    console.log('Seeding notes...');
    await seed(author._id);

    // One note with comments, an upvote and a bookmark for the GET /notes/:id comparison.
    const target = await Note.findOne({ isApproved: true, author: author._id }).select('_id').lean();
    await Comment.insertMany(Array.from({ length: 5 }, (_, i) => ({ note: target._id, author: author._id, text: `Comment ${i}` })));
    await Upvote.create({ user: reader._id, note: target._id });
    await User.updateOne({ _id: reader._id }, { $addToSet: { bookmarkedNotes: target._id } });
    const readerDoc = await User.findById(reader._id).select('-password');

    await benchIndexes(author._id);
    await benchPayload();
    await benchGetNote(target._id.toString(), readerDoc);
  } finally {
    await mongoose.disconnect();
    await mongod.stop();
  }
};

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
