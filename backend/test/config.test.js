import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import rateLimit from 'express-rate-limit';
import { resolveTrustProxy, assertJwtSecret, checkDatabaseRole } from '../src/config.js';
import { pool } from '../src/db/db.js';

after(() => pool.end());

test('trust proxy defaults to one hop on Fly.io and to none elsewhere', () => {
  assert.equal(resolveTrustProxy({ FLY_APP_NAME: 'safeout' }), 1);
  assert.equal(resolveTrustProxy({}), false);
  assert.equal(resolveTrustProxy({ TRUST_PROXY: '2' }), 2);
  assert.equal(resolveTrustProxy({ TRUST_PROXY: 'false', FLY_APP_NAME: 'x' }), false);
  assert.equal(resolveTrustProxy({ TRUST_PROXY: 'loopback' }), 'loopback');
});

test('behind one proxy, each client gets its own rate-limit bucket', async () => {
  const app = express();
  app.set('trust proxy', resolveTrustProxy({ FLY_APP_NAME: 'safeout' }));
  app.use(rateLimit({ windowMs: 60_000, limit: 1 }));
  app.get('/', (req, res) => res.json({ ip: req.ip }));

  const a = await request(app).get('/').set('X-Forwarded-For', '203.0.113.1');
  const b = await request(app).get('/').set('X-Forwarded-For', '203.0.113.2');
  assert.equal(a.status, 200);
  assert.equal(a.body.ip, '203.0.113.1');
  assert.equal(b.status, 200, 'a second client must not be blocked by the first one');
  const again = await request(app).get('/').set('X-Forwarded-For', '203.0.113.1');
  assert.equal(again.status, 429);
});

test('JWT_SECRET must be present and long enough', () => {
  assert.throws(() => assertJwtSecret({}));
  assert.throws(() => assertJwtSecret({ JWT_SECRET: 'short' }));
  assert.doesNotThrow(() => assertJwtSecret({ JWT_SECRET: 'x'.repeat(32) }));
});

test('the test database role does not bypass row-level security', async () => {
  assert.equal(await checkDatabaseRole(pool, { production: true }), true);
});

test('a role that bypasses RLS is refused in production', async () => {
  const fakePool = { query: async () => ({ rows: [{ name: 'postgres', rolsuper: false, rolbypassrls: true }] }) };
  await assert.rejects(checkDatabaseRole(fakePool, { production: true }), /row-level security/);
  const originalWarn = console.warn; console.warn = () => {};
  try {
    assert.equal(await checkDatabaseRole(fakePool, { production: false }), false);
  } finally { console.warn = originalWarn; }
});
