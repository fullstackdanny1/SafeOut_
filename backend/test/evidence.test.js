import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { withDispatcherContext } from '../src/db/db.js';
import { migrate, resetDb, createDispatcher, closeDb } from './helpers.js';

// Minimal byte sequences with the right file signatures.
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)]);
const WEBM = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(64, 2)]);
const HTML = Buffer.from('<html><script>alert(1)</script></html>');

let oradea, cluj, admin, incident;

before(migrate);
beforeEach(async () => {
  await resetDb();
  oradea = await createDispatcher({ email: 'a@test.local', city: 'Oradea' });
  cluj = await createDispatcher({ email: 'b@test.local', city: 'Cluj' });
  admin = await createDispatcher({ email: 'admin@test.local', city: 'Cluj', role: 'super_admin' });
  incident = (await request(app).post('/incidents').send({ situation_type: 'emergency', city: 'Oradea' })).body;
});
after(closeDb);

const upload = (body, { type = 'photo', mime = 'image/jpeg', token = incident.update_token, id = incident.id } = {}) =>
  request(app).post(`/incidents/${id}/evidence?type=${type}`)
    .set('Content-Type', mime).set('X-Update-Token', token).send(body);

test('the incident owner can upload a photo and an audio clip', async () => {
  const photo = await upload(JPEG);
  assert.equal(photo.status, 201, JSON.stringify(photo.body));
  assert.equal(photo.body.mime_type, 'image/jpeg');
  assert.equal(photo.body.size_bytes, JPEG.length);

  const audio = await upload(WEBM, { type: 'audio', mime: 'audio/webm;codecs=opus' });
  assert.equal(audio.status, 201, JSON.stringify(audio.body));
  assert.equal(audio.body.mime_type, 'audio/webm');
});

test('upload without the incident update_token is refused', async () => {
  const otherIncident = (await request(app).post('/incidents').send({ situation_type: 'emergency', city: 'Cluj' })).body;
  assert.equal((await upload(JPEG, { token: '' })).status, 404);
  assert.equal((await upload(JPEG, { token: otherIncident.update_token })).status, 404);
  assert.equal((await upload(JPEG, { token: incident.share_token })).status, 404);
  assert.equal((await upload(JPEG, { id: 9999 })).status, 404);
});

test('the old URL-based evidence endpoint no longer exists', async () => {
  const res = await request(app).post('/evidence')
    .send({ incident_id: incident.id, file_type: 'photo', storage_url: 'https://x/"><script>alert(1)</script>' });
  assert.equal(res.status, 404);
});

test('wrong media types and fake files are rejected', async () => {
  assert.equal((await upload(HTML, { mime: 'text/html' })).status, 415);
  assert.equal((await upload(HTML, { mime: 'image/jpeg' })).status, 415, 'bytes must match the declared type');
  assert.equal((await upload(WEBM, { type: 'photo', mime: 'audio/webm' })).status, 415, 'audio is not a photo');
  assert.equal((await upload(Buffer.alloc(0))).status, 400, 'empty file');
});

test('files over 5 MB are rejected', async () => {
  const big = Buffer.concat([JPEG, Buffer.alloc(5 * 1024 * 1024)]);
  assert.equal((await upload(big)).status, 413);
});

test('evidence is only visible to dispatchers of the incident\'s city', async () => {
  const { body: ev } = await upload(JPEG);

  const own = await request(app).get('/evidence').set('Authorization', oradea.auth);
  assert.deepEqual(own.body.map((e) => e.id), [ev.id]);
  assert.equal(own.body[0].content, undefined, 'the list never includes file bytes');

  const other = await request(app).get('/evidence').set('Authorization', cluj.auth);
  assert.deepEqual(other.body, []);
  assert.equal((await request(app).get(`/evidence/${ev.id}`).set('Authorization', cluj.auth)).status, 404);
  assert.equal((await request(app).get(`/evidence/${ev.id}/content`).set('Authorization', cluj.auth)).status, 404);

  const all = await request(app).get('/evidence').set('Authorization', admin.auth);
  assert.equal(all.body.length, 1);
});

test('content is served with safe headers', async () => {
  const { body: ev } = await upload(JPEG);
  const res = await request(app).get(`/evidence/${ev.id}/content`).set('Authorization', oradea.auth)
    .buffer(true).parse((r, cb) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => cb(null, Buffer.concat(c))); });
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'image/jpeg');
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.match(res.headers['content-security-policy'], /sandbox/);
  assert.ok(Buffer.compare(res.body, JPEG) === 0);
  assert.equal((await request(app).get(`/evidence/${ev.id}/content`)).status, 401);
});

test('legacy data: URLs are served only when they are real media', async () => {
  const insertLegacy = (url) => withDispatcherContext({ role: 'super_admin' }, (c) =>
    c.query(`INSERT INTO evidence (incident_id, file_type, storage_url) VALUES ($1, 'photo', $2) RETURNING id`, [incident.id, url]));

  const good = (await insertLegacy('data:image/jpeg;base64,' + JPEG.toString('base64'))).rows[0];
  const res = await request(app).get(`/evidence/${good.id}/content`).set('Authorization', oradea.auth);
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'image/jpeg');

  const evil = (await insertLegacy('https://x/"><script>alert(1)</script>')).rows[0];
  assert.equal((await request(app).get(`/evidence/${evil.id}/content`).set('Authorization', oradea.auth)).status, 404);
  const html = (await insertLegacy('data:text/html;base64,' + HTML.toString('base64'))).rows[0];
  assert.equal((await request(app).get(`/evidence/${html.id}/content`).set('Authorization', oradea.auth)).status, 404);
});

test('only a super_admin can set a legal hold', async () => {
  const { body: ev } = await upload(JPEG);
  assert.equal((await request(app).patch(`/evidence/${ev.id}`).set('Authorization', oradea.auth).send({ legal_hold: true })).status, 403);
  const res = await request(app).patch(`/evidence/${ev.id}`).set('Authorization', admin.auth).send({ legal_hold: true });
  assert.equal(res.status, 200);
  assert.equal(res.body.legal_hold, true);
  assert.equal((await request(app).patch(`/evidence/${ev.id}`).set('Authorization', admin.auth).send({ legal_hold: 'yes' })).status, 400);
});
