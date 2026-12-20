# Feature 1: Automatic WhatsApp and SMS alerts to a trusted contact

- **Status:** Implemented (backend + PWA). Needs a Twilio account, an approved WhatsApp sender and templates before it sends real messages.
- **Scope:** Feature 1 from the owner's feature list, plus making sure the location comes from fresh, high-accuracy positions
- **Out of scope (later features):**
  - Tracking that continues when the tab or browser is closed (2)
  - Tracking without expiry, switched on and off by the user (3)
  - Last known location when offline (3)
  - A trusted-contacts list with revocable links (4)
  - The future native mobile app

## Problem

"Call somebody" currently opens WhatsApp (`wa.me`) or the SMS app (`sms:`) with a prefilled message, which causes three problems:

- **The person has to send it themselves.** They leave SafeOut, find the chat and press send. That's hard or impossible in a real emergency.
- **The location can stop updating.** Opening another app moves SafeOut to the background, so live updates can stop.
- **The message may never be sent.** If the person is interrupted, it doesn't go out at all.

## Goal

The person enters a phone number and taps one button. The **server** sends the alert by SMS and WhatsApp through a messaging API. SafeOut stays open, so live location keeps updating.

## Design

### Provider

- The first adapter is **[Twilio](https://www.twilio.com/docs/messaging)**. One API covers both SMS and WhatsApp, it works in Romania, and it can be called with plain `fetch`, so no SDK is needed.
- Providers sit behind a small interface (`backend/src/messaging/`), so Infobip, Vonage and others can be added without touching the routes.
- A `log` provider (development and tests only) records messages in memory instead of sending them. It is refused when `NODE_ENV=production`.

### Channels

- Both channels are sent at once, **SMS and WhatsApp**: in an emergency, reliability beats cost.
  - SMS reaches any phone.
  - WhatsApp is often seen faster.
- Only channels that are configured are used.
- WhatsApp rules (Meta's, not ours):
  - A business may only start a conversation with a **pre-approved message template**.
  - The template takes two variables: `{{1}}` the sender's name (or a neutral word), `{{2}}` the live-location link.
  - Each language (ro, en, de) needs its own approved template. English is used if a language's template is missing.

### API

`POST /incidents/:id/notify-contact`

- **Auth:** header `X-Update-Token`, the incident's secret update token. Only the device that created the incident has it.
- **Body:** `{ "phone": "+40 7xx xxx xxx", "lang": "ro|en|de", "sender_name": "optional" }`
- **Response 201:** `{ "recipient": "+40******001", "results": [{ "channel": "sms", "status": "queued" }, { "channel": "whatsapp", "status": "failed" }] }`; 502 when no channel was accepted; 429 when a limit is reached.
- **No provider configured:** `503` with `type: .../messaging-unavailable`. The PWA then falls back to the old `wa.me` / `sms:` links, so the feature never breaks.

### Message content: fixed on the server

The client **cannot** send free text; otherwise the endpoint could be used to send spam. The server builds the message from a fixed, translated template:

- **ro:** `SafeOut: {name} are nevoie de ajutor. Urmărește locația live: {link} Sună-l/o acum dacă poți.`
- **en:** `SafeOut: {name} needs help. Follow their live location: {link} Call them now if you can.`
- **de:** `SafeOut: {name} braucht Hilfe. Live-Standort verfolgen: {link} Ruf jetzt an, wenn du kannst.`

Rules:

- `{name}` is the optional sender name: letters, spaces, `-` and `'` only (no digits or dots, so nothing reads as a link), at most 30 characters. Without a name, the neutral words "Cineva" / "Someone" / "Jemand" are used.
- The recipient doesn't know SafeOut's number, so the name is what tells them who needs help.
- `{link}` is `/track?t=<share_token>` on the public base URL (`PUBLIC_BASE_URL`), never taken from the request.

### Abuse protection

The endpoint is public and every message costs money ("SMS pumping" fraud), so all of these limits apply:

| Limit | Value |
| --- | --- |
| Valid incident `update_token` required | always |
| Destination country allowlist | `MESSAGING_ALLOWED_COUNTRY_CODES`, default `40` (Romania) |
| Recipients per incident | 3, each alerted at most twice (one retry) |
| Requests per IP | 10 per hour (dedicated rate limiter) |
| Messages per day, all users | `MESSAGING_DAILY_LIMIT`, default 300 (circuit breaker) |

Twilio's own geo permissions and SMS-pumping protection should also be enabled in its console.

### Phone numbers and privacy (GDPR)

- Numbers are normalised to E.164. A local Romanian `07…` number becomes `+407…`, and `00` becomes `+`.
- The full number is passed to the provider and **never stored**.
- The new `contact_messages` table keeps only: the incident, the channel, a masked number (`+40*******123`), the provider's message id, the status and the error code.
- That table has row-level security following the incident's city, like `evidence`.

### Location accuracy

- Browsers decide whether a position comes from GPS, Wi-Fi or the cell network. A web page can only ask for the best available (`enableHighAccuracy`). The future native app can use the GPS hardware directly.
- Within that limit:
  - Ask for **fresh** positions (`maximumAge: 0`) instead of accepting cached ones up to 30 s old.
  - For a one-off position, keep watching for a few seconds and use the most accurate fix.
  - Send a live update immediately when accuracy improves a lot, not only every 8 s.
  - The server labels a position `gps` only when its accuracy is 50 m or better, and `wifi` otherwise (live updates used to always say `gps`).
- SafeOut does not use IP-based location anywhere.

### Not in this feature

- **Delivery receipts:** status callbacks from the provider. These need a public webhook with signature validation, so they're planned as a follow-up.
- **Showing on the dispatcher screen that a contact was notified.**

## Configuration

| Variable | Purpose |
| --- | --- |
| `MESSAGING_PROVIDER` | `twilio`, `log` (dev/test only) or empty (disabled) |
| `PUBLIC_BASE_URL` | e.g. `https://safeout.fly.dev`, used to build the tracking link |
| `MESSAGING_ALLOWED_COUNTRY_CODES` | comma-separated calling codes, default `40` |
| `MESSAGING_DAILY_LIMIT` | default `300` |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | Twilio credentials (Fly secrets, never in the repo) |
| `TWILIO_SMS_FROM` or `TWILIO_MESSAGING_SERVICE_SID` | SMS sender |
| `TWILIO_WHATSAPP_FROM` | e.g. `whatsapp:+40…` (approved WhatsApp sender) |
| `TWILIO_WHATSAPP_CONTENT_SID_RO` / `_EN` / `_DE` | approved template per language |

## Acceptance criteria

- Tapping "Alert" in the "Call somebody" sheet sends the message without leaving SafeOut, and live location keeps updating.
- The recipient gets an SMS (and a WhatsApp message if configured) with a working live-location link.
- Without the update token, or with a number outside the allowed countries, nothing is sent.
- More than 3 recipients per incident, more than 10 requests per hour from one IP, or going past the daily limit are refused.
- With no provider configured, the old WhatsApp/SMS buttons still work.
- Full phone numbers never appear in the database.
