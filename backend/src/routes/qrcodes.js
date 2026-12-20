import express from 'express';
import { pool } from '../db/db.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { optionalId, requireString, optionalString, optionalBoolean, latitude, longitude } from '../utils/validate.js';

const router = express.Router();

// Public — victima scanează codul, aplicația citește locația
router.get('/:code', asyncHandler(async (req, res) => {
  const { code } = req.params;

  const result = await pool.query(
    'UPDATE qrcodes SET scans = scans + 1 WHERE code = $1 AND active = true RETURNING *',
    [code]
  );

  if (result.rowCount === 0) {
    throw new AppError(404, 'Cod QR invalid', 'Codul nu există sau nu mai este activ');
  }

  res.json(result.rows[0]);
}));

// Protejat — doar super_admin poate crea coduri noi (poweradmin.html)
router.post('/', authenticate, requireRole('super_admin'), asyncHandler(async (req, res) => {
  const b = req.body ?? {};
  const code = requireString(b.code, 'code', { max: 64 });
  if (!/^[A-Za-z0-9_-]+$/.test(code)) {
    throw new AppError(400, 'Invalid input', 'code may only contain letters, digits, "-" and "_"');
  }

  const result = await pool.query(
    `INSERT INTO qrcodes (code, venue_id, venue_name, placement, city, latitude, longitude)
    VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [code, optionalId(b.venue_id, 'venue_id'), optionalString(b.venue_name, 'venue_name'),
     optionalString(b.placement, 'placement'), requireString(b.city, 'city', { max: 100 }),
     latitude(b.latitude), longitude(b.longitude)]
  );

  res.status(201).json(result.rows[0]);
}));

router.get('/', authenticate, requireRole('super_admin'), asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM qrcodes ORDER BY created_at DESC');
  res.json(result.rows);
}));

// Protejat — super_admin activează/dezactivează un cod QR
router.patch('/:code', authenticate, requireRole('super_admin'), asyncHandler(async (req, res) => {
  const { code } = req.params;
  const active = optionalBoolean(req.body?.active, 'active');
  if (active === null) {
    throw new AppError(400, 'Invalid input', 'active is required');
  }

  const result = await pool.query(
    'UPDATE qrcodes SET active = $1 WHERE code = $2 RETURNING *',
    [active, code]
  );

  if (result.rowCount === 0) {
    throw new AppError(404, 'Cod QR inexistent', 'Nu există acest cod QR');
  }

  res.json(result.rows[0]);
}));

// Protejat — super_admin poate șterge un cod QR (după id sau code)
router.delete('/:idOrCode', authenticate, requireRole('super_admin'), asyncHandler(async (req, res) => {
  const { idOrCode } = req.params;
  const isNumeric = /^\d+$/.test(idOrCode);
  const query = isNumeric
    ? 'DELETE FROM qrcodes WHERE id = $1 RETURNING id'
    : 'DELETE FROM qrcodes WHERE code = $1 RETURNING id';

  const result = await pool.query(query, [idOrCode]);
  if (result.rowCount === 0) {
    throw new AppError(404, 'Cod QR inexistent', 'Nu există acest cod QR');
  }

  res.status(204).send();
}));

export default router;