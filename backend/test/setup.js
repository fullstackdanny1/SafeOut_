// Loaded with `node --import` before any test file, so the app and the pool
// pick up the test configuration instead of a developer's .env.
if (!process.env.TEST_DATABASE_URL) {
  console.error('TEST_DATABASE_URL is not set. See test/README.md.');
  process.exit(1);
}
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.PGSSLMODE = process.env.TEST_PGSSLMODE || 'disable';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-0123456789';
process.env.NODE_ENV = 'test';
