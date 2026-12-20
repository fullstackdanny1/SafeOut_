import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db/db.js';

after(() => pool.end());

test('every page is served at its clean URL without a redirect', async () => {
  for (const path of ['/', '/pwa', '/track', '/dispatcher', '/poweradmin']) {
    const res = await request(app).get(path + '?q=SO-TEST');
    assert.equal(res.status, 200, path);
    assert.match(res.headers['content-type'], /text\/html/, path);
  }
});

test('the home page is the current victim app (with the contact number field)', async () => {
  const res = await request(app).get('/');
  assert.match(res.text, /id="contactNumber"/);
  assert.match(res.text, /src="\/pwa\/pwa\.js"/);
});

test('pages reference their scripts by absolute path, and the scripts are served', async () => {
  for (const path of ['/pwa/pwa.js', '/dispatcher/dispatcher.js', '/poweradmin/poweradmin.js', '/shared/api-client.js', '/shared/live.js']) {
    assert.equal((await request(app).get(path)).status, 200, path);
  }
  for (const page of ['/', '/dispatcher', '/poweradmin']) {
    const html = (await request(app).get(page)).text;
    assert.doesNotMatch(html, /src="\.{1,2}\//, `${page} must not use relative script paths`);
  }
});

test('the outdated index.html is gone and the old pwa.html URL still works', async () => {
  assert.equal((await request(app).get('/index.html')).status, 404);
  assert.equal((await request(app).get('/pwa/pwa.html?q=SO-TEST')).status, 200);
});
