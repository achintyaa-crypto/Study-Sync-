import Note from '../models/Note.js';
import { generateEmbeddingDetailed, cosineSimilarity } from './embeddingService.js';
import { HttpError, clampInt, escapeRegExp, isNonEmptyString } from '../utils/validate.js';

export const SEARCH_LIMITS = {
  maxQueryLength: 100,
  defaultLimit: 30,
  maxLimit: 50,
  maxPage: 1000,
  // Max notes pulled into memory for keyword/embedding re-ranking of a text query.
  candidateCap: 300,
  maxTags: 10,
  queryTimeoutMs: 5000
};

// Fields that never belong in a list response (the client lists title/description/tags/author/counts).
const LIST_PROJECTION = '-embedding -content';

// `_id` is the final tie-breaker so skip/limit paging is deterministic.
const DB_SORTS = {
  upvotes: { upvotesCount: -1, createdAt: -1, _id: -1 },
  newest: { createdAt: -1, _id: -1 },
  views: { viewsCount: -1, createdAt: -1, _id: -1 }
};
export const ALLOWED_SORTS = ['relevance', ...Object.keys(DB_SORTS)];

const asOptionalString = (value, name, max) => {
  if (value === undefined || value === '') return undefined;
  if (!isNonEmptyString(value, max)) throw new HttpError(400, `Invalid '${name}' parameter`);
  return value.trim();
};

/**
 * Validate and normalise the raw `req.query` of GET /api/notes. Pure function (no DB).
 * Throws HttpError(400) for non-string / malformed values, clamps paging values.
 */
export const parseSearchParams = (raw = {}) => {
  let query = raw.query;
  if (query !== undefined && typeof query !== 'string') throw new HttpError(400, "Invalid 'query' parameter");
  query = (query || '').trim().slice(0, SEARCH_LIMITS.maxQueryLength);

  const courseCode = asOptionalString(raw.courseCode, 'courseCode', 20)?.toUpperCase();
  const department = asOptionalString(raw.department, 'department', 100);

  let semester;
  if (raw.semester !== undefined && raw.semester !== '' && raw.semester !== 'All') {
    semester = Number(raw.semester);
    if (typeof raw.semester !== 'string' || !Number.isInteger(semester) || semester < 1 || semester > 12) {
      throw new HttpError(400, "Invalid 'semester' parameter");
    }
  }

  let tags;
  if (raw.tags !== undefined && raw.tags !== '') {
    const list = Array.isArray(raw.tags) ? raw.tags : typeof raw.tags === 'string' ? raw.tags.split(',') : null;
    if (!list || !list.every((t) => typeof t === 'string')) throw new HttpError(400, "Invalid 'tags' parameter");
    tags = list.map((t) => t.trim().toLowerCase()).filter(Boolean);
    if (tags.length > SEARCH_LIMITS.maxTags || tags.some((t) => t.length > 40)) {
      throw new HttpError(400, "Invalid 'tags' parameter");
    }
    if (tags.length === 0) tags = undefined;
  }

  let sort = raw.sort;
  if (sort === undefined || sort === '') {
    sort = query ? 'relevance' : 'upvotes';
  } else if (typeof sort !== 'string' || !ALLOWED_SORTS.includes(sort)) {
    throw new HttpError(400, `Invalid 'sort' parameter. Allowed: ${ALLOWED_SORTS.join(', ')}`);
  }
  if (sort === 'relevance' && !query) sort = 'upvotes';

  return {
    query,
    courseCode,
    department: department === 'All' ? undefined : department,
    semester,
    tags,
    sort,
    limit: clampInt(raw.limit, { min: 1, max: SEARCH_LIMITS.maxLimit, fallback: SEARCH_LIMITS.defaultLimit }),
    page: clampInt(raw.page, { min: 1, max: SEARCH_LIMITS.maxPage, fallback: 1 })
  };
};

const buildFilter = ({ courseCode, department, semester, tags }) => {
  const filter = { isApproved: true };
  if (courseCode) filter.courseCode = courseCode;
  if (department) filter.department = department;
  if (semester) filter.semester = semester;
  if (tags) filter.tags = { $in: tags };
  return filter;
};

/**
 * Build the keyword filter. The user's text is ESCAPED so it is matched literally:
 * "(" or ".*" can neither throw nor change the pattern's meaning (no ReDoS / regex injection).
 */
export const buildKeywordFilter = (query) => {
  const regex = new RegExp(escapeRegExp(query), 'i');
  return {
    $or: [{ title: regex }, { description: regex }, { courseCode: regex }, { courseTitle: regex }, { tags: regex }]
  };
};

const lexicalBoostFor = (note, lowerQuery) => {
  let boost = 0;
  if (note.title.toLowerCase().includes(lowerQuery)) boost += 0.4;
  if (note.courseCode.toLowerCase().includes(lowerQuery)) boost += 0.3;
  if (note.tags?.some((t) => t.toLowerCase().includes(lowerQuery))) boost += 0.2;
  return boost;
};

/**
 * Keyword search with optional embedding re-rank.
 *
 * Errors are NOT swallowed: a failure propagates (HTTP 500) instead of silently returning
 * unfiltered notes. Returns { notes, total, page, limit, hasMore, ranking } where ranking is
 * 'semantic' (real HF embeddings used for re-ranking), 'keyword' (text-only order) or the DB sort name.
 */
export const hybridSearchNotes = async (params) => {
  const { query, sort, limit, page } = params;
  const filter = buildFilter(params);
  const skip = (page - 1) * limit;
  const maxTimeMS = SEARCH_LIMITS.queryTimeoutMs;

  // Plain list (no text query) or an explicit DB sort: pagination happens in MongoDB.
  if (sort !== 'relevance') {
    const dbFilter = query ? { ...filter, ...buildKeywordFilter(query) } : filter;
    const [notes, total] = await Promise.all([
      Note.find(dbFilter)
        .select(LIST_PROJECTION)
        .populate('author', 'name university avatar')
        .sort(DB_SORTS[sort])
        .skip(skip)
        .limit(limit)
        .maxTimeMS(maxTimeMS)
        .lean(),
      Note.countDocuments(dbFilter).maxTimeMS(maxTimeMS)
    ]);
    return { notes, total, page, limit, hasMore: skip + notes.length < total, ranking: sort };
  }

  // Text query ranked by relevance: bounded candidate pool, scored in memory.
  const { vector: queryEmbedding, source } = await generateEmbeddingDetailed(query);
  // Embedding re-rank only makes sense with real (HF) vectors. The local fallback vectors are a
  // hashed bag-of-words with a different dimension, so in that case we rank by text match only.
  const useEmbeddings = source === 'huggingface' && queryEmbedding.length > 0;

  const candidates = await Note.find({ ...filter, ...buildKeywordFilter(query) })
    .select(useEmbeddings ? '-content' : LIST_PROJECTION)
    .populate('author', 'name university avatar')
    .sort(DB_SORTS.upvotes)
    .limit(SEARCH_LIMITS.candidateCap)
    .maxTimeMS(maxTimeMS)
    .lean();

  const lowerQuery = query.toLowerCase();
  const scored = candidates.map(({ embedding, ...note }) => {
    let semanticScore = 0;
    // Only vectors with the query's dimension are comparable; others get no semantic score.
    if (useEmbeddings && embedding?.length === queryEmbedding.length) {
      semanticScore = cosineSimilarity(queryEmbedding, embedding);
    }
    const lexicalBoost = lexicalBoostFor(note, lowerQuery);
    const combinedScore = useEmbeddings ? semanticScore * 0.6 + lexicalBoost * 0.4 : lexicalBoost;

    return {
      ...note,
      relevanceScore: Number(combinedScore.toFixed(3)),
      semanticMatch: Number(semanticScore.toFixed(3))
    };
  });

  scored.sort(
    (a, b) =>
      b.relevanceScore - a.relevanceScore ||
      (b.upvotesCount || 0) - (a.upvotesCount || 0) ||
      new Date(b.createdAt) - new Date(a.createdAt)
  );

  const notes = scored.slice(skip, skip + limit);
  return {
    notes,
    total: scored.length,
    page,
    limit,
    hasMore: skip + notes.length < scored.length,
    ranking: useEmbeddings ? 'semantic' : 'keyword'
  };
};
