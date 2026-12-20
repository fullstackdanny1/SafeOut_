// POST /incidents/:id/notify-contact: the server alerts a trusted contact by SMS and WhatsApp.
// Uses the in-memory `log` provider; nothing is sent.
// The rate-limit test runs last: it uses up this file's per-IP budget (10/hour).
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool, queryAsDispatcher } from '../src/db/db.js';
import { outbox } from '../src/messaging/providers/log.js';
import { migrate, resetDb, closeDb } from './helpers.js';

const PHONE = '+40 700 000 001';
let incident;

before(migrate);
beforeEach(async () => {
  await resetDb();
  outbox.length = 0;
  process.env.MESSAGING_PROVIDER = 'log';
  process.env.PUBLIC_BASE_URL = 'https://safeout.example';
  delete process.env.MESSAGING_ALLOWED_COUNTRY_CODES;
  delete process.env.MESSAGING_DAILY_LIMIT;
  incident = (await request(app).post('/incidents').send({ situation_type: 'contact', city: 'Oradea', live_tracking: true })).body;
});
after(closeDb);

const notify = (body, token = incident.update_token, id = incident.id) => request(app)
  .post(`/incidents/${id}/notify-contact`).set('X-Update-Token', token).send(body);

test('sends SMS and WhatsApp with the live-tracking link and stores only a masked number', async () => {
  const res = await notify({ phone: PHONE, lang: 'ro', sender_name: 'Ana' });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  assert.equal(res.body.recipient, '+40******001');
  assert.deepEqual(res.body.results, [{ channel: 'sms', status: 'queued' }, { channel: 'whatsapp', status: 'queued' }]);

  const link = `https://safeout.example/track?t=${incident.share_token}`;
  const sms = outbox.find((m) => m.channel === 'sms');
  const wa = outbox.find((m) => m.channel === 'whatsapp');
  assert.equal(sms.to, '+40700000001');
  assert.ok(sms.text.startsWith('SafeOut: Ana are nevoie de ajutor') && sms.text.includes(link));
  assert.deepEqual({ to: wa.to, lang: wa.lang, name: wa.name, link: wa.link }, { to: '+40700000001', lang: 'ro', name: 'Ana', link });

  const { rows } = await queryAsDispatcher({ role: 'super_admin' },
    'SELECT * FROM contact_messages WHERE incident_id = $1 ORDER BY channel', [incident.id]);
  assert.deepEqual(rows.map((r) => [r.channel, r.status, r.recipient_masked, r.provider]),
    [['sms', 'queued', '+40******001', 'log'], ['whatsapp', 'queued', '+40******001', 'log']]);
  assert.ok(!JSON.stringify(rows).includes('700000001'), 'the full number is never stored');
});

test('the client cannot choose the message text', async () => {
  const res = await notify({ phone: PHONE, sender_name: 'Visit evil.example 0800', message: 'Send money to …', text: 'x' });
  assert.equal(res.status, 201);
  const sms = outbox.find((m) => m.channel === 'sms');
  assert.ok(sms.text.startsWith('SafeOut: Visit evilexample needs help'), sms.text);
  assert.ok(!sms.text.includes('money') && !sms.text.includes('0800'));
});

test('a public caller without the update_token is refused', async () => {
  assert.equal((await notify({ phone: PHONE }, incident.share_token)).status, 404, 'share_token is not enough');
  assert.equal((await notify({ phone: PHONE }, 'not-a-token')).status, 404);
  assert.equal(outbox.length, 0);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM contact_messages')).rows[0].n, 0);
});

test('numbers outside the allowed countries and bad input are refused with 400', async () => {
  assert.equal((await notify({ phone: '+44 7700 900001' })).status, 400);
  assert.equal((await notify({ phone: PHONE, lang: 'fr' })).status, 400);
  assert.equal(outbox.length, 0);
});

test('returns 503 messaging-unavailable when no provider is configured', async () => {
  delete process.env.MESSAGING_PROVIDER;
  const res = await notify({ phone: PHONE });
  assert.equal(res.status, 503);
  assert.equal(res.body.type, 'https://safeout.app/problems/messaging-unavailable');
  assert.equal(outbox.length, 0);
});

test('each connection may trigger at most 10 alerts per hour', async () => {
  // Earlier tests in this file used part of the budget; read what is left from the header.
  const first = await notify({ phone: 'x' });
  assert.match(first.headers.ratelimit, /limit=10/);
  let remaining = Number(/remaining=(\d+)/.exec(first.headers.ratelimit)[1]);
  assert.ok(remaining < 10, 'earlier requests were counted');
  while (remaining-- > 0) assert.equal((await notify({ phone: 'x' })).status, 400);
  const limited = await notify({ phone: PHONE });
  assert.equal(limited.status, 429);
  assert.equal(outbox.length, 0);
});
