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

export function assertJwtSecret(env = process.env) {
  const secret = env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set and at least 32 characters long');
  }
}

// RLS is the city boundary. A superuser or BYPASSRLS role ignores every policy, which
// silently gives every dispatcher access to every city.
export async function checkDatabaseRole(pool, { production = process.env.NODE_ENV === 'production' } = {}) {
  const { rows } = await pool.query(
    'SELECT current_user AS name, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user'
  );
  const role = rows[0];
  if (role && (role.rolsuper || role.rolbypassrls)) {
    const message =
      `Database role "${role.name}" is a superuser or has BYPASSRLS, so row-level security ` +
      'is NOT enforced and dispatchers can see every city. Connect as a dedicated role ' +
      '(see README.md, "Database role").';
    if (production) throw new Error(message);
    console.warn(`WARNING: ${message}`);
    return false;
  }
  return true;
}
