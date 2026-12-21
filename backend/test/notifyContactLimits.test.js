// Abuse limits and city isolation for alerts to trusted contacts (separate file, so it
// has its own per-IP rate-limit budget).
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { queryAsDispatcher } from '../src/db/db.js';
import { outbox } from '../src/messaging/providers/log.js';
import { migrate, resetDb, closeDb } from './helpers.js';

let incident;

before(migrate);
beforeEach(async () => {
  await resetDb();
  outbox.length = 0;
  process.env.MESSAGING_PROVIDER = 'log';
  process.env.PUBLIC_BASE_URL = 'https://safeout.example';
  delete process.env.MESSAGING_DAILY_LIMIT;
  incident = (await request(app).post('/incidents').send({ situation_type: 'contact', city: 'Oradea', live_tracking: true })).body;
});
after(closeDb);

const notify = (phone) => request(app).post(`/incidents/${incident.id}/notify-contact`)
  .set('X-Update-Token', incident.update_token).send({ phone });

test('at most 3 contacts per incident, and each contact at most twice', async () => {
  for (const n of [1, 2, 3]) assert.equal((await notify(`+4070000000${n}`)).status, 201);
  const fourth = await notify('+40700000004');
  assert.equal(fourth.status, 429);
  assert.equal(fourth.body.title, 'Too many recipients');

  assert.equal((await notify('0700000001')).status, 201, 'one retry to the same contact is allowed');
  const third = await notify('+40700000001');
  assert.equal(third.status, 429);
  assert.equal(third.body.title, 'Already alerted');
  assert.equal(outbox.length, 8, '4 accepted requests x 2 channels');
});

test('the global daily limit stops sending', async () => {
  process.env.MESSAGING_DAILY_LIMIT = '2';
  assert.equal((await notify('+40700000001')).status, 201);
  const res = await notify('+40700000002');
  assert.equal(res.status, 503);
  assert.equal(res.body.type, 'https://safeout.app/problems/messaging-unavailable');
  assert.equal(outbox.length, 2);
});

test('alert records follow the incident city boundary', async () => {
  assert.equal((await notify('+40700000001')).status, 201);
  const count = async (who) => (await queryAsDispatcher(who,
    'SELECT count(*)::int AS n FROM contact_messages')).rows[0].n;
  assert.equal(await count({ role: 'dispatcher', city: 'Oradea' }), 2);
  assert.equal(await count({ role: 'dispatcher', city: 'Cluj' }), 0, 'another city sees nothing');
  assert.equal(await count({ role: '', city: '' }), 0, 'no context sees nothing');

  await assert.rejects(queryAsDispatcher({ role: 'dispatcher', city: 'Cluj' },
    `INSERT INTO contact_messages (incident_id, channel, recipient_masked, provider)
     VALUES ($1, 'sms', '+40******009', 'log')`, [incident.id]), /row-level security/);
  const upd = await queryAsDispatcher({ role: 'dispatcher', city: 'Oradea' },
    "UPDATE contact_messages SET status = 'failed'");
  assert.equal(upd.rowCount, 0, 'dispatchers cannot rewrite the audit');
});

test('the messaging status tells the page whether automatic sending is on', async () => {
  const on = await request(app).get('/messaging/status');
  assert.equal(on.status, 200);
  assert.deepEqual(on.body, { available: true, channels: ['sms', 'whatsapp'] });

  delete process.env.MESSAGING_PROVIDER;
  assert.deepEqual((await request(app).get('/messaging/status')).body, { available: false, channels: [] });

  process.env.MESSAGING_PROVIDER = 'log';
  process.env.PUBLIC_BASE_URL = 'http://not-https.example';
  assert.deepEqual((await request(app).get('/messaging/status')).body, { available: false, channels: [] },
    'a configuration the endpoint would refuse is reported as off');
});
