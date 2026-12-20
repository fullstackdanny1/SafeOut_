// Runtime configuration checks and derived settings.

// How many reverse proxies sit in front of the app. Express needs this to take the
// client IP from X-Forwarded-For; without it every request behind a proxy has the
// proxy's IP and all users share one rate-limit bucket.
// - TRUST_PROXY set: a hop count ("1"), "true"/"false", or an Express trust-proxy string.
// - Unset on Fly.io (FLY_APP_NAME is set by the platform): exactly one proxy hop.
// - Unset elsewhere: trust nothing, so clients cannot spoof their IP.
export function resolveTrustProxy(env = process.env) {
  const raw = env.TRUST_PROXY;
  if (raw === undefined || raw === '') return env.FLY_APP_NAME ? 1 : false;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  if (/^\d+$/.test(raw)) return Number(raw);
  return raw; // e.g. "loopback, 10.0.0.0/8"
}
