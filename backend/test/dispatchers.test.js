import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db/db.js';
import { migrate, resetDb, createDispatcher, closeDb } from './helpers.js';

let dispatcher, admin;

before(migrate);
beforeEach(async () => {
  await resetDb();
  dispatcher = await createDispatcher({ email: 'd@test.local', city: 'Oradea' });
  admin = await createDispatcher({ email: 'admin@test.local', city: 'Oradea', role: 'super_admin' });
});
after(closeDb);

const cityOf = async (id) => (await pool.query('SELECT city FROM dispatchers WHERE id = $1', [id])).rows[0].city;

test('a dispatcher cannot change their own city', async () => {
  const res = await request(app).patch('/dispatchers/me')
    .set('Authorization', dispatcher.auth).send({ city: 'Cluj' });
  assert.equal(res.status, 403);
  assert.equal(await cityOf(dispatcher.id), 'Oradea');
});

test('a dispatcher can still change their display name', async () => {
  const res = await request(app).patch('/dispatchers/me')
    .set('Authorization', dispatcher.auth).send({ full_name: 'New Name' });
  assert.equal(res.status, 200);
  assert.equal(res.body.full_name, 'New Name');
  assert.equal(res.body.city, 'Oradea');
});

test('a super_admin can change their own city', async () => {
  const res = await request(app).patch('/dispatchers/me')
    .set('Authorization', admin.auth).send({ city: 'Cluj' });
  assert.equal(res.status, 200);
  assert.equal(await cityOf(admin.id), 'Cluj');
});

test('only a super_admin can list or delete dispatchers', async () => {
  assert.equal((await request(app).get('/dispatchers').set('Authorization', dispatcher.auth)).status, 403);
  assert.equal((await request(app).delete(`/dispatchers/${admin.id}`).set('Authorization', dispatcher.auth)).status, 403);
});
