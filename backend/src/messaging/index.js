// Messaging configuration, read from the environment on each use (cheap, and lets tests
// change it). Returns null when sending is not possible, so callers can tell the client to
// fall back to opening WhatsApp/SMS on the device.
import { createTwilioProvider } from './providers/twilio.js';
import { createLogProvider } from './providers/log.js';

const DEFAULT_DAILY_LIMIT = 300;

export function getMessagingConfig(env = process.env, { fetchImpl } = {}) {
  const providerName = (env.MESSAGING_PROVIDER || '').trim().toLowerCase();
  if (!providerName) return null;

  let provider = null;
  if (providerName === 'twilio') provider = createTwilioProvider(env, fetchImpl);
  else if (providerName === 'log' && env.NODE_ENV !== 'production') provider = createLogProvider();
  if (!provider || provider.channels.length === 0) return null;

  const baseUrl = parsePublicBaseUrl(env.PUBLIC_BASE_URL);
  if (!baseUrl) return null;

  const allowedCountryCodes = (env.MESSAGING_ALLOWED_COUNTRY_CODES || '40')
    .split(',').map((c) => c.trim()).filter((c) => /^[1-9]\d{0,3}$/.test(c));

  const dailyLimit = Number.parseInt(env.MESSAGING_DAILY_LIMIT, 10);

  return {
    provider,
    baseUrl,
    allowedCountryCodes,
    dailyLimit: Number.isFinite(dailyLimit) && dailyLimit >= 0 ? dailyLimit : DEFAULT_DAILY_LIMIT,
  };
}

// The tracking link is built from configuration, never from the request's Host header,
// so a forged header cannot make SafeOut send a link to another site.
function parsePublicBaseUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function trackingLink(baseUrl, shareToken) {
  return `${baseUrl}/track?t=${encodeURIComponent(shareToken)}`;
}
