import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool, queryAsDispatcher } from '../src/db/db.js';
import { migrate, resetDb, createDispatcher, closeDb } from './helpers.js';

let oradea, cluj, incidentId;

before(migrate);
beforeEach(async () => {
  await resetDb();
  oradea = await createDispatcher({ email: 'a@test.local', city: 'Oradea' });
  cluj = await createDispatcher({ email: 'b@test.local', city: 'Cluj' });
  const inc = await request(app).post('/incidents').send({ situation_type: 'emergency', city: 'Oradea' });
  incidentId = inc.body.id;
});
after(closeDb);

// Read as super_admin: a plain pool.query has no RLS context and would see no incidents.
const notesOf = async (id) =>
  (await queryAsDispatcher({ role: 'super_admin' }, 'SELECT notes FROM incidents WHERE id = $1', [id])).rows[0].notes;
const auditCount = async () => Number((await pool.query('SELECT count(*) FROM audit_log')).rows[0].count);

test('a saved note is stored on the incident and returned in the list', async () => {
  const add = (note) => request(app).post(`/incidents/${incidentId}/actions`)
    .set('Authorization', oradea.auth).send({ action_type: 'note_added', note });
  assert.equal((await add('Security on the way')).status, 201);
  assert.equal((await add('Victim found')).status, 201);

  assert.equal(await notesOf(incidentId), 'Security on the way\nVictim found');
  const list = await request(app).get('/incidents').set('Authorization', oradea.auth);
  assert.equal(list.body[0].notes, 'Security on the way\nVictim found');
  assert.equal(await auditCount(), 2);
});

test('a dispatcher cannot annotate another city\'s incident', async () => {
  const res = await request(app).post(`/incidents/${incidentId}/actions`)
    .set('Authorization', cluj.auth).send({ action_type: 'note_added', note: 'sneaky' });
  assert.equal(res.status, 404);
  assert.equal(await notesOf(incidentId), null);
  assert.equal(await auditCount(), 0);
});

test('actions on a missing incident are not audited', async () => {
  const res = await request(app).post('/incidents/9999/actions')
    .set('Authorization', oradea.auth).send({ action_type: 'called_112' });
  assert.equal(res.status, 404);
  assert.equal(await auditCount(), 0);
});
