# Backend integration tests

The tests run the real Express app against a real Postgres database.

The database role **must not** be a superuser and must have `NOBYPASSRLS`.
Otherwise Postgres skips row-level security and the city-isolation tests
pass without proving anything.

One-time setup (as a Postgres superuser):

```sql
CREATE ROLE safeout_app LOGIN PASSWORD 'test' NOSUPERUSER NOBYPASSRLS NOCREATEROLE;
CREATE DATABASE safeout_test OWNER safeout_app;
```

Run:

```bash
TEST_DATABASE_URL=postgresql://safeout_app:test@127.0.0.1:5432/safeout_test npm test
```

Migrations are applied automatically. Every test starts from empty tables,
so never point `TEST_DATABASE_URL` at a database whose data you need.
