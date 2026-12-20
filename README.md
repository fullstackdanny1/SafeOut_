# SafeOut

Zero-install emergency platform: a person scans a SafeOut QR code to call 112/119,
share their live location with a trusted contact, or find the nearest safe place.
City dispatchers handle the incidents, and super admins manage venues, QR codes and accounts.

- Product spec: [`spec.md`](spec.md)
- Contributor and agent guidelines: [`AGENTS.md`](AGENTS.md)
- Current fix plan: [`docs/critical-fixes-spec.md`](docs/critical-fixes-spec.md)

## Running locally

Requires Node 20+ and Postgres 14+.

```bash
cd backend
cp .env.example .env      # then fill in DATABASE_URL and JWT_SECRET
npm ci
npm run migrate
npm start                 # http://localhost:3000
```

| Path | Who uses it |
| --- | --- |
| `/` or `/pwa?q=<qr-code>` | Person in danger (victim app) |
| `/track?t=<share_token>` | Trusted contact following a live location |
| `/dispatcher` | City dispatchers |
| `/poweradmin` | Super admins |

## Database role

City isolation is enforced with Postgres row-level security (RLS). Postgres **skips RLS for
superusers and for roles with `BYPASSRLS`**. On Supabase this includes the default `postgres`
role. The app must therefore connect as a dedicated role, for example (run once as an admin):

```sql
CREATE ROLE safeout_app LOGIN PASSWORD '<strong password>' NOSUPERUSER NOBYPASSRLS NOCREATEROLE;
GRANT USAGE, CREATE ON SCHEMA public TO safeout_app;
-- If the tables already exist, transfer ownership so migrations keep working:
-- ALTER TABLE incidents OWNER TO safeout_app;  (repeat for every table and sequence)
```

At startup the server checks the role it is connected as. In production it refuses to start
if the role bypasses RLS; elsewhere it logs a warning.

## Tests

```bash
cd backend
TEST_DATABASE_URL=postgresql://safeout_app:test@127.0.0.1:5432/safeout_test npm test
```

See [`backend/test/README.md`](backend/test/README.md) for the one-time database setup.
