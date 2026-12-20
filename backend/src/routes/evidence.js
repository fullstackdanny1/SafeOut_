import express from 'express';
import { withDispatcherContext, queryAsDispatcher } from '../db/db.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { parseId, requireEnum, optionalBoolean } from '../utils/validate.js';
import {
  ALLOWED_MIME, MAX_EVIDENCE_BYTES, baseMime, isAllowedMime, matchesSignature, decodeLegacyDataUrl,
} from '../utils/media.js';

const MAX_ITEMS_PER_INCIDENT = 10;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Columns safe to list. Never includes the bytes or the legacy storage_url.
const META_COLUMNS = `e.id, e.incident_id, e.file_type, e.mime_type, e.size_bytes,
                      e.legal_hold, e.uploaded_at, e.expires_at, i.city`;

// RLS on evidence already follows the incident's city; the explicit city filter is
// defense in depth in case the database role ever bypasses RLS.
function scopeFilter(dispatcher, paramIndex) {
  if (dispatcher.role === 'super_admin') return { sql: '', params: [] };
  return { sql: ' AND i.city = $' + paramIndex, params: [dispatcher.city] };
}

const notFound = () =>
  new AppError(404, 'Evidence not found', 'This evidence does not exist or you do not have access to it');

// ---------- public upload (victim device) ----------
// POST /incidents/:id/evidence?type=photo|audio
// Body: the raw file bytes, Content-Type: the media type. Header X-Update-Token: the
// incident's update_token, which only the device that created the incident received.
export const evidenceUploadRouter = express.Router();

evidenceUploadRouter.post(
  '/:id/evidence',
  express.raw({ type: (req) => isAllowedMime(baseMime(req.headers['content-type'])), limit: MAX_EVIDENCE_BYTES }),
  asyncHandler(async (req, res) => {
    const incidentId = parseId(req.params.id);
    const fileType = requireEnum(req.query.type, ['photo', 'audio'], 'type');
    const mime = baseMime(req.headers['content-type']);
    const token = req.get('X-Update-Token') || '';

    if (!Buffer.isBuffer(req.body) || !ALLOWED_MIME[fileType].includes(mime)) {
      throw new AppError(415, 'Unsupported media type', `type=${fileType} accepts ${ALLOWED_MIME[fileType].join(', ')}`);
    }
    if (req.body.length === 0) {
      throw new AppError(400, 'Invalid input', 'The file is empty');
    }
    if (!matchesSignature(mime, req.body)) {
      throw new AppError(415, 'Unsupported media type', `The file content is not ${mime}`);
    }
    if (!UUID_RE.test(token)) {
      throw new AppError(404, 'Incident not found', 'Incident not found or invalid token');
    }

    // The update_token is the capability; the super_admin context lets us find the
    // incident without knowing its city. Only the new evidence metadata is returned.
    const row = await withDispatcherContext({ role: 'super_admin', city: '' }, async (client) => {
      const inc = await client.query(
        'SELECT id FROM incidents WHERE id = $1 AND update_token = $2 FOR UPDATE',
        [incidentId, token]
      );
      if (inc.rowCount === 0) {
        throw new AppError(404, 'Incident not found', 'Incident not found or invalid token');
      }
      const count = await client.query('SELECT count(*)::int AS n FROM evidence WHERE incident_id = $1', [incidentId]);
      if (count.rows[0].n >= MAX_ITEMS_PER_INCIDENT) {
        throw new AppError(429, 'Too many files', `At most ${MAX_ITEMS_PER_INCIDENT} files per incident`);
      }
      const ins = await client.query(
        `INSERT INTO evidence (incident_id, file_type, content, mime_type, size_bytes)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, incident_id, file_type, mime_type, size_bytes, uploaded_at`,
        [incidentId, fileType, req.body, mime, req.body.length]
      );
      return ins.rows[0];
    });

    res.status(201).json(row);
  })
);

// ---------- authenticated access (dispatchers, super_admin) ----------
const router = express.Router();

router.get('/', authenticate, asyncHandler(async (req, res) => {
  const scope = scopeFilter(req.dispatcher, 1);
  const result = await queryAsDispatcher(
    req.dispatcher,
    `SELECT ${META_COLUMNS}
       FROM evidence e JOIN incidents i ON i.id = e.incident_id
      WHERE true${scope.sql}
      ORDER BY e.uploaded_at DESC`,
    scope.params
  );
  res.json(result.rows);
}));

router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const scope = scopeFilter(req.dispatcher, 2);
  const result = await queryAsDispatcher(
    req.dispatcher,
    `SELECT ${META_COLUMNS}
       FROM evidence e JOIN incidents i ON i.id = e.incident_id
      WHERE e.id = $1${scope.sql}`,
    [id, ...scope.params]
  );
  if (result.rowCount === 0) throw notFound();
  res.json(result.rows[0]);
}));

// Serves the file bytes: only whitelisted media types, never sniffed, and sandboxed so
// that even a mislabelled file cannot run script in the app's origin.
router.get('/:id/content', authenticate, asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const scope = scopeFilter(req.dispatcher, 2);
  const result = await queryAsDispatcher(
    req.dispatcher,
    `SELECT e.id, e.content, e.mime_type, e.storage_url
       FROM evidence e JOIN incidents i ON i.id = e.incident_id
      WHERE e.id = $1${scope.sql}`,
    [id, ...scope.params]
  );
  if (result.rowCount === 0) throw notFound();

  const row = result.rows[0];
  let file = row.content && isAllowedMime(row.mime_type) ? { mime: row.mime_type, content: row.content } : null;
  if (!file && row.storage_url) file = decodeLegacyDataUrl(row.storage_url);
  if (!file) throw new AppError(404, 'Evidence not available', 'No viewable content is stored for this evidence');

  res.set({
    'Content-Type': file.mime,
    'Content-Length': String(file.content.length),
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Content-Disposition': `inline; filename="evidence-${row.id}"`,
    'Cache-Control': 'private, no-store',
  });
  res.send(file.content);
}));

router.patch('/:id', authenticate, requireRole('super_admin'), asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const legalHold = optionalBoolean(req.body?.legal_hold, 'legal_hold');
  if (legalHold === null) throw new AppError(400, 'Invalid input', 'legal_hold (true or false) is required');

  const result = await queryAsDispatcher(
    req.dispatcher,
    `UPDATE evidence SET legal_hold = $1 WHERE id = $2
     RETURNING id, incident_id, file_type, mime_type, size_bytes, legal_hold, uploaded_at, expires_at`,
    [legalHold, id]
  );
  if (result.rowCount === 0) throw notFound();
  res.json(result.rows[0]);
}));

export default router;
