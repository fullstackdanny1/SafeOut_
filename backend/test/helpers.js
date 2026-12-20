import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { runner } from 'node-pg-migrate';
import { pool } from '../src/db/db.js';

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/db/migrations');

export async function migrate() {
  await runner({
    databaseUrl: process.env.DATABASE_URL,
    dir: migrationsDir,
    direction: 'up',
    migrationsTable: 'pgmigrations',
    log: () => {},
  });
}

// Wipe every data table between tests. RLS does not apply to TRUNCATE.
export async function resetDb() {
  await pool.query(`
    TRUNCATE contact_messages, evidence, incidents, qrcodes, venues, audit_log, contact_pings, dispatchers
    RESTART IDENTITY CASCADE
  `);
}

export async function createDispatcher({ email, city, role = 'dispatcher', password = 'password123' }) {
  const hash = await bcrypt.hash(password, 4);
  const { rows } = await pool.query(
    `INSERT INTO dispatchers (email, password_hash, full_name, city, role)
     VALUES ($1, $2, $3, $4, $5) RETURNING id, email, city, role`,
    [email, hash, `Test ${email}`, city, role]
  );
  const user = rows[0];
  const token = jwt.sign({ id: user.id, city: user.city, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
  return { ...user, token, auth: `Bearer ${token}` };
}

export async function closeDb() {
  await pool.end();
}
