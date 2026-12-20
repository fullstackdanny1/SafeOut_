import express from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../db/db.js';
import { authenticate } from '../middleware/authenticate.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { parseId, optionalString } from '../utils/validate.js';
import { requireRole } from '../middleware/requireRole.js';

const router = express.Router();

router.get('/me', authenticate, asyncHandler(async (req, res) => {
  const result = await pool.query(
    'SELECT id, email, full_name, city, role, created_at FROM dispatchers WHERE id = $1',
    [req.dispatcher.id]
  );
  if (result.rowCount === 0) {
    throw new AppError(404, 'Dispecer inexistent', 'Contul nu mai există');
  }
  res.json(result.rows[0]);
}));

router.get('/', authenticate, requireRole('super_admin'), asyncHandler(async (req, res) => {
  const result = await pool.query(
    'SELECT id, email, full_name, city, role, created_at, true AS active FROM dispatchers ORDER BY created_at DESC'
  );
  res.json(result.rows);
}));

router.patch('/me', authenticate, asyncHandler(async (req, res) => {
  const b = req.body ?? {};
  const fullName = optionalString(b.full_name, 'full_name', { max: 100 });
  const city = optionalString(b.city, 'city', { max: 100 });
  if (!fullName && !city) {
    throw new AppError(400, 'Invalid input', 'Send at least full_name or city');
  }
  // The city is the RLS boundary: only a super_admin may move it. A dispatcher who could
  // change their own city would see another city's incidents after their next login.
  if (city && req.dispatcher.role !== 'super_admin') {
    throw new AppError(403, 'Forbidden', 'Only an administrator can change a dispatcher\'s city');
  }

  const result = await pool.query(
    `UPDATE dispatchers
     SET full_name = COALESCE($1, full_name),
         city = COALESCE($2, city)
     WHERE id = $3
     RETURNING id, email, full_name, city, role`,
    [fullName, city, req.dispatcher.id]
  );
  if (result.rowCount === 0) {
    throw new AppError(404, 'Dispatcher not found', 'This account no longer exists');
  }
  res.json(result.rows[0]);
}));

router.post('/me/password', authenticate, asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body ?? {};
  if (!current_password || !new_password) {
    throw new AppError(400, 'Date lipsă', 'current_password și new_password sunt obligatorii');
  }

  const result = await pool.query(
    'SELECT password_hash FROM dispatchers WHERE id = $1',
    [req.dispatcher.id]
  );
  if (result.rowCount === 0) {
    throw new AppError(404, 'Dispatcher not found', 'This account no longer exists');
  }
  const matches = await bcrypt.compare(current_password, result.rows[0].password_hash);
  if (!matches) {
    throw new AppError(401, 'Parolă incorectă', 'Parola curentă nu este corectă');
  }

  if (typeof new_password !== 'string' || new_password.length < 8 || new_password.length > 200) {
    throw new AppError(400, 'Invalid input', 'new_password must be 8-200 characters');
  }
  const newHash = await bcrypt.hash(new_password, 10);
  await pool.query('UPDATE dispatchers SET password_hash = $1 WHERE id = $2', [newHash, req.dispatcher.id]);

  res.json({ status: 'password_updated' });
}));

router.delete('/:id', authenticate, requireRole('super_admin'), asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === req.dispatcher.id) {
    throw new AppError(400, 'Invalid operation', 'You cannot delete your own account');
  }
  const result = await pool.query('DELETE FROM dispatchers WHERE id = $1 RETURNING id', [id]);
  if (result.rowCount === 0) throw new AppError(404, 'Dispecer inexistent', 'Nu există acest dispecer');
  res.status(204).send();
}));

export default router;