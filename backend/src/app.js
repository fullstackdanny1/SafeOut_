import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import rateLimit from 'express-rate-limit';

import healthRouter from './routes/health.js';
import incidentsRouter from './routes/incidents.js';
import authRouter from './routes/auth.js';
import dispatchersRouter from './routes/dispatchers.js';
import qrcodesRouter from './routes/qrcodes.js';
import auditLogRouter from './routes/auditLog.js';
import venuesRouter from './routes/venues.js';
import evidenceRouter, { evidenceUploadRouter } from './routes/evidence.js';
import contactPingsRouter from './routes/contactPings.js';
import notifyContactRouter from './routes/notifyContact.js';
import messagingRouter from './routes/messaging.js';
import { resolveTrustProxy } from './config.js';

const app = express();
app.set('trust proxy', resolveTrustProxy());

app.use(express.json());

const publicApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minute
  max: 100, // Maxim 100 de cereri per IP per fereastră
  message: { error: 'Prea multe cereri de la această adresă IP. Încearcă mai târziu.' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15, // Maxim 15 încercări de autentificare
  message: { error: 'Prea multe încercări de autentificare. Reîncearcă în 15 minute.' }
});

// Actualizările de locație live (112/119) sosesc des; au nevoie de un buget mai mare.
const locationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  message: { error: 'Prea multe actualizări de locație. Încearcă mai târziu.' }
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendPath = path.join(__dirname, '../../frontend');

// HTML pages are served directly at their clean URLs (no 301 to a trailing-slash URL, which
// costs a round trip when someone in danger scans a QR code). The victim app is also the
// home page. Static assets are served without directory redirects or index files.
const PAGES = {
  '/': 'pwa/pwa.html',
  '/pwa': 'pwa/pwa.html',
  '/track': 'track/track.html',
  '/dispatcher': 'dispatcher/dispatcher.html',
  '/poweradmin': 'poweradmin/poweradmin.html',
};
for (const [route, file] of Object.entries(PAGES)) {
  app.get(route, (req, res) => res.sendFile(path.join(frontendPath, file)));
}
app.use(express.static(frontendPath, { index: false, redirect: false }));

app.use('/auth/login', authLimiter);
// Pe /incidents: actualizările de locație live au buget mai mare; restul – limita publică normală.
app.use('/incidents', (req, res, next) => {
  const p = req.originalUrl.split('?')[0];
  // actualizările de locație live și paginile de tracking fac polling des -> buget mai mare
  if (p.endsWith('/location') || p.includes('/track/')) {
    return locationLimiter(req, res, next);
  }
  return publicApiLimiter(req, res, next);
});
app.use('/evidence', publicApiLimiter);
app.use('/contact-pings', publicApiLimiter);
app.use('/messaging', publicApiLimiter);

app.use('/health', healthRouter);
app.use('/incidents', evidenceUploadRouter);
app.use('/incidents', notifyContactRouter);
app.use('/incidents', incidentsRouter);
app.use('/auth', authRouter);
app.use('/dispatchers', dispatchersRouter);
app.use('/qrcodes', qrcodesRouter);
app.use('/audit-log', auditLogRouter);
app.use('/venues', venuesRouter);
app.use('/evidence', evidenceRouter);
app.use('/contact-pings', contactPingsRouter);
app.use('/messaging', messagingRouter);

app.use(notFoundHandler);   // orice rută nepotrivită
app.use(errorHandler);

export default app;
