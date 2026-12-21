import express from 'express';
import { getMessagingConfig } from '../messaging/index.js';

const router = express.Router();

// Public: tells the PWA whether the server can send alerts by itself, so it can offer the
// right action before the person taps (automatic alert, or opening the phone's SMS app).
// Reveals only which channels are on, never provider names or settings.
router.get('/status', (req, res) => {
  const config = getMessagingConfig();
  const channels = config ? config.provider.channels : [];
  res.set('Cache-Control', 'no-store').json({ available: channels.length > 0, channels });
});

export default router;
