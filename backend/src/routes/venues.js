import express from 'express';
import { pool } from '../db/db.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { parseId, requireString, optionalString, optionalBoolean, latitude, longitude } from '../utils/validate.js';

const router = express.Router();

router.get('/', authenticate, requireRole('super_admin'), asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM venues ORDER BY created_at DESC');
  res.json(result.rows);
}));

router.post('/', authenticate, requireRole('super_admin'), asyncHandler(async (req, res) => {
  const b = req.body ?? {};
  const result = await pool.query(
    `INSERT INTO venues (name, type, city, latitude, longitude) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [requireString(b.name, 'name'), optionalString(b.type, 'type', { max: 50 }),
     requireString(b.city, 'city', { max: 100 }), latitude(b.latitude), longitude(b.longitude)]
  );
  res.status(201).json(result.rows[0]);
}));

router.patch('/:id', authenticate, requireRole('super_admin'), asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const b = req.body ?? {};

  const result = await pool.query(
    `UPDATE venues SET
       name = COALESCE($1, name), type = COALESCE($2, type), city = COALESCE($3, city),
       latitude = COALESCE($4, latitude), longitude = COALESCE($5, longitude),
       active = COALESCE($6, active)
     WHERE id = $7 RETURNING *`,
    [optionalString(b.name, 'name'), optionalString(b.type, 'type', { max: 50 }),
     optionalString(b.city, 'city', { max: 100 }), latitude(b.latitude), longitude(b.longitude),
     optionalBoolean(b.active, 'active'), id]
  );

  if (result.rowCount === 0) throw new AppError(404, 'Venue inexistent', 'Nu există acest venue');
  res.json(result.rows[0]);
}));

router.delete('/:id', authenticate, requireRole('super_admin'), asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const result = await pool.query('DELETE FROM venues WHERE id = $1 RETURNING id', [id]);
  if (result.rowCount === 0) throw new AppError(404, 'Venue inexistent', 'Nu există acest venue');
  res.status(204).send();
}));

export default router;