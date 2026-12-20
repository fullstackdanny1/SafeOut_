// Unit tests for the messaging building blocks (no database, no network).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone, maskPhone } from '../src/messaging/phone.js';
import { senderName, smsText } from '../src/messaging/templates.js';
import { createTwilioProvider } from '../src/messaging/providers/twilio.js';
import { getMessagingConfig, trackingLink } from '../src/messaging/index.js';

test('phone numbers are normalised to E.164', () => {
  for (const raw of ['+40 700 000 001', '0040700000001', '0700 000 001', '(+40) 700-000.001']) {
    assert.equal(normalizePhone(raw), '+40700000001', raw);
  }
  assert.equal(normalizePhone('+49 1500 0000001', { allowedCountryCodes: ['40', '49'] }), '+4915000000001');
});

test('bad or foreign phone numbers are refused with 400', () => {
  for (const raw of [undefined, '', 'abc', '+40 7<script>', '123', '+40 1', '+0700000001', '1'.repeat(40), 42]) {
    assert.throws(() => normalizePhone(raw), (e) => e.statusCode === 400, String(raw));
  }
  assert.throws(() => normalizePhone('+44 7700 900001'), (e) => e.statusCode === 400, 'country not allowed');
  assert.throws(() => normalizePhone('+44 7700 900001', { allowedCountryCodes: [] }), (e) => e.statusCode === 400);
});

test('masked numbers keep only the country prefix and last three digits', () => {
  assert.equal(maskPhone('+40700000123'), '+40******123');
  assert.ok(!maskPhone('+40712345678').includes('12345'));
});

test('the sender name cannot carry links, digits or markup', () => {
  assert.equal(senderName('Ana-Maria O\'Neil', 'en'), 'Ana-Maria O\'Neil');
  assert.equal(senderName('Ștefan Ţăranu', 'ro'), 'Ștefan Ţăranu');
  assert.equal(senderName('<b>Ion</b> http://evil.example/x 0700', 'ro'), 'bIonb httpevilexamplex');
  assert.equal(senderName('12345 !!!', 'de'), 'Jemand');
  assert.equal(senderName(undefined, 'ro'), 'Cineva');
  assert.equal(senderName({ toString: () => 'x' }, 'en').length <= 30, true);
  assert.equal(senderName('a'.repeat(100), 'en').length, 30);
});

test('SMS texts exist in every language and contain the link', () => {
  for (const lang of ['ro', 'en', 'de']) {
    const text = smsText(lang, 'Ana', 'https://safeout.example/track?t=abc');
    assert.ok(text.includes('Ana') && text.includes('https://safeout.example/track?t=abc'), lang);
  }
});

const TWILIO_ENV = {
  TWILIO_ACCOUNT_SID: 'ACtest000000000000000000000000000',
  TWILIO_AUTH_TOKEN: 'fake-auth-token',
  TWILIO_SMS_FROM: '+15005550006',
  TWILIO_WHATSAPP_FROM: 'whatsapp:+15005550006',
  TWILIO_WHATSAPP_CONTENT_SID_EN: 'HXen',
  TWILIO_WHATSAPP_CONTENT_SID_RO: 'HXro',
};

function fakeFetch(responder) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init, form: Object.fromEntries(new URLSearchParams(init.body)) });
    return responder(calls.length);
  };
  fn.calls = calls;
  return fn;
}
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('the Twilio adapter sends SMS with basic auth and form fields', async () => {
  const fetchImpl = fakeFetch(() => json(201, { sid: 'SM123' }));
  const twilio = createTwilioProvider(TWILIO_ENV, fetchImpl);
  assert.deepEqual(twilio.channels, ['sms', 'whatsapp']);
  assert.deepEqual(await twilio.sendSms({ to: '+40700000001', text: 'hello' }), { ok: true, providerMessageId: 'SM123' });

  const [call] = fetchImpl.calls;
  assert.equal(call.url, `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ENV.TWILIO_ACCOUNT_SID}/Messages.json`);
  assert.equal(call.init.method, 'POST');
  assert.equal(call.init.headers.Authorization,
    'Basic ' + Buffer.from(`${TWILIO_ENV.TWILIO_ACCOUNT_SID}:fake-auth-token`).toString('base64'));
  assert.deepEqual(call.form, { To: '+40700000001', Body: 'hello', From: '+15005550006' });
});

test('the Twilio adapter sends WhatsApp through the approved template', async () => {
  const fetchImpl = fakeFetch(() => json(201, { sid: 'SM456' }));
  const twilio = createTwilioProvider(TWILIO_ENV, fetchImpl);
  await twilio.sendWhatsApp({ to: '+40700000001', lang: 'ro', name: 'Ana', link: 'https://x.example/track?t=1' });
  await twilio.sendWhatsApp({ to: '+40700000001', lang: 'de', name: 'Ana', link: 'https://x.example/track?t=1' });
  const [ro, de] = fetchImpl.calls.map((c) => c.form);
  assert.deepEqual(ro, {
    To: 'whatsapp:+40700000001', From: 'whatsapp:+15005550006', ContentSid: 'HXro',
    ContentVariables: JSON.stringify({ 1: 'Ana', 2: 'https://x.example/track?t=1' }),
  });
  assert.equal(de.ContentSid, 'HXen', 'falls back to the English template');
});

test('Twilio errors are reported, not thrown', async () => {
  const twilio = (responder) => createTwilioProvider(TWILIO_ENV, fakeFetch(responder));
  assert.deepEqual(await twilio(() => json(400, { code: 21211, message: 'bad To' })).sendSms({ to: '+40700000001', text: 'x' }),
    { ok: false, errorCode: '21211' });
  assert.deepEqual(await twilio(() => new Response('oops', { status: 500 })).sendSms({ to: '+40700000001', text: 'x' }),
    { ok: false, errorCode: 'http_500' });
  assert.deepEqual(await twilio(() => { throw new TypeError('fetch failed'); }).sendSms({ to: '+40700000001', text: 'x' }),
    { ok: false, errorCode: 'network_error' });
});

test('the Twilio adapter only offers channels it is configured for', () => {
  assert.equal(createTwilioProvider({}), null);
  const smsOnly = createTwilioProvider({ ...TWILIO_ENV, TWILIO_WHATSAPP_FROM: '' });
  assert.deepEqual(smsOnly.channels, ['sms']);
  const waOnly = createTwilioProvider({ ...TWILIO_ENV, TWILIO_SMS_FROM: '' });
  assert.deepEqual(waOnly.channels, ['whatsapp']);
});

test('messaging configuration is refused when unsafe or incomplete', () => {
  const base = { MESSAGING_PROVIDER: 'log', PUBLIC_BASE_URL: 'https://safeout.example', NODE_ENV: 'development' };
  assert.ok(getMessagingConfig(base));
  assert.equal(getMessagingConfig({ ...base, MESSAGING_PROVIDER: '' }), null);
  assert.equal(getMessagingConfig({ ...base, MESSAGING_PROVIDER: 'carrier-pigeon' }), null);
  assert.equal(getMessagingConfig({ ...base, NODE_ENV: 'production' }), null, 'log provider never in production');
  assert.equal(getMessagingConfig({ ...base, PUBLIC_BASE_URL: 'http://safeout.example' }), null, 'https only');
  assert.equal(getMessagingConfig({ ...base, PUBLIC_BASE_URL: 'not a url' }), null);
  assert.equal(getMessagingConfig({ ...base, MESSAGING_PROVIDER: 'twilio' }), null, 'twilio without credentials');

  const cfg = getMessagingConfig({ ...base, PUBLIC_BASE_URL: 'https://safeout.example/some/path',
    MESSAGING_ALLOWED_COUNTRY_CODES: '40, 49,abc', MESSAGING_DAILY_LIMIT: '12' });
  assert.equal(cfg.baseUrl, 'https://safeout.example');
  assert.deepEqual(cfg.allowedCountryCodes, ['40', '49']);
  assert.equal(cfg.dailyLimit, 12);
  assert.equal(trackingLink(cfg.baseUrl, 'a b'), 'https://safeout.example/track?t=a%20b');
});
