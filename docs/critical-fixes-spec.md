# SafeOut: Critical Fixes Specification

- **Status:** Implemented on branch `claude/youthful-fermi-90siu3`, except the steps in 0.1 that need a person (see the status table)
- **Scope:** Critical security issues and broken features found in the December 2026 code review
- **Out of scope:** New features (tracked separately) and the medium/low items in the review's backlog (see section 5)

Each item lists the **problem**, **where** it is, the **fix**, and **acceptance criteria**.

## Implementation status

| Item | Status | Verified by |
| --- | --- | --- |
| 0.1 Hard-coded credentials | Removed from the code. **The password still has to be changed by its owner; it stays in git history.** | grep over the repository |
| 1.1 Evidence XSS | Done | `test/evidence.test.js`, admin viewer checked in Chromium |
| 1.2 Evidence city scoping | Done (RLS on `evidence`, plus a city filter) | `test/evidence.test.js` |
| 1.3 Dispatcher self city change | Done | `test/dispatchers.test.js` |
| 1.4 RLS-bypassing database role | Done (startup check, README) | `test/config.test.js`, manual startup as a superuser |
| 1.5 Missing `JWT_SECRET` | Done | `test/config.test.js`, manual startup |
| 2.1 Rate limit behind Fly proxy | Done | `test/config.test.js` |
| 2.2 Notes not saved | Done | `test/notes.test.js` (fails on the old code), dispatcher UI in Chromium |
| 2.3 Evidence uploads / storage | Done (bytea, interim) | `test/evidence.test.js`, 112 flow in Chromium with fake camera/mic |
| 2.4 Input validation | Done | `test/validation.test.js` |
| 3.1 Admin portal | Done (see the correction in 3.1) | admin portal in Chromium |
| 3.2 Acknowledge/Resolve | Done | dispatcher UI in Chromium |
| 3.3 Notes display | Done | dispatcher UI in Chromium |
| 3.4 112 timing / evidence capture | Done | 112 flow timed in Chromium |
| 3.5 Outdated page at `/` | Done (and no more page redirects) | `test/pages.test.js`, Chromium |
Each item should be its own commit (or small group of related commits) on the development branch, with a message that describes the change.

---

## 0. Immediate action, outside the code

### 0.1 Hard-coded admin credentials in a public repository
- **Problem:** The inline script in `frontend/poweradmin/poweradmin.html` contains an `AUTHORISED` array with a real-looking admin email and a base64-encoded password. Base64 is encoding, not encryption, so the password is effectively public. The repository is a public GitHub fork.
- **Fix:**
  1. The account owner must **change that password now**: in the backend `dispatchers` table and anywhere else it is reused.
  2. Remove the credentials from the code (done as part of 3.1).
  3. Removing them from `HEAD` does **not** remove them from git history. Rewriting history on the public upstream is a team decision. Rotating the password is what actually removes the risk.
- **Acceptance:** The password is changed, and no credentials remain anywhere in the working tree.

---

## 1. Backend: security

### 1.1 Anyone can create evidence that runs code in the admin's browser (stored XSS)
- **Problem:** `POST /evidence` needs no authentication, accepts any `incident_id` (ids are sequential) and any string as `storage_url`. The admin's "View" button writes `storage_url` into a new window with `document.write` (`poweradmin.js` `viewEvidence`). A crafted value runs JavaScript with the admin's session.
- **Where:** `backend/src/routes/evidence.js`, `frontend/poweradmin/poweradmin.js`
- **Fix:**
  - The client must prove it owns the incident. Evidence upload requires the incident's secret `update_token`, which only the victim's device receives when the incident is created.
  - Replace "URL as text" with real binary uploads (see 2.3). The client never supplies a URL that gets rendered.
  - Serve evidence content only from an authenticated endpoint, with a whitelisted `Content-Type` (`image/jpeg|png|webp`, `audio/webm|ogg|mp4|mpeg`), `X-Content-Type-Options: nosniff` and `Content-Security-Policy: sandbox`.
  - In the admin UI, fetch the content with the JWT as a `Blob`, show it through `URL.createObjectURL` in an `<img>`/`<audio>` element, and never use `document.write`.
- **Acceptance:**
  - Uploading without a valid `update_token` for that incident returns `403`/`404`.
  - A payload such as `https://x/"><script>alert(1)</script>` can no longer be stored or run.
  - The admin can still view photos and play audio.

### 1.2 Evidence is not restricted by city
- **Problem:** Any logged-in dispatcher can list and open every city's evidence through `GET /evidence` and `GET /evidence/:id`.
- **Fix:**
  - Join `evidence` with `incidents` and run the query through `queryAsDispatcher`, so the incident row-level security applies.
  - Also add an explicit `WHERE i.city = $city` for non-admins, so the check still holds if row-level security is bypassed.
- **Acceptance:** A dispatcher from city A gets an empty list or `404` for city B's evidence. `super_admin` sees everything.

### 1.3 A dispatcher can switch their own city
- **Problem:** `PATCH /dispatchers/me` accepts `city` from any dispatcher. After logging in again they see another city's incidents. Only the frontend hides the field.
- **Where:** `backend/src/routes/dispatchers.js`
- **Fix:** Only `super_admin` may change `city`. Others get `403`.
- **Acceptance:** A dispatcher sending `{ "city": "X" }` gets `403`, and their city is unchanged.

### 1.4 Database connection may bypass row-level security
- **Problem:** If the app connects as a role with `BYPASSRLS` or superuser rights (for example Supabase's `postgres` role), the city separation silently does nothing.
- **Fix:**
  - At startup, query `pg_roles` for the current user. If `rolsuper` or `rolbypassrls` is true, log a loud warning, and refuse to start when `NODE_ENV=production`.
  - Document how to create a dedicated low-privilege `safeout_app` role in the README.
- **Acceptance:** Starting the app with a privileged role logs the warning. With the dedicated role it starts cleanly.

### 1.5 Missing `JWT_SECRET` is only discovered at first login
- **Fix:** Refuse to start if `JWT_SECRET` is missing or shorter than 32 characters.

---

## 2. Backend: broken features

### 2.1 Rate limiting is shared by every user on Fly.io
- **Problem:** `trust proxy` is not set, so behind Fly's proxy every request appears to come from the same IP. All users share 100 requests per 15 minutes, and once that is spent new emergency incidents are refused.
- **Where:** `backend/src/app.js`
- **Fix:**
  - `app.set('trust proxy', …)` from a `TRUST_PROXY` environment variable.
  - Default to `1` when `FLY_APP_NAME` is set (Fly sets it automatically), and to `false` otherwise, so local clients can't spoof `X-Forwarded-For`.
- **Acceptance:** Behind one proxy, `req.ip` is the real client IP. Limits apply per client.

### 2.2 Dispatcher notes are never saved
- **Problem:** `POST /incidents/:id/actions` runs the `UPDATE incidents SET notes …` statement without the city context, so row-level security matches no rows. The audit entry is still written, so the action looks successful.
- **Where:** `backend/src/routes/incidents.js`, `backend/src/db/db.js`
- **Fix:**
  - Add a `withDispatcherContext(dispatcher, async (client) => …)` helper (one transaction, both `set_config` calls). Keep `queryAsDispatcher` as a thin wrapper around it.
  - Inside one transaction: check that the incident exists and is visible to this dispatcher (`404` if not), append the note, then write the audit entry.
- **Acceptance:** A saved note is stored in `incidents.notes`. Acting on another city's incident returns `404`, and no audit entry is written.

### 2.3 Evidence uploads fail (request body limit) and there is no file storage
- **Problem:** Photos are sent as base64 JSON text. `express.json()` rejects bodies over 100 KB, which a phone photo exceeds. Files are kept as text in `storage_url`.
- **Fix:**
  - Migration: add `content BYTEA`, `mime_type TEXT`, `size_bytes INTEGER` to `evidence`, and make `storage_url` nullable.
  - New endpoint: `POST /incidents/:id/evidence?type=photo|audio`. The raw binary goes in the body (`express.raw`, limit 5 MB, whitelisted MIME types) and the token in the `X-Update-Token` header.
  - `GET /evidence/:id/content`: authenticated and city-scoped. It serves the bytes, and still decodes old `data:` URLs for rows created before this change.
  - Storing files in Postgres is a deliberate interim choice. Moving them to object storage (S3, R2 or Supabase Storage with signed URLs) is listed in the backlog.
- **Acceptance:** A ~2 MB JPEG and a 5 s audio clip upload successfully. Files over 5 MB return `413`, and wrong MIME types return `415`.

### 2.4 Bad input crashes with `500`
- **Fix:**
  - Validate ids as positive integers, `situation_type` against its allowed values, and latitude/longitude as numbers in range.
  - In the error handler, map Postgres errors `22P02` (invalid text), `23514` (check violation) and `23503` (foreign key) to `400`.
- **Acceptance:** Bad input returns `400` in the RFC 9457 problem format, never `500`.

---

## 3. Frontend: broken features

### 3.1 The admin portal runs only the old mock code
- **Correction (found during implementation):** the original review said the module never loaded. That was wrong: Express redirected `/poweradmin` to `/poweradmin/`, so the relative script path worked. The old localStorage script was inside an HTML comment, so it did not run either, but the comment (with the credentials from 0.1) was still sent to every visitor.
- **Problems:**
  - `poweradmin.html` loaded its module by a relative path that only worked because of that redirect.
  - The commented-out legacy script (~530 lines) still shipped the hard-coded credentials (0.1).
  - In the module itself:
    - `window.deleteQR = null`, so the Delete button throws an error.
    - `editVenue` compares a string id with a number id, so editing never works.
    - Venue, dispatcher and QR fields are inserted as unescaped HTML (XSS).
    - Each login starts another `setInterval`, so polls pile up.
    - QR cards read `q.lat`/`q.lng`, but the API fields are `latitude`/`longitude`.
- **Fix:**
  - Delete the commented-out legacy script, and load the module from `/poweradmin/poweradmin.js`.
  - Escape every interpolated value with the shared `esc()` helper.
  - Compare ids as strings, implement `deleteQR` through `DELETE /qrcodes/:id`, and keep a single polling interval that is cleared on logout.
  - Use the safe evidence viewer from 1.1.
- **Acceptance:**
  - The admin page shows real data from the API.
  - Venues can be edited, QR codes deleted, and evidence viewed.
  - A venue named `<img src=x onerror=alert(1)>` displays as plain text.

### 3.2 Dispatcher Acknowledge/Resolve buttons do nothing
- **Problem:** The id read from the card is a string (`"5"`) and the stored incident id is a number (`5`). `S.incidents.find(i => i.id === id)` never matches, so `setStatus` returns immediately.
- **Where:** `frontend/dispatcher/dispatcher.js`
- **Fix:** Compare as strings (`String(i.id) === id`), and also handle the optimistic `S.pending` map.
- **Acceptance:** Acknowledge moves an incident to "acknowledged", and Resolve moves it to History.

### 3.3 Dispatcher never sees saved notes
- **Fix:** Show `incidents.notes` on the incident card (escaped, line breaks kept).
- **Acceptance:** After "Save note", the note appears on the card at the next refresh.

### 3.4 Evidence capture starts too late, and the incident may not be sent
- **Problems:**
  - For 112, the incident is created only after a GPS lookup of up to 15 s, and evidence capture starts only after that. By then the phone has already switched to the dialer.
  - The incident request can also be cut off when the page goes to the background.
- **Where:** `frontend/pwa/pwa.js`, `frontend/shared/api-client.js`
- **Fix:**
  - Create the incident **immediately**, using the QR code's fixed location if there is one (otherwise none), and send it with `fetch(..., { keepalive: true })`.
  - Live tracking then supplies GPS as soon as the first position fix arrives.
  - Start photo/audio capture at the same time. Upload with `canvas.toBlob` and the `MediaRecorder` blob to the new binary endpoint (2.3), with the `update_token`.
- **Known limitation:** Browsers may still pause the camera or microphone once the dialer takes over. Whether to delay dialing to collect evidence is a product decision; the current choice is to never delay the emergency call.
- **Acceptance:** On a desktop browser (no dialer), the incident is created within about 1 s of tapping, and the evidence rows appear with their content.

### 3.5 `/` serves an outdated copy of the victim page
- **Problem:** `frontend/index.html` is an old copy of `pwa.html`. Its "Call somebody" sheet has no phone-number field. `express.static` serves it for `/`.
- **Fix:** Delete `frontend/index.html`, and serve `pwa/pwa.html` at `/` (query string kept, no redirect, so there is no extra delay in an emergency).
- **Acceptance:** `/` and `/pwa` behave the same, and "Call somebody" works at `/`.

---

## 4. Tests and verification

- **App structure:** Split `backend/src/app.js` into `app.js` (builds and exports the app) and `server.js` (calls `listen` and handles graceful shutdown). `npm start` runs `server.js`.
- **Integration tests:** Use `node:test` with `supertest` against a real Postgres. Run the migrations as a role that is **not** superuser and has `NOBYPASSRLS`, so row-level security is really applied. Cover:
  - City separation: a dispatcher from city A can't read, update, annotate or see evidence of city B's incidents (the checkpoint in the backend plan's phase 5).
  - A dispatcher can't change their own city (1.3).
  - Evidence upload needs a valid `update_token`, and the size and MIME limits are enforced (1.1, 2.3).
  - Notes are saved and are scoped to the dispatcher's city (2.2).
  - Invalid input returns `400` (2.4).
- **Scripts:** `npm test` in `backend/`.
- **Manual checks:**
  - Dispatcher: acknowledge and resolve.
  - Admin: real data, venue edit, QR delete, evidence viewer.
  - Victim page at `/`: contact sheet.

---

## 5. Backlog (not part of this spec)

- Tracking links never expire; they should stop working once the incident is resolved.
- Status changes aren't validated (`resolved → pending` is allowed), and every update overwrites `dispatcher_id`.
- Login tokens can't be revoked (a deleted dispatcher keeps access for 8 h). Account suspension isn't implemented, and passwords have no strength rules.
- Unknown QR codes and the default `demo` code create incidents that no dispatcher sees (`"Necunoscut"`) or that are labelled "Demo location".
- "Get me out" doesn't search gendarmerie or pharmacies, and doesn't create an escort incident.
- The incident list has no paging. Dispatchers don't see evidence or contact incidents.
- Error responses mix two formats, and messages mix Romanian and English.
- Deploy:
  - Run migrations as a Fly `release_command`.
  - Run the container as a non-root user without dev dependencies.
  - Use a rate-limit store shared by both machines.
  - Review `auto_start_machines = false`.
- Move evidence files to object storage with signed URLs.
- Cleanup: duplicate `.env.example` files, no README, `live.js` applies the retry backoff twice, the WhatsApp link always assumes a `+40` number.
