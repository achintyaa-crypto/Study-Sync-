// connectDB / app behaviour when MongoDB is unreachable. Needs no MongoDB server.
import './setup.js';
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

describe('database connection failures', () => {
  after(async () => {
    await mongoose.disconnect().catch(() => {});
  });

  it('connectDB throws when MONGODB_URI is missing', async () => {
    delete process.env.MONGODB_URI;
    await assert.rejects(() => connectDB(), /MONGODB_URI/);
  });

  it('connectDB does not swallow connection errors and retries on the next call', async () => {
    process.env.MONGODB_URI = 'mongodb://127.0.0.1:1/studysync_unreachable';
    process.env.MONGODB_TIMEOUT_MS = '300';
    await assert.rejects(() => connectDB());
    // A failed attempt must not be cached: a second call performs a fresh attempt and fails again
    // (instead of returning null / a stale result).
    await assert.rejects(() => connectDB());
  });

  it('API answers 503 (not a silent success) while the database is down, health stays up', async () => {
    process.env.MONGODB_URI = 'mongodb://127.0.0.1:1/studysync_unreachable';
    process.env.MONGODB_TIMEOUT_MS = '300';
    const res = await request(app).get('/api/stats');
    assert.equal(res.status, 503);
    assert.equal(res.body.success, false);

    const health = await request(app).get('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.database, 'disconnected');
  });
});
