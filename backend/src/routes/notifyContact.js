import express from 'express';
import rateLimit from 'express-rate-limit';
import { withDispatcherContext } from '../db/db.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { parseId, optionalEnum } from '../utils/validate.js';
import { getMessagingConfig, trackingLink } from '../messaging/index.js';
import { normalizePhone, maskPhone } from '../messaging/phone.js';
import { LANGUAGES, senderName, smsText } from '../messaging/templates.js';

const MAX_RECIPIENTS_PER_INCIDENT = 3;
const MAX_SENDS_PER_RECIPIENT = 2;     // the first alert plus one retry
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Serialises the reservation step so concurrent requests cannot exceed the limits.
const LIMITS_LOCK_KEY = 'safeout.contact_messages.limits';

const PROBLEM_BASE = 'https://safeout.app/problems/';

// Each alert costs money; this is much stricter than the general public API limit.
export const notifyContactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).type('application/problem+json').json({
    type: 'about:blank', title: 'Too many requests', status: 429,
    detail: 'Too many alerts from this connection. Try again later.',
  }),
});

const router = express.Router();

// POST /incidents/:id/notify-contact
// Header X-Update-Token: the incident's update_token (only the device that created it has it).
// Body: { phone, lang?, sender_name? }. The message text is fixed on the server.
router.post('/:id/notify-contact', notifyContactLimiter, asyncHandler(async (req, res) => {
  const incidentId = parseId(req.params.id);
  const body = req.body ?? {};
  const lang = optionalEnum(body.lang, LANGUAGES, 'lang') ?? 'en';
  const token = req.get('X-Update-Token') || '';
  if (!UUID_RE.test(token)) {
    throw new AppError(404, 'Incident not found', 'Incident not found or invalid token');
  }

  const config = getMessagingConfig();
  if (!config) {
    throw new AppError(503, 'Messaging unavailable',
      'Automatic alerts are not configured; open WhatsApp or SMS on the device instead',
      PROBLEM_BASE + 'messaging-unavailable');
  }

  const phone = normalizePhone(body.phone, { allowedCountryCodes: config.allowedCountryCodes });
  const masked = maskPhone(phone);
  const name = senderName(body.sender_name, lang);
  const { provider } = config;
  const channels = provider.channels;

  // 1. Check the token and the limits, and reserve one 'pending' row per channel, in one
  //    transaction. The update_token is the capability; super_admin context finds the
  //    incident without knowing its city.
  const { shareToken, rows } = await withDispatcherContext({ role: 'super_admin', city: '' }, async (client) => {
    const inc = await client.query(
      'SELECT id, share_token FROM incidents WHERE id = $1 AND update_token = $2',
      [incidentId, token]
    );
    if (inc.rowCount === 0) throw new AppError(404, 'Incident not found', 'Incident not found or invalid token');

    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [LIMITS_LOCK_KEY]);

    const usage = await client.query(
      `SELECT count(DISTINCT recipient_masked)::int AS recipients,
              count(DISTINCT created_at) FILTER (WHERE recipient_masked = $2)::int AS sends_to_this
         FROM contact_messages WHERE incident_id = $1`,
      [incidentId, masked]
    );
    const { recipients, sends_to_this: sendsToThis } = usage.rows[0];
    if (sendsToThis === 0 && recipients >= MAX_RECIPIENTS_PER_INCIDENT) {
      throw new AppError(429, 'Too many recipients', `At most ${MAX_RECIPIENTS_PER_INCIDENT} contacts can be alerted per incident`);
    }
    if (sendsToThis >= MAX_SENDS_PER_RECIPIENT) {
      throw new AppError(429, 'Already alerted', 'This contact has already been alerted for this incident');
    }

    const today = await client.query(
      "SELECT count(*)::int AS n FROM contact_messages WHERE created_at > now() - interval '24 hours'"
    );
    if (today.rows[0].n + channels.length > config.dailyLimit) {
      console.error('Messaging daily limit reached; refusing to send more alerts');
      throw new AppError(503, 'Messaging unavailable',
        'Automatic alerts are temporarily unavailable; open WhatsApp or SMS on the device instead',
        PROBLEM_BASE + 'messaging-unavailable');
    }

    const inserted = [];
    for (const channel of channels) {
      const r = await client.query(
        `INSERT INTO contact_messages (incident_id, channel, recipient_masked, provider)
         VALUES ($1, $2, $3, $4) RETURNING id, channel`,
        [incidentId, channel, masked, provider.name]
      );
      inserted.push(r.rows[0]);
    }
    return { shareToken: inc.rows[0].share_token, rows: inserted };
  });

  // 2. Send outside the transaction (provider calls can take seconds), on all channels at once.
  const link = trackingLink(config.baseUrl, shareToken);
  const outcomes = await Promise.all(rows.map(async (row) => {
    let result;
    try {
      result = row.channel === 'sms'
        ? await provider.sendSms({ to: phone, text: smsText(lang, name, link) })
        : await provider.sendWhatsApp({ to: phone, lang, name, link });
    } catch (err) {
      console.error(`Messaging ${row.channel} send failed:`, err && err.message);
      result = { ok: false, errorCode: 'provider_error' };
    }
    return { row, result };
  }));

  // 3. Record the outcome of each channel.
  await withDispatcherContext({ role: 'super_admin', city: '' }, async (client) => {
    for (const { row, result } of outcomes) {
      await client.query(
        'UPDATE contact_messages SET status = $1, provider_message_id = $2, error_code = $3 WHERE id = $4',
        [result.ok ? 'queued' : 'failed', result.providerMessageId ?? null, result.ok ? null : result.errorCode, row.id]
      );
    }
  });

  const results = outcomes.map(({ row, result }) => ({ channel: row.channel, status: result.ok ? 'queued' : 'failed' }));
  if (!results.some((r) => r.status === 'queued')) {
    return res.status(502).type('application/problem+json').json({
      type: PROBLEM_BASE + 'messaging-failed', title: 'Alert not sent', status: 502,
      detail: 'The messaging provider did not accept the alert; open WhatsApp or SMS on the device instead',
      results,
    });
  }
  res.status(201).json({ recipient: masked, results });
}));

export default router;
