import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { migrate, resetDb, createDispatcher, closeDb } from './helpers.js';

let admin, dispatcher;

before(migrate);
beforeEach(async () => {
  await resetDb();
  admin = await createDispatcher({ email: 'admin@test.local', city: 'Oradea', role: 'super_admin' });
  dispatcher = await createDispatcher({ email: 'd@test.local', city: 'Oradea' });
});
after(closeDb);

const isProblem = (res, status) => {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.match(res.headers['content-type'], /application\/problem\+json/);
};

test('invalid situation_type is rejected with 400', async () => {
  const res = await request(app).post('/incidents').send({ situation_type: 'party', city: 'Oradea' });
  isProblem(res, 400);
});

test('missing body is rejected with 400, not 500', async () => {
  isProblem(await request(app).post('/incidents'), 400);
  isProblem(await request(app).post('/incidents').set('Content-Type', 'application/json').send('{bad'), 400);
});

test('out-of-range coordinates are rejected', async () => {
  const res = await request(app).post('/incidents').send({ situation_type: 'emergency', city: 'Oradea', latitude: 123 });
  isProblem(res, 400);
});

test('non-numeric ids are rejected with 400', async () => {
  isProblem(await request(app).patch('/incidents/abc').set('Authorization', dispatcher.auth).send({ status: 'resolved' }), 400);
  isProblem(await request(app).delete('/venues/1;DROP').set('Authorization', admin.auth), 400);
  isProblem(await request(app).patch('/incidents/abc/location').send({}), 400);
});

test('unknown action types are rejected', async () => {
  const inc = await request(app).post('/incidents').send({ situation_type: 'escort', city: 'Oradea' });
  const res = await request(app).post(`/incidents/${inc.body.id}/actions`)
    .set('Authorization', dispatcher.auth).send({ action_type: 'anything' });
  isProblem(res, 400);
});

test('a malformed tracking token is a 404, not a 500', async () => {
  isProblem(await request(app).get('/incidents/track/not-a-uuid'), 404);
});

test('a QR code with a non-existent venue is a 400', async () => {
  const res = await request(app).post('/qrcodes').set('Authorization', admin.auth)
    .send({ code: 'SO-TEST', city: 'Oradea', venue_id: 999 });
  isProblem(res, 400);
});

test('login is case-insensitive on email and rejects missing fields', async () => {
  const ok = await request(app).post('/auth/login').send({ email: 'D@Test.Local', password: 'password123' });
  assert.equal(ok.status, 200);
  const bad = await request(app).post('/auth/login').send({});
  assert.equal(bad.status, 400);
});

test('an admin cannot delete their own account', async () => {
  isProblem(await request(app).delete(`/dispatchers/${admin.id}`).set('Authorization', admin.auth), 400);
});
