import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { queryAsDispatcher } from '../src/db/db.js';
import { migrate, resetDb, closeDb } from './helpers.js';

let incident;

before(migrate);
beforeEach(async () => {
  await resetDb();
  incident = (await request(app).post('/incidents').send({ situation_type: 'contact', city: 'Oradea', live_tracking: true })).body;
});
after(closeDb);

const update = (body) => request(app).patch(`/incidents/${incident.id}/location`)
  .send({ update_token: incident.update_token, city: 'Oradea', latitude: 47.07, longitude: 21.92, ...body });
const stored = async () => (await queryAsDispatcher({ role: 'super_admin' },
  'SELECT location_method, location_accuracy_m FROM incidents WHERE id = $1', [incident.id])).rows[0];

test('an accurate live fix is labelled gps', async () => {
  assert.equal((await update({ location_accuracy_m: 12 })).status, 204);
  assert.deepEqual(await stored(), { location_method: 'gps', location_accuracy_m: '12' });
});

test('a coarse live fix is not labelled gps', async () => {
  assert.equal((await update({ location_accuracy_m: 900 })).status, 204);
  assert.equal((await stored()).location_method, 'wifi');
  assert.equal((await update({})).status, 204);
  assert.equal((await stored()).location_method, 'wifi', 'unknown accuracy is not gps');
});

test('a live update needs the incident update_token', async () => {
  assert.equal((await update({ update_token: incident.share_token })).status, 404);
});

test('the location time is set when an incident is created with a location', async () => {
  const withFix = (await request(app).post('/incidents').send({
    situation_type: 'contact', city: 'Oradea', latitude: 47.07, longitude: 21.92, location_accuracy_m: 10,
  })).body;
  const tracked = (await request(app).get(`/incidents/track/${withFix.share_token}`)).body;
  assert.ok(tracked.location_updated_at, 'the contact can tell how old the first location is');
  assert.ok(Math.abs(Date.now() - new Date(tracked.location_updated_at).getTime()) < 60000);

  const withoutFix = (await request(app).get(`/incidents/track/${incident.share_token}`)).body;
  assert.equal(withoutFix.location_updated_at, null, 'no location, no location time');
});

test('the tracking link shows the last stored location and when it was taken', async () => {
  assert.equal((await update({ location_accuracy_m: 8 })).status, 204);
  const tracked = (await request(app).get(`/incidents/track/${incident.share_token}`)).body;
  assert.deepEqual(Object.keys(tracked).sort(), ['created_at', 'latitude', 'location_accuracy_m',
    'location_updated_at', 'longitude', 'sharing_stopped_at', 'situation_type', 'status', 'venue_name'],
  'only location fields');
  assert.equal(Number(tracked.latitude), 47.07);
  assert.ok(tracked.location_updated_at);
});

const stop = (body) => request(app).post(`/incidents/${incident.id}/stop-sharing`)
  .send({ update_token: incident.update_token, city: 'Oradea', ...body });

test('stopping the share keeps the last location and refuses new updates', async () => {
  assert.equal((await update({ location_accuracy_m: 8 })).status, 204);
  assert.equal((await stop({})).status, 204);
  assert.equal((await stop({})).status, 204, 'stopping twice is fine');

  const tracked = (await request(app).get(`/incidents/track/${incident.share_token}`)).body;
  assert.ok(tracked.sharing_stopped_at, 'the contact sees that sharing was stopped');
  assert.equal(Number(tracked.latitude), 47.07, 'and still sees the last location');

  const late = await update({ latitude: 46.77, longitude: 23.6 });
  assert.equal(late.status, 409);
  assert.equal(late.body.type, 'https://safeout.app/problems/sharing-stopped');
  assert.equal(Number((await request(app).get(`/incidents/track/${incident.share_token}`)).body.latitude), 47.07);
});

test('only the device that created the incident can stop the share', async () => {
  assert.equal((await stop({ update_token: incident.share_token })).status, 404, 'the contact cannot stop it');
  assert.equal((await stop({ update_token: 'nope' })).status, 400);
  assert.equal((await stop({ city: 'Cluj' })).status, 404, 'another city cannot reach it');
  assert.equal((await request(app).post('/incidents/abc/stop-sharing').send({})).status, 400);
  const tracked = (await request(app).get(`/incidents/track/${incident.share_token}`)).body;
  assert.equal(tracked.sharing_stopped_at, null);
  assert.equal((await update({})).status, 204, 'tracking still works');
});
