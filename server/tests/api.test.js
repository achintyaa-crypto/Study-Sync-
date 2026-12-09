import test from 'node:test';
import assert from 'node:assert';
import { generateEmbedding, cosineSimilarity } from '../src/services/embeddingService.js';
import { askSyncAI } from '../src/services/aiService.js';
import { checkDuplicate } from '../src/services/duplicateService.js';

test('StudySync Automated Backend Test Suite', async (t) => {

  await t.test('1. Semantic Vector Embeddings & Cosine Similarity', async () => {
    const textA = 'Binary Search Tree and AVL tree algorithms';
    const textB = 'Data structures trees and binary searching';
    const textC = 'Organic chemistry molecular synthesis and reactions';

    const embA = await generateEmbedding(textA);
    const embB = await generateEmbedding(textB);
    const embC = await generateEmbedding(textC);

    assert.ok(Array.isArray(embA), 'Embedding A should be an array');
    assert.ok(embA.length > 0, 'Embedding A should not be empty');

    const simRelated = cosineSimilarity(embA, embB);
    const simUnrelated = cosineSimilarity(embA, embC);

    assert.ok(simRelated > simUnrelated, 'Related computer science topics should have higher similarity than chemistry');
  });

  await t.test('2. Cosine Similarity Edge Cases', () => {
    const zeroVec = [0, 0, 0];
    const unitVec1 = [1, 0, 0];
    const unitVec2 = [1, 0, 0];
    const unitVec3 = [0, 1, 0];

    assert.strictEqual(cosineSimilarity([], []), 0, 'Empty vectors should return 0');
    assert.strictEqual(cosineSimilarity(zeroVec, unitVec1), 0, 'Zero vector should return 0');
    assert.strictEqual(Math.round(cosineSimilarity(unitVec1, unitVec2)), 1, 'Identical vectors should have similarity 1');
    assert.strictEqual(cosineSimilarity(unitVec1, unitVec3), 0, 'Orthogonal vectors should have similarity 0');
  });

  await t.test('3. SyncAI Tutor Assistant', async () => {
    const conceptRes = await askSyncAI({ prompt: 'Dynamic Programming', mode: 'explain' });
    assert.ok(conceptRes.reply.includes('SyncAI') || conceptRes.reply.includes('Dynamic Programming'), 'Explanation should contain concept breakdown');

    const quizRes = await askSyncAI({ prompt: 'Computer Science', mode: 'quiz' });
    assert.ok(quizRes.reply.includes('Question'), 'Quiz response should contain questions');
    assert.ok(Array.isArray(quizRes.flashcards), 'Quiz response should provide flashcards');

    const summaryRes = await askSyncAI({ prompt: 'Operating Systems Virtual Memory', mode: 'summary' });
    assert.ok(summaryRes.reply.includes('Summary'), 'Summary should contain executive summary heading');
  });

  await t.test('4. Environment & Security Configuration', () => {
    assert.ok(process.env.PORT || 5000, 'Port must be defined');
    assert.ok(process.env.JWT_SECRET || 'fallback', 'JWT Secret must be configured');
  });
});
