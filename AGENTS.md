# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Copilot, Cursor, …) and human contributors working in this repository.
Read the whole file before changing anything.

## Project

SafeOut is a zero-install emergency web platform. A person in danger scans a QR code and can call 112/119, share their live location with a trusted contact, or find the nearest safe place. City dispatchers handle the incidents, and super admins manage venues, QR codes, dispatcher accounts and evidence.
The product spec is `spec.md`. The original backend learning plan (in Romanian) is `safeout-backend-plan.md`.

```
backend/                 Node 20, Express 5, Postgres (pg), ES modules
  src/app.js             builds the Express app (routes, middleware, static frontend)
  src/server.js          starts the HTTP server, graceful shutdown
  src/db/db.js           pool + withDispatcherContext / queryAsDispatcher (RLS context)
  src/db/migrations/     node-pg-migrate migrations (never edit an applied one; add a new one)
  src/routes/            one router per resource
  src/middleware/        authenticate, requireRole, asyncHandler, errorHandler, validation
  test/                  integration tests (node:test + supertest against real Postgres)
frontend/                vanilla JS, no build step, served by Express
  shared/api-client.js   the ONLY place that calls the SafeOut API with fetch()
  shared/live.js         polling, keyed DOM patching, esc() for HTML escaping
  pwa/                   victim app (served at / and /pwa)
  track/                 trusted-contact live map (/track?t=<share_token>)
  dispatcher/            dispatch center (/dispatcher)
  poweradmin/            super-admin portal (/poweradmin)
docs/                    specs and design notes
```

## Commands

Run these from `backend/`:

```bash
npm ci                 # install
npm start              # run the server (needs .env, see .env.example)
npm run migrate        # apply migrations to DATABASE_URL
npm test               # integration tests; needs TEST_DATABASE_URL (see backend/test/README.md)
```

## Current priorities (in order)

1. **Critical fixes and broken features**, as specified in `docs/critical-fixes-spec.md`. Do these before any new feature.
2. New features come only after that, from the list the project owner provides.

If a task conflicts with this order, ask the project owner first.

## Engineering rules

### Security (this app handles data about people in danger; treat every change as security-sensitive)

- **Row-level security is the city boundary.** Every query that reads or changes incident-related data for a dispatcher must go through `withDispatcherContext` / `queryAsDispatcher`. Also add an explicit city filter where it costs nothing (defense in depth). Never use plain `pool.query` for city-scoped data.
- **Never trust the client:**
  - Validate every request body, query and path parameter on the server, with types, enums and ranges.
  - Bad input returns `400`, never `500`.
  - Authorization is decided on the server, never by hiding UI.
- **Public (no-login) endpoints** must be protected by a capability token (`update_token`, `share_token`) and must return only the minimum fields.
- **Escape all server-provided or user-provided strings** before inserting them into HTML (`esc()` from `shared/live.js`). Prefer `textContent`. Never use `document.write`, and never interpolate untrusted data into `onclick` attributes.
- **No secrets in the repository:**
  - No passwords, tokens, keys or real personal data in code, comments, fixtures or docs.
  - Configuration comes from environment variables. Document new ones in both `.env.example` files.
  - Test fixtures use obviously fake data.
- Uploaded files are served only from authenticated endpoints, with a whitelisted `Content-Type`, `X-Content-Type-Options: nosniff` and a sandboxing CSP.
- Never weaken TLS, rate limiting, authentication or row-level security to make something work. If one of them is in the way, stop and ask.

### Code

- Keep changes small and focused on the task. Don't reformat or refactor unrelated code in the same change.
- Follow the existing style: ES modules, `async/await`, `asyncHandler` on async routes, and `AppError` for expected errors. Errors are RFC 9457 problem JSON (`type`, `title`, `status`, `detail`).
- **Database changes only through a new migration file.** It must have a working `down`.
- Frontend: no frameworks, no build step. API calls go only through `shared/api-client.js`.
- User-facing PWA text must exist in all three languages (`ro`, `en`, `de`).
- Write new code and comments in English.

### Tests

- Every backend fix or feature needs an integration test, written in the same change.
- Anything touching authorization must include a negative test: city A must not reach city B's data, a dispatcher must not do admin actions, and a public caller without a valid token must be refused.
- Tests run against a real Postgres as a role that is **not superuser and has NOBYPASSRLS**. Otherwise row-level security isn't exercised and the tests prove nothing.
- Run `npm test` before every commit that touches `backend/`. Never commit with failing tests, and never skip or delete a test to make the suite pass.
- For frontend changes, check the page in a browser (or headless Playwright) and say what you verified.

## Git and GitHub rules

- **Branches:** never commit directly to `main`. Work on a feature branch and merge through a pull request.
- **Commits:**
  - One logical change per commit. A fix and its test go in the same commit.
  - Unrelated changes go in separate commits.
- **Commit messages** use [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`.
  - Types: `fix`, `feat`, `docs`, `test`, `refactor`, `chore`, `build`, `ci`, `perf`, `security`.
  - Summary in the imperative mood, at most 72 characters, no trailing period.
  - Body: explain *what* was wrong and *why* this fixes it, wrapped at 72 characters. Reference the spec item (e.g. `Spec: critical-fixes 2.2`).
- **Authorship:**
  - Commits are authored by the human developer.
  - **Do not add AI tools as author or co-author.** No `Co-Authored-By:` trailers for Claude or any other AI, no "Generated with …" lines, and no AI attribution in commit messages, PR descriptions, code comments or docs.
  - Use the repository's configured git identity. Don't change it.
- **Never commit** `.env` files, credentials, `node_modules`, build output or large binaries. Check `git diff --staged` before every commit.
- **History:**
  - Don't force-push shared branches or rewrite history others may have pulled.
  - Removing a leaked secret from the code does not remove it from history. Rotate the secret and tell the owner.
- **Pull requests:**
  - Open one only when asked.
  - Describe what changed, why, and how it was tested. Link the spec items.
