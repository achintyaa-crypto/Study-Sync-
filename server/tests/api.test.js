// Integration tests: real Express app + real MongoDB (mongodb-memory-server) through supertest.
// Requires the mongod binary download (works on CI and on a normal dev machine).
import './setup.js';
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app, { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { getJwtSecret } from '../src/config/env.js';
import { UPLOAD_DIR } from '../src/middleware/uploadMiddleware.js';
import User from '../src/models/User.js';
import Note from '../src/models/Note.js';
import Upvote from '../src/models/Upvote.js';
import Comment from '../src/models/Comment.js';
import FlashcardDeck from '../src/models/Flashcard.js';
import Task from '../src/models/Task.js';

let mongod;
let server;
let userCounter = 0;

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

// Create a user straight in the DB (fast) and mint a token for it.
const makeUser = async (role = 'student') => {
  const n = ++userCounter;
  const user = await User.create({ name: `Test User ${n}`, email: `user${n}@example.com`, password: 'password123', role });
  const token = jwt.sign({ id: user._id, role: user.role }, getJwtSecret(), { expiresIn: '1h' });
  return { user, token };
};

const makeNote = (author, overrides = {}) => ({
  title: 'Sample note',
  courseCode: 'TST101',
  description: 'A sample description',
  content: 'Some content that is long enough to matter',
  tags: ['sample'],
  author,
  embedding: new Array(128).fill(0.01),
  ...overrides
});

// Everything lives in one suite so the MongoDB start/stop hooks wrap every test below.
describe('StudySync API (MongoDB)', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongod.getUri();
    await connectDB();
    // Make sure all indexes (notably the unique {user, note} upvote index) exist before tests run.
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
    server = app.listen(0);
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongod.stop();
  });

  describe('registration and roles', () => {
    it('ignores a role sent in the register body', async () => {
      for (const role of ['admin', 'moderator', 'contributor']) {
        const email = `evil-${role}@example.com`;
        const res = await request(server)
          .post('/api/auth/register')
          .send({ name: 'Eve', email, password: 'password123', role });
        assert.equal(res.status, 201);
        assert.equal(res.body.user.role, 'student');
        assert.equal((await User.findOne({ email })).role, 'student');
      }
    });

    it('validates registration input', async () => {
      const bad = [
        { name: 'A', email: 'not-an-email', password: 'password123' },
        { name: 'A', email: 'a@example.com', password: '123' },
        { name: { $ne: 1 }, email: 'a@example.com', password: 'password123' },
        { name: 'A', email: { $ne: '' }, password: 'password123' }
      ];
      for (const body of bad) {
        const res = await request(server).post('/api/auth/register').send(body);
        assert.equal(res.status, 400, JSON.stringify(body));
      }
    });

    it('only an admin can change a role, and not their own', async () => {
      const admin = await makeUser('admin');
      const student = await makeUser('student');
      const target = await makeUser('student');

      const denied = await request(server)
        .patch(`/api/auth/users/${target.user.id}/role`)
        .set(bearer(student.token))
        .send({ role: 'admin' });
      assert.equal(denied.status, 403);
      assert.equal((await User.findById(target.user.id)).role, 'student');

      const anonymous = await request(server).patch(`/api/auth/users/${target.user.id}/role`).send({ role: 'admin' });
      assert.equal(anonymous.status, 401);

      const ok = await request(server)
        .patch(`/api/auth/users/${target.user.id}/role`)
        .set(bearer(admin.token))
        .send({ role: 'moderator' });
      assert.equal(ok.status, 200);
      assert.equal(ok.body.user.role, 'moderator');

      const invalid = await request(server)
        .patch(`/api/auth/users/${target.user.id}/role`)
        .set(bearer(admin.token))
        .send({ role: 'superuser' });
      assert.equal(invalid.status, 400);

      const self = await request(server)
        .patch(`/api/auth/users/${admin.user.id}/role`)
        .set(bearer(admin.token))
        .send({ role: 'student' });
      assert.equal(self.status, 400);
    });
  });

  describe('login', () => {
    it('gives the same answer for an unknown user and a wrong password', async () => {
      const { user } = await makeUser();
      const wrongPassword = await request(server).post('/api/auth/login').send({ email: user.email, password: 'wrong-password' });
      const unknownUser = await request(server).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'wrong-password' });
      assert.equal(wrongPassword.status, 401);
      assert.equal(unknownUser.status, 401);
      assert.equal(wrongPassword.body.message, unknownUser.body.message);
    });

    it('logs in with correct credentials and rejects operator objects as credentials', async () => {
      const { user } = await makeUser();
      const ok = await request(server).post('/api/auth/login').send({ email: user.email, password: 'password123' });
      assert.equal(ok.status, 200);
      assert.ok(ok.body.token);

      const injection = await request(server).post('/api/auth/login').send({ email: { $ne: null }, password: { $ne: null } });
      assert.equal(injection.status, 401);
    });
  });

  describe('authentication is required', () => {
    const protectedRoutes = [
      ['get', '/api/auth/me'],
      ['put', '/api/auth/profile'],
      ['get', '/api/tasks'],
      ['post', '/api/tasks'],
      ['post', '/api/flashcards'],
      ['put', '/api/flashcards/507f1f77bcf86cd799439011/cards/507f1f77bcf86cd799439012'],
      ['delete', '/api/flashcards/507f1f77bcf86cd799439011'],
      ['post', '/api/notes'],
      ['delete', '/api/notes/507f1f77bcf86cd799439011'],
      ['post', '/api/notes/507f1f77bcf86cd799439011/upvote'],
      ['post', '/api/notes/507f1f77bcf86cd799439011/bookmark'],
      ['post', '/api/notes/507f1f77bcf86cd799439011/comments'],
      ['post', '/api/courses']
    ];

    for (const [method, path] of protectedRoutes) {
      it(`${method.toUpperCase()} ${path} -> 401 without a token`, async () => {
        const res = await request(server)[method](path).send({});
        assert.equal(res.status, 401);
      });
    }

    it('rejects a garbage token and a token signed with another secret', async () => {
      const garbage = await request(server).get('/api/auth/me').set(bearer('not.a.jwt'));
      assert.equal(garbage.status, 401);
      const { user } = await makeUser();
      const forged = jwt.sign({ id: user._id }, 'some-other-secret');
      const res = await request(server).get('/api/auth/me').set(bearer(forged));
      assert.equal(res.status, 401);
    });
  });

  describe('flashcard ownership (IDOR)', () => {
    it('only the deck owner or an admin can update a card', async () => {
      const owner = await makeUser();
      const other = await makeUser();
      const admin = await makeUser('admin');

      const created = await request(server)
        .post('/api/flashcards')
        .set(bearer(owner.token))
        .send({ title: 'Owner deck', cards: [{ question: 'Q1', answer: 'A1' }], isPublic: true });
      assert.equal(created.status, 201);
      const deckId = created.body.deck._id;
      const cardId = created.body.deck.cards[0]._id;
      const url = `/api/flashcards/${deckId}/cards/${cardId}`;

      const attack = await request(server).put(url).set(bearer(other.token)).send({ mastery: 'mastered' });
      assert.equal(attack.status, 403);
      const untouched = await FlashcardDeck.findById(deckId);
      assert.equal(untouched.cards[0].mastery, 'new');
      assert.equal(untouched.cards[0].reviewCount, 0);

      const byOwner = await request(server).put(url).set(bearer(owner.token)).send({ mastery: 'review' });
      assert.equal(byOwner.status, 200);
      assert.equal((await FlashcardDeck.findById(deckId)).cards[0].mastery, 'review');

      const byAdmin = await request(server).put(url).set(bearer(admin.token)).send({ mastery: 'mastered' });
      assert.equal(byAdmin.status, 200);

      const badValue = await request(server).put(url).set(bearer(owner.token)).send({ mastery: 'godlike' });
      assert.equal(badValue.status, 400);
    });

    it('other users cannot delete a deck and cannot see private decks', async () => {
      const owner = await makeUser();
      const other = await makeUser();
      const created = await request(server)
        .post('/api/flashcards')
        .set(bearer(owner.token))
        .send({ title: 'Private deck', cards: [{ question: 'Q', answer: 'A' }], isPublic: false });
      const deckId = created.body.deck._id;

      const del = await request(server).delete(`/api/flashcards/${deckId}`).set(bearer(other.token));
      assert.equal(del.status, 403);
      assert.ok(await FlashcardDeck.findById(deckId));

      const list = await request(server).get('/api/flashcards').set(bearer(other.token));
      assert.equal(list.status, 200);
      assert.ok(!list.body.decks.some((d) => d._id === deckId));
      const ownerList = await request(server).get('/api/flashcards').set(bearer(owner.token));
      assert.ok(ownerList.body.decks.some((d) => d._id === deckId));
    });

    it('validates deck input', async () => {
      const { token } = await makeUser();
      const res = await request(server)
        .post('/api/flashcards')
        .set(bearer(token))
        .send({ title: 'x', cards: [{ question: { $ne: 1 }, answer: 'a' }] });
      assert.equal(res.status, 400);
    });
  });

  describe('task ownership', () => {
    it('users cannot read, change or delete each other\'s tasks', async () => {
      const a = await makeUser();
      const b = await makeUser();
      const created = await request(server).post('/api/tasks').set(bearer(a.token)).send({ title: 'A private task' });
      assert.equal(created.status, 201);
      const taskId = created.body.task._id;

      const list = await request(server).get('/api/tasks').set(bearer(b.token));
      assert.ok(!list.body.tasks.some((t) => t._id === taskId));

      const update = await request(server).put(`/api/tasks/${taskId}`).set(bearer(b.token)).send({ status: 'mastered' });
      assert.equal(update.status, 403);
      const del = await request(server).delete(`/api/tasks/${taskId}`).set(bearer(b.token));
      assert.equal(del.status, 403);
      assert.equal((await Task.findById(taskId)).status, 'todo');

      const own = await request(server).put(`/api/tasks/${taskId}`).set(bearer(a.token)).send({ status: 'in-progress' });
      assert.equal(own.status, 200);
    });
  });

  describe('notes search and listing', () => {
    let author;
    before(async () => {
      author = (await makeUser()).user;
      await Note.insertMany([
        makeNote(author._id, { title: 'Big-O (asymptotic) notation', courseCode: 'SRCH1', description: 'Growth rates', upvotesCount: 5 }),
        makeNote(author._id, { title: 'Graph algorithms', courseCode: 'SRCH1', description: 'BFS and DFS', tags: ['graphs'], upvotesCount: 3 }),
        makeNote(author._id, { title: 'Plain unrelated note', courseCode: 'SRCH2', description: 'Nothing special' })
      ]);
      // 60 notes in one course to exercise limit/page clamping (distinct upvotes => stable order)
      await Note.insertMany(
        Array.from({ length: 60 }, (_, i) => makeNote(author._id, { title: `Bulk note ${i}`, courseCode: 'BULK1', upvotesCount: i }))
      );
    });

    it('a "(" query returns 200 with only matching notes, never the unfiltered list', async () => {
      const total = await Note.countDocuments();
      assert.ok(total > 10);
      const res = await request(server).get('/api/notes').query({ query: '(' });
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.notes.length, 1);
      assert.equal(res.body.notes[0].title, 'Big-O (asymptotic) notation');
    });

    it('regex metacharacters are matched literally and never error', async () => {
      for (const q of ['[', '*', '.*', '(a+)+$', '\\', '(((']) {
        const res = await request(server).get('/api/notes').query({ query: q });
        assert.equal(res.status, 200, `query ${q}`);
        assert.equal(res.body.notes.length, 0, `query ${q} must not return unfiltered notes`);
      }
    });

    it('text search finds notes and ranks by keyword when no real embeddings are available', async () => {
      const res = await request(server).get('/api/notes').query({ query: 'graph' });
      assert.equal(res.status, 200);
      assert.equal(res.body.notes[0].title, 'Graph algorithms');
      assert.equal(res.body.ranking, 'keyword');
    });

    it('a very long query is capped, not rejected', async () => {
      const res = await request(server).get('/api/notes').query({ query: 'a'.repeat(10000) });
      assert.equal(res.status, 200);
    });

    it('clamps limit to 1..50 and pages through results', async () => {
      const big = await request(server).get('/api/notes').query({ courseCode: 'BULK1', limit: 1000 });
      assert.equal(big.status, 200);
      assert.equal(big.body.limit, 50);
      assert.equal(big.body.notes.length, 50);
      assert.equal(big.body.total, 60);
      assert.equal(big.body.hasMore, true);

      const second = await request(server).get('/api/notes').query({ courseCode: 'BULK1', limit: 1000, page: 2 });
      assert.equal(second.body.notes.length, 10);
      assert.equal(second.body.hasMore, false);
      const firstIds = new Set(big.body.notes.map((n) => n._id));
      assert.ok(second.body.notes.every((n) => !firstIds.has(n._id)), 'pages must not overlap');

      const zero = await request(server).get('/api/notes').query({ courseCode: 'BULK1', limit: 0 });
      assert.equal(zero.body.limit, 1);
      assert.equal(zero.body.notes.length, 1);
      const negative = await request(server).get('/api/notes').query({ courseCode: 'BULK1', limit: -5 });
      assert.equal(negative.body.limit, 1);
      const junk = await request(server).get('/api/notes').query({ courseCode: 'BULK1', limit: 'abc' });
      assert.equal(junk.body.limit, 30);
    });

    it('default order is most upvoted first and the shape the client relies on is preserved', async () => {
      const res = await request(server).get('/api/notes').query({ courseCode: 'BULK1', limit: 3 });
      assert.deepEqual(res.body.notes.map((n) => n.upvotesCount), [59, 58, 57]);
      const note = res.body.notes[0];
      for (const field of ['_id', 'title', 'description', 'courseCode', 'tags', 'upvotesCount', 'viewsCount', 'fileType', 'author']) {
        assert.ok(field in note, `list item should contain ${field}`);
      }
      assert.equal(typeof note.author.name, 'string');
      assert.ok(!('embedding' in note), 'embedding must not be sent in lists');
      assert.ok(!('content' in note), 'full content must not be sent in lists');
    });

    it('rejects unknown sort fields and operator objects in query parameters', async () => {
      for (const qs of ['sort=password', 'sort[$ne]=1', 'courseCode[$ne]=x', 'department[$gt]=', 'tags[$ne]=x', 'query[$ne]=x', 'semester=abc']) {
        const res = await request(server).get(`/api/notes?${qs}`);
        assert.equal(res.status, 400, qs);
      }
      const ok = await request(server).get('/api/notes?sort=newest&limit=2');
      assert.equal(ok.status, 200);
    });
  });

  describe('note creation', () => {
    it('creates a note, hides the embedding and warns about near-duplicates', async () => {
      const { user, token } = await makeUser();
      const body = { title: 'Dijkstra shortest path', courseCode: 'dup101', description: 'priority queue shortest path graph algorithm', tags: 'graphs, shortest-path' };

      const first = await request(server).post('/api/notes').set(bearer(token)).send(body);
      assert.equal(first.status, 201);
      assert.ok(first.body.note._id);
      assert.ok(!('embedding' in first.body.note));
      assert.equal(first.body.note.courseCode, 'DUP101');
      assert.deepEqual(first.body.note.tags, ['graphs', 'shortest-path']);
      assert.equal(first.body.duplicateWarning, null);
      const stored = await Note.findById(first.body.note._id).select('+embedding');
      assert.ok(stored.embedding.length > 0);
      assert.equal((await User.findById(user.id)).reputationPoints, 70); // 50 default + 20

      const second = await request(server).post('/api/notes').set(bearer(token)).send(body);
      assert.equal(second.status, 201);
      assert.match(second.body.duplicateWarning, /Similar content/);
    });

    it('validates fields', async () => {
      const { token } = await makeUser();
      const base = { title: 'T', courseCode: 'CS1', description: 'D' };
      const cases = [
        { ...base, title: { $ne: 1 } },
        { ...base, courseCode: '<script>' },
        { ...base, semester: '99' },
        { ...base, tags: { a: 1 } },
        { title: 'only a title' }
      ];
      for (const payload of cases) {
        const res = await request(server).post('/api/notes').set(bearer(token)).send(payload);
        assert.equal(res.status, 400, JSON.stringify(payload));
      }
    });
  });

  describe('note detail, bookmarks, comments', () => {
    it('GET /api/notes/:id returns the detail shape and counts views only for signed-in non-authors', async () => {
      const author = await makeUser();
      const reader = await makeUser();
      const note = await Note.create(makeNote(author.user._id, { title: 'Detail note' }));
      await Comment.create({ note: note._id, author: reader.user._id, text: 'Nice' });

      const anonymous = await request(server).get(`/api/notes/${note.id}`);
      assert.equal(anonymous.status, 200);
      assert.equal(anonymous.body.note.title, 'Detail note');
      assert.equal(anonymous.body.note.isUpvoted, false);
      assert.equal(anonymous.body.note.isBookmarked, false);
      assert.equal(anonymous.body.note.comments.length, 1);
      assert.ok(!('embedding' in anonymous.body.note));
      assert.ok(!('email' in anonymous.body.note.author));
      assert.equal((await Note.findById(note.id)).viewsCount, 0, 'anonymous views are not counted');

      await request(server).get(`/api/notes/${note.id}`).set(bearer(author.token));
      assert.equal((await Note.findById(note.id)).viewsCount, 0, 'author views are not counted');

      await request(server).get(`/api/notes/${note.id}`).set(bearer(reader.token));
      assert.equal((await Note.findById(note.id)).viewsCount, 1);
    });

    it('reflects the caller\'s upvote and bookmark state', async () => {
      const author = await makeUser();
      const reader = await makeUser();
      const note = await Note.create(makeNote(author.user._id));

      const up = await request(server).post(`/api/notes/${note.id}/upvote`).set(bearer(reader.token));
      assert.deepEqual([up.status, up.body.isUpvoted, up.body.upvotesCount], [200, true, 1]);
      const bm = await request(server).post(`/api/notes/${note.id}/bookmark`).set(bearer(reader.token));
      assert.deepEqual([bm.status, bm.body.isBookmarked], [200, true]);

      const detail = await request(server).get(`/api/notes/${note.id}`).set(bearer(reader.token));
      assert.equal(detail.body.note.isUpvoted, true);
      assert.equal(detail.body.note.isBookmarked, true);

      const bmOff = await request(server).post(`/api/notes/${note.id}/bookmark`).set(bearer(reader.token));
      assert.equal(bmOff.body.isBookmarked, false);
      const upOff = await request(server).post(`/api/notes/${note.id}/upvote`).set(bearer(reader.token));
      assert.deepEqual([upOff.body.isUpvoted, upOff.body.upvotesCount], [false, 0]);
    });

    it('404s for unknown ids and validates comments', async () => {
      const { token } = await makeUser();
      assert.equal((await request(server).get('/api/notes/507f1f77bcf86cd799439011')).status, 404);
      assert.equal((await request(server).get('/api/notes/not-an-id')).status, 404);
      assert.equal((await request(server).post('/api/notes/507f1f77bcf86cd799439011/upvote').set(bearer(token))).status, 404);
      assert.equal((await request(server).post('/api/notes/507f1f77bcf86cd799439011/bookmark').set(bearer(token))).status, 404);

      const author = await makeUser();
      const note = await Note.create(makeNote(author.user._id));
      const empty = await request(server).post(`/api/notes/${note.id}/comments`).set(bearer(token)).send({ text: '   ' });
      assert.equal(empty.status, 400);
      const object = await request(server).post(`/api/notes/${note.id}/comments`).set(bearer(token)).send({ text: { a: 1 } });
      assert.equal(object.status, 400);
      const ok = await request(server).post(`/api/notes/${note.id}/comments`).set(bearer(token)).send({ text: 'Thanks!' });
      assert.equal(ok.status, 201);
    });
  });

  describe('upvote concurrency', () => {
    it('50 parallel toggles by ONE user keep upvotesCount equal to the number of Upvote rows', async () => {
      const author = await makeUser();
      const voter = await makeUser();
      const note = await Note.create(makeNote(author.user._id));

      const responses = await Promise.all(
        Array.from({ length: 50 }, () => request(server).post(`/api/notes/${note.id}/upvote`).set(bearer(voter.token)))
      );
      const statuses = new Set(responses.map((r) => r.status));
      assert.ok([...statuses].every((s) => s === 200 || s === 409), `unexpected statuses: ${[...statuses]}`);

      const rows = await Upvote.countDocuments({ note: note._id });
      const stored = await Note.findById(note._id);
      assert.equal(stored.upvotesCount, rows, 'counter must equal the number of Upvote rows');
      assert.ok(rows === 0 || rows === 1, 'a single user can never hold more than one vote');
      // every 200 response flipped the vote exactly once, so the parity of 200s decides the final state
      const flips = responses.filter((r) => r.status === 200).length;
      assert.equal(rows, flips % 2);
    });

    it('50 different users voting in parallel produce exactly 50 votes, and un-voting returns to 0', async () => {
      const author = await makeUser();
      const note = await Note.create(makeNote(author.user._id));
      const users = await User.insertMany(
        Array.from({ length: 50 }, (_, i) => ({ name: `Voter ${i}`, email: `voter-${Date.now()}-${i}@example.com`, password: 'password123' }))
      );
      const tokens = users.map((u) => jwt.sign({ id: u._id }, getJwtSecret(), { expiresIn: '1h' }));

      const up = await Promise.all(tokens.map((t) => request(server).post(`/api/notes/${note.id}/upvote`).set(bearer(t))));
      assert.ok(up.every((r) => r.status === 200 && r.body.isUpvoted === true));
      assert.equal(await Upvote.countDocuments({ note: note._id }), 50);
      assert.equal((await Note.findById(note._id)).upvotesCount, 50);

      const down = await Promise.all(tokens.map((t) => request(server).post(`/api/notes/${note.id}/upvote`).set(bearer(t))));
      assert.ok(down.every((r) => r.status === 200 && r.body.isUpvoted === false));
      assert.equal(await Upvote.countDocuments({ note: note._id }), 0);
      assert.equal((await Note.findById(note._id)).upvotesCount, 0);
    });
  });

  describe('uploads', () => {
    const noteFields = { title: 'Upload test', courseCode: 'UP101', description: 'Upload description' };
    const leftovers = () => (fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR) : []);

    const upload = (token, { filename, contentType, data = 'hello world', fields = noteFields }) => {
      let req = request(server).post('/api/notes').set(bearer(token));
      for (const [key, value] of Object.entries(fields)) req = req.field(key, value);
      return req.attach('file', Buffer.from(data), { filename, contentType });
    };

    it('requires authentication before touching the upload', async () => {
      const res = await request(server).post('/api/notes').attach('file', Buffer.from('x'), { filename: 'a.txt', contentType: 'text/plain' });
      assert.equal(res.status, 401);
    });

    it('rejects disallowed types: wrong extension, wrong MIME, double extension', async () => {
      const { token } = await makeUser();
      const before = leftovers();
      const attempts = [
        { filename: 'malware.exe', contentType: 'application/octet-stream' },
        { filename: 'malware.exe', contentType: 'application/pdf' },
        { filename: 'notes.pdf', contentType: 'text/html' },
        { filename: 'notes.pdf.exe', contentType: 'application/pdf' },
        { filename: 'page.html', contentType: 'text/html' }
      ];
      for (const attempt of attempts) {
        const res = await upload(token, attempt);
        assert.equal(res.status, 400, JSON.stringify(attempt));
        assert.match(res.body.message, /Invalid file type/);
      }
      assert.deepEqual(leftovers(), before, 'rejected uploads must not leave files behind');
    });

    it('fails clearly when file storage is not configured and still deletes the temp file', async () => {
      const { token } = await makeUser();
      const noteCountBefore = await Note.countDocuments();
      const before = leftovers();

      const res = await upload(token, { filename: 'notes.txt', contentType: 'text/plain' });
      assert.equal(res.status, 502);
      assert.match(res.body.message, /File storage/);
      assert.equal(await Note.countDocuments(), noteCountBefore, 'no note must be created without its file');
      assert.deepEqual(leftovers(), before, 'temp file must be removed after a failed upload');
    });

    it('deletes the temp file when validation fails after the upload was accepted', async () => {
      const { token } = await makeUser();
      const before = leftovers();
      const res = await upload(token, { filename: 'notes.txt', contentType: 'text/plain', fields: { title: 'No course or description' } });
      assert.equal(res.status, 400);
      assert.deepEqual(leftovers(), before);
    });
  });

  describe('transport and abuse protection', () => {
    it('only allowlisted origins get CORS headers', async () => {
      const allowed = await request(server).get('/api/health').set('Origin', 'https://app.example.test');
      assert.equal(allowed.headers['access-control-allow-origin'], 'https://app.example.test');

      for (const origin of ['https://evil.example', 'https://something.vercel.app', 'https://app.example.test.evil.com']) {
        const res = await request(server).get('/api/health').set('Origin', origin);
        assert.equal(res.status, 200);
        assert.equal(res.headers['access-control-allow-origin'], undefined, origin);
      }

      const preflight = await request(server)
        .options('/api/notes')
        .set('Origin', 'https://evil.example')
        .set('Access-Control-Request-Method', 'POST');
      assert.equal(preflight.headers['access-control-allow-origin'], undefined);
    });

    it('rejects JSON bodies over 1mb', async () => {
      const res = await request(server).post('/api/auth/login').send({ email: 'a@example.com', password: 'x'.repeat(1.5 * 1024 * 1024) });
      assert.equal(res.status, 413);
    });

    it('malformed JSON is a 400, not a 500', async () => {
      const res = await request(server).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
      assert.equal(res.status, 400);
    });

    it('login is rate limited per IP on failed attempts only; register and newsletter have their own limits', async () => {
      const limited = createApp({ rateLimits: { login: 3, register: 2, newsletter: 2 } });
      const { user } = await makeUser();

      // successful logins do not consume the budget
      for (let i = 0; i < 5; i++) {
        const ok = await request(limited).post('/api/auth/login').send({ email: user.email, password: 'password123' });
        assert.equal(ok.status, 200);
      }
      const statuses = [];
      for (let i = 0; i < 5; i++) {
        const res = await request(limited).post('/api/auth/login').send({ email: user.email, password: 'wrong' });
        statuses.push(res.status);
      }
      assert.deepEqual(statuses, [401, 401, 401, 429, 429]);

      const newsletter = [];
      for (let i = 0; i < 3; i++) {
        newsletter.push((await request(limited).post('/api/auth/newsletter').send({ email: `n${i}@example.com` })).status);
      }
      assert.deepEqual(newsletter, [200, 200, 429]);

      const registered = [];
      for (let i = 0; i < 3; i++) {
        registered.push(
          (await request(limited).post('/api/auth/register').send({ name: 'R', email: `rl${i}@example.com`, password: 'password123' })).status
        );
      }
      assert.deepEqual(registered, [201, 201, 429]);
    });
  });
});
