# SafeOut

Zero-install emergency platform: a person scans a SafeOut QR code to call 112/119,
share their live location with a trusted contact, or find the nearest safe place.
City dispatchers handle the incidents, and super admins manage venues, QR codes and accounts.

- Product spec: [`spec.md`](spec.md)
- Contributor and agent guidelines: [`AGENTS.md`](AGENTS.md)
- Current fix plan: [`docs/critical-fixes-spec.md`](docs/critical-fixes-spec.md)
- Product versions and roadmap (Romanian): [`docs/versiuni-produs.md`](docs/versiuni-produs.md)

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

## Automatic alerts (SMS + WhatsApp)

When a victim enters a trusted contact's number, the server texts that person the live-tracking
link by SMS and WhatsApp, so the victim never leaves the page. Sending goes through Twilio and is
off until configured (see the "Automatic alerts" block in `.env.example`). While it is off, or if
sending fails, the app falls back to opening WhatsApp/SMS on the victim's phone.

To turn it on in production:

1. Create a Twilio account and buy a number (or Messaging Service) that can send SMS to Romania.
2. Register a WhatsApp sender and get one message template per language approved, with
   `{{1}}` = the sender's name and `{{2}}` = the tracking link.
3. Set the secrets on Fly:
   `fly secrets set MESSAGING_PROVIDER=twilio PUBLIC_BASE_URL=https://<app>.fly.dev TWILIO_ACCOUNT_SID=… TWILIO_AUTH_TOKEN=… TWILIO_SMS_FROM=… TWILIO_WHATSAPP_FROM=… TWILIO_WHATSAPP_CONTENT_SID_RO=… TWILIO_WHATSAPP_CONTENT_SID_EN=… TWILIO_WHATSAPP_CONTENT_SID_DE=…`
4. Run `npm run migrate` (adds the `contact_messages` table).

Abuse limits: numbers only from `MESSAGING_ALLOWED_COUNTRY_CODES`, 3 contacts per incident,
10 alerts per hour per connection, `MESSAGING_DAILY_LIMIT` messages per day in total. Only a
masked number is stored. Design: [`docs/features/01-automatic-contact-messages.md`](docs/features/01-automatic-contact-messages.md).

## Tests

```bash
cd backend
TEST_DATABASE_URL=postgresql://safeout_app:test@127.0.0.1:5432/safeout_test npm test
```

See [`backend/test/README.md`](backend/test/README.md) for the one-time database setup.
