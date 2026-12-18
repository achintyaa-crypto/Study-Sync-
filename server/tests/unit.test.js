// Unit tests that need no database.
import './setup.js';
import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { generateEmbedding, generateEmbeddingDetailed, cosineSimilarity } from '../src/services/embeddingService.js';
import { askSyncAI } from '../src/services/aiService.js';
import { parseSearchParams, buildKeywordFilter, SEARCH_LIMITS } from '../src/services/searchService.js';
import { getJwtSecret, getAllowedOrigins } from '../src/config/env.js';
import { isAllowedUpload } from '../src/middleware/uploadMiddleware.js';
import { escapeRegExp, isEmail, isObjectId } from '../src/utils/validate.js';

const withEnv = async (vars, fn) => {
  const saved = {};
  for (const key of Object.keys(vars)) saved[key] = process.env[key];
  try {
    for (const [key, value] of Object.entries(vars)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    return await fn();
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
};

describe('embeddings', () => {
  it('fallback embedding is deterministic, 128-d and labelled as fallback', async () => {
    const a = await generateEmbeddingDetailed('Binary search trees');
    const b = await generateEmbeddingDetailed('Binary search trees');
    assert.equal(a.source, 'fallback');
    assert.equal(a.vector.length, 128);
    assert.deepEqual(a.vector, b.vector);
  });

  it('similar texts score higher than unrelated ones (fallback vectors)', async () => {
    const a = await generateEmbedding('binary search tree and avl tree algorithms');
    const b = await generateEmbedding('data structures trees and binary searching tree');
    const c = await generateEmbedding('organic chemistry molecular synthesis reactions');
    assert.ok(cosineSimilarity(a, b) > cosineSimilarity(a, c));
  });

  it('cosineSimilarity edge cases', () => {
    assert.equal(cosineSimilarity([], []), 0);
    assert.equal(cosineSimilarity([0, 0, 0], [1, 0, 0]), 0);
    assert.ok(Math.abs(cosineSimilarity([1, 0, 0], [1, 0, 0]) - 1) < 1e-9);
    assert.equal(cosineSimilarity([1, 0, 0], [0, 1, 0]), 0);
  });

  it('cosineSimilarity refuses mismatched dimensions instead of truncating', () => {
    assert.throws(() => cosineSimilarity([1, 2, 3], [1, 2]), RangeError);
    assert.throws(() => cosineSimilarity(new Array(128).fill(1), new Array(384).fill(1)), /dimension mismatch/);
  });
});

describe('search parameter parsing', () => {
  it('clamps limit to 1..50 and page to 1..max, with defaults', () => {
    assert.equal(parseSearchParams({ limit: '1000' }).limit, 50);
    assert.equal(parseSearchParams({ limit: '0' }).limit, 1);
    assert.equal(parseSearchParams({ limit: '-7' }).limit, 1);
    assert.equal(parseSearchParams({ limit: 'abc' }).limit, SEARCH_LIMITS.defaultLimit);
    assert.equal(parseSearchParams({}).limit, SEARCH_LIMITS.defaultLimit);
    assert.equal(parseSearchParams({ page: '0' }).page, 1);
    assert.equal(parseSearchParams({ page: '999999' }).page, SEARCH_LIMITS.maxPage);
  });

  it('caps the query length', () => {
    const { query } = parseSearchParams({ query: 'a'.repeat(5000) });
    assert.equal(query.length, SEARCH_LIMITS.maxQueryLength);
  });

  it('whitelists sort fields', () => {
    assert.equal(parseSearchParams({}).sort, 'upvotes');
    assert.equal(parseSearchParams({ query: 'dp' }).sort, 'relevance');
    assert.equal(parseSearchParams({ sort: 'newest' }).sort, 'newest');
    assert.throws(() => parseSearchParams({ sort: 'password' }), { status: 400 });
    assert.throws(() => parseSearchParams({ sort: { $ne: 1 } }), { status: 400 });
  });

  it('rejects non-string values that could carry query operators', () => {
    assert.throws(() => parseSearchParams({ query: { $ne: '' } }), { status: 400 });
    assert.throws(() => parseSearchParams({ courseCode: { $ne: 'x' } }), { status: 400 });
    assert.throws(() => parseSearchParams({ department: ['a'] }), { status: 400 });
    assert.throws(() => parseSearchParams({ tags: { $ne: 'x' } }), { status: 400 });
    assert.throws(() => parseSearchParams({ semester: 'x' }), { status: 400 });
  });

  it('normalises filters', () => {
    const p = parseSearchParams({ courseCode: 'cs201', department: 'All', semester: '3', tags: 'DP, Graphs' });
    assert.equal(p.courseCode, 'CS201');
    assert.equal(p.department, undefined);
    assert.equal(p.semester, 3);
    assert.deepEqual(p.tags, ['dp', 'graphs']);
  });

  it('keyword filter matches user text literally (no regex injection, no throw)', () => {
    for (const hostile of ['(', '[', '*', '.*', '(a+)+$', '\\', 'a|b']) {
      const filter = buildKeywordFilter(hostile); // must not throw
      const titleRegex = filter.$or[0].title;
      assert.ok(titleRegex.test(`x ${hostile} y`), `should match literal ${hostile}`);
    }
    const dotStar = buildKeywordFilter('.*').$or[0].title;
    assert.equal(dotStar.test('anything at all'), false);
    assert.equal(escapeRegExp('a.b*c'), 'a\\.b\\*c');
  });
});

describe('environment config', () => {
  it('getJwtSecret fails fast outside tests when JWT_SECRET is missing', async () => {
    await withEnv({ NODE_ENV: 'production', JWT_SECRET: undefined }, () => {
      assert.throws(() => getJwtSecret(), /JWT_SECRET/);
    });
    await withEnv({ NODE_ENV: 'development', JWT_SECRET: '' }, () => {
      assert.throws(() => getJwtSecret(), /JWT_SECRET/);
    });
  });

  it('getJwtSecret uses the configured secret, and a fixed one only under NODE_ENV=test', async () => {
    await withEnv({ NODE_ENV: 'production', JWT_SECRET: 'abc' }, () => {
      assert.equal(getJwtSecret(), 'abc');
    });
    await withEnv({ NODE_ENV: 'test', JWT_SECRET: undefined }, () => {
      assert.ok(getJwtSecret().length > 10);
    });
  });

  it('CORS allowlist is exact, comma separated, with dev origins only outside production', async () => {
    await withEnv({ NODE_ENV: 'production', CLIENT_URL: 'https://a.example, https://b.example/' }, () => {
      assert.deepEqual(getAllowedOrigins(), ['https://a.example', 'https://b.example']);
    });
    await withEnv({ NODE_ENV: 'development', CLIENT_URL: 'https://a.example' }, () => {
      const origins = getAllowedOrigins();
      assert.ok(origins.includes('https://a.example'));
      assert.ok(origins.includes('http://localhost:5173'));
    });
  });
});

describe('upload filter', () => {
  it('requires an allowed extension AND the matching MIME type', () => {
    assert.equal(isAllowedUpload('notes.pdf', 'application/pdf'), true);
    assert.equal(isAllowedUpload('NOTES.PDF', 'application/pdf'), true);
    assert.equal(isAllowedUpload('notes.md', 'text/markdown'), true);
    assert.equal(isAllowedUpload('notes.pdf', 'text/html'), false); // right extension, wrong MIME
    assert.equal(isAllowedUpload('evil.exe', 'application/pdf'), false); // right MIME, wrong extension
    assert.equal(isAllowedUpload('evil.pdf.exe', 'application/pdf'), false); // extension is anchored
    assert.equal(isAllowedUpload('pdf', 'application/pdf'), false);
    assert.equal(isAllowedUpload('notes.jpg', 'image/png'), false); // extension/MIME must belong together
    assert.equal(isAllowedUpload('x.constructor', 'text/plain'), false);
  });
});

describe('validators', () => {
  it('isEmail / isObjectId', () => {
    assert.equal(isEmail('a@b.co'), true);
    assert.equal(isEmail('a@b'), false);
    assert.equal(isEmail({ $ne: '' }), false);
    assert.equal(isEmail('a'.repeat(300) + '@x.com'), false);
    assert.equal(isObjectId('507f1f77bcf86cd799439011'), true);
    assert.equal(isObjectId('nope'), false);
    assert.equal(isObjectId({ $ne: 1 }), false);
  });
});

test('SyncAI tutor (template based) responds per mode', async () => {
  const concept = await askSyncAI({ prompt: 'Dynamic Programming', mode: 'explain' });
  assert.ok(concept.reply.includes('Dynamic Programming'));

  const quiz = await askSyncAI({ prompt: 'Computer Science', mode: 'quiz' });
  assert.ok(quiz.reply.includes('Question'));
  assert.ok(Array.isArray(quiz.flashcards) && quiz.flashcards.length > 0);

  const summary = await askSyncAI({ prompt: 'Operating Systems Virtual Memory', mode: 'summary' });
  assert.ok(summary.reply.includes('Summary'));
});
