import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { migrate, resetDb, createDispatcher, closeDb } from './helpers.js';

let oradea, cluj, admin;

before(migrate);
beforeEach(async () => {
  await resetDb();
  oradea = await createDispatcher({ email: 'a@test.local', city: 'Oradea' });
  cluj = await createDispatcher({ email: 'b@test.local', city: 'Cluj' });
  admin = await createDispatcher({ email: 'admin@test.local', city: 'Oradea', role: 'super_admin' });
});
after(closeDb);

async function createIncident(city) {
  const res = await request(app).post('/incidents').send({ situation_type: 'emergency', city });
  assert.equal(res.status, 201);
  return res.body;
}

test('health check reports the database as connected', async () => {
  const res = await request(app).get('/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.db, 'connected');
});

test('a dispatcher only lists incidents from their own city', async () => {
  await createIncident('Oradea');
  await createIncident('Cluj');

  const res = await request(app).get('/incidents').set('Authorization', oradea.auth);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.map((i) => i.city), ['Oradea']);

  const all = await request(app).get('/incidents').set('Authorization', admin.auth);
  assert.equal(all.body.length, 2);
});

test('a dispatcher cannot change the status of another city\'s incident', async () => {
  const inc = await createIncident('Oradea');
  const res = await request(app).patch(`/incidents/${inc.id}`)
    .set('Authorization', cluj.auth).send({ status: 'acknowledged' });
  assert.equal(res.status, 404);

  const ok = await request(app).patch(`/incidents/${inc.id}`)
    .set('Authorization', oradea.auth).send({ status: 'acknowledged' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.status, 'acknowledged');
});

test('incident endpoints require a valid token', async () => {
  const res = await request(app).get('/incidents');
  assert.equal(res.status, 401);
});
