import express from 'express';
import { queryAsDispatcher, withDispatcherContext } from '../db/db.js';
import { authenticate } from '../middleware/authenticate.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import {
  parseId, optionalId, requireEnum, optionalEnum, requireString, optionalString,
  optionalBoolean, latitude, longitude, accuracy, requireUuid,
} from '../utils/validate.js';

const router = express.Router();
const ALLOWED_STATUSES = ['pending', 'acknowledged', 'resolved'];
const SITUATION_TYPES = ['emergency', 'escort', 'contact'];
const LOCATION_METHODS = ['gps', 'wifi', 'qr_fixed'];
const ACTION_TYPES = ['called_112', 'note_added'];
// Browsers do not say whether a fix came from GPS; a fix this accurate effectively did.
const GPS_ACCURACY_M = 50;
const methodForAccuracy = (acc) => (acc !== null && acc <= GPS_ACCURACY_M ? 'gps' : 'wifi');
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

router.post('/', asyncHandler(async (req, res) => {
  const b = req.body ?? {};
  const situationType = requireEnum(b.situation_type, SITUATION_TYPES, 'situation_type');
  const city = requireString(b.city, 'city', { max: 100 });

  const result = await queryAsDispatcher(
    { city, role: '' },
    `INSERT INTO incidents (
       situation_type, city, qr_code_id, venue_name, placement,
       latitude, longitude, location_accuracy_m, location_method,
       live_tracking, victim_message, location_updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,
               CASE WHEN $6::numeric IS NOT NULL THEN now() END)
     RETURNING *`,
    [situationType, city, optionalId(b.qr_code_id, 'qr_code_id'),
     optionalString(b.venue_name, 'venue_name'), optionalString(b.placement, 'placement'),
     latitude(b.latitude), longitude(b.longitude), accuracy(b.location_accuracy_m),
     optionalEnum(b.location_method, LOCATION_METHODS, 'location_method'),
     optionalBoolean(b.live_tracking, 'live_tracking') ?? false,
     optionalString(b.victim_message, 'victim_message', { max: 500 })]
  );
  res.status(201).json(result.rows[0]);
}));

// Public — victima trimite poziția live cât ține pagina deschisă (112 / 119).
// Securizat prin update_token primit la crearea incidentului; RLS cere potrivirea orașului.
router.patch('/:id/location', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const b = req.body ?? {};
  const lat = latitude(b.latitude, { optional: false });
  const lng = longitude(b.longitude, { optional: false });
  const updateToken = requireUuid(b.update_token, 'update_token');
  const city = requireString(b.city, 'city', { max: 100 });
  const acc = accuracy(b.location_accuracy_m);

  await withDispatcherContext({ city, role: '' }, async (client) => {
    const result = await client.query(
      `UPDATE incidents
         SET latitude = $1, longitude = $2, location_accuracy_m = $3,
             location_method = $4, location_updated_at = now()
       WHERE id = $5 AND update_token = $6 AND sharing_stopped_at IS NULL
       RETURNING id`,
      [lat, lng, acc, methodForAccuracy(acc), id, updateToken]
    );
    if (result.rowCount > 0) return;
    const stopped = await client.query(
      'SELECT 1 FROM incidents WHERE id = $1 AND update_token = $2 AND sharing_stopped_at IS NOT NULL',
      [id, updateToken]
    );
    if (stopped.rowCount > 0) throw sharingStopped();
    throw new AppError(404, 'Incident inexistent', 'Incident inexistent sau token invalid');
  });

  res.status(204).send();
}));

const sharingStopped = () => new AppError(409, 'Sharing stopped',
  'Location sharing was stopped for this incident', 'https://safeout.app/problems/sharing-stopped');

// Public: the person stops sharing their location ("Stop sharing" in the PWA).
// Authorised by the incident's update_token, like location updates. Idempotent.
// The contact's link keeps showing the last location, marked as stopped.
router.post('/:id/stop-sharing', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const b = req.body ?? {};
  const updateToken = requireUuid(b.update_token, 'update_token');
  const city = requireString(b.city, 'city', { max: 100 });

  const result = await queryAsDispatcher(
    { city, role: '' },
    `UPDATE incidents SET sharing_stopped_at = COALESCE(sharing_stopped_at, now())
     WHERE id = $1 AND update_token = $2
     RETURNING id`,
    [id, updateToken]
  );
  if (result.rowCount === 0) {
    throw new AppError(404, 'Incident inexistent', 'Incident inexistent sau token invalid');
  }
  res.status(204).send();
}));

// Public — o persoană de încredere deschide linkul live ("Anunță pe cineva").
// Accesul e controlat de share_token (capabilitatea); întoarce DOAR câmpuri de locație.
// Contextul super_admin ocolește RLS pe oraș; tokenul e secretul care gestionează accesul.
router.get('/track/:token', asyncHandler(async (req, res) => {
  const { token } = req.params;
  if (!UUID_RE.test(token)) {
    throw new AppError(404, 'Link invalid', 'Link invalid sau expirat');
  }
  const result = await queryAsDispatcher(
    { city: '', role: 'super_admin' },
    `SELECT latitude, longitude, location_accuracy_m, location_updated_at, sharing_stopped_at,
            status, situation_type, venue_name, created_at
       FROM incidents WHERE share_token = $1`,
    [token]
  );
  if (result.rowCount === 0) {
    throw new AppError(404, 'Link invalid', 'Link invalid sau expirat');
  }
  res.json(result.rows[0]);
}));

router.get('/', authenticate, asyncHandler(async (req, res) => {
  const result = await queryAsDispatcher(
    req.dispatcher,
    'SELECT * FROM incidents ORDER BY created_at DESC'
  );
  res.json(result.rows);
}));

router.patch('/:id', authenticate, asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const status = req.body?.status;

  if (!status || !ALLOWED_STATUSES.includes(status)) {
    throw new AppError(400, 'Status invalid', `status trebuie să fie unul din: ${ALLOWED_STATUSES.join(', ')}`);
  }

  const timestampColumn = status === 'acknowledged' ? 'acknowledged_at'
                         : status === 'resolved' ? 'resolved_at'
                         : null;

  const result = await queryAsDispatcher(
    req.dispatcher,
    `UPDATE incidents
     SET status = $1, dispatcher_id = $2
         ${timestampColumn ? `, ${timestampColumn} = now()` : ''}
     WHERE id = $3
     RETURNING *`,
    [status, req.dispatcher.id, id]
  );

  if (result.rowCount === 0) {
    throw new AppError(404, 'Incident inexistent', 'Incidentul nu există sau nu ai acces la el');
  }

  res.json(result.rows[0]);
}));

router.post('/:id/actions', authenticate, asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const action_type = requireEnum(req.body?.action_type, ACTION_TYPES, 'action_type');
  const note = optionalString(req.body?.note, 'note', { max: 2000 });
  if (action_type === 'note_added' && !note) {
    throw new AppError(400, 'Invalid input', 'note is required for note_added');
  }

  // One transaction under the dispatcher's RLS context: the incident must be visible
  // to this dispatcher, the note is appended, and only then is the action audited.
  await withDispatcherContext(req.dispatcher, async (client) => {
    const found = await client.query(
      'SELECT id FROM incidents WHERE id = $1 FOR UPDATE',
      [id]
    );
    if (found.rowCount === 0) {
      throw new AppError(404, 'Incident not found', 'The incident does not exist or you do not have access to it');
    }

    if (note) {
      await client.query(
        `UPDATE incidents
         SET notes = CASE WHEN notes IS NULL OR notes = '' THEN $1 ELSE notes || E'\n' || $1 END
         WHERE id = $2`,
        [note, id]
      );
    }

    await client.query(
      'INSERT INTO audit_log (dispatcher_id, action, detail) VALUES ($1, $2, $3)',
      [req.dispatcher.id, action_type, note ? `Incident #${id}: ${note}` : `Incident #${id}`]
    );
  });

  res.status(201).json({ status: 'logged' });
}));

export default router;