import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import { checkWriteOrigin, requireAuth, requireRole, sessionMiddleware } from './middleware/auth.js';
import { HttpError, sendError } from './middleware/errors.js';
import { authRoutes } from './routes/auth.js';
import { doctorRoutes } from './routes/doctor.js';
import { readingRoutes } from './routes/readings.js';
import { reportRoutes } from './routes/reports.js';

const webDirectory = fileURLToPath(new URL('../../client/dist/', import.meta.url));

export function createApp({ pool, config, redis }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy || false);
  app.use(helmet({
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: config.cookieSecure ? [] : null } },
    strictTransportSecurity: config.cookieSecure ? undefined : false,
  }));
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ data: { status: 'ok' } });
    } catch {
      res.status(503).json({ error: { code: 'UNAVAILABLE', message: 'Database is unavailable.' } });
    }
  });

  app.use('/api', checkWriteOrigin(config.clientOrigin), express.json({ limit: '16kb' }), sessionMiddleware(pool, config));
  app.use('/api/auth', authRoutes(pool, config));
  const patientOnly = [requireAuth, requireRole(pool, 'patient')];
  app.use('/api/readings', patientOnly, readingRoutes(pool, config));
  app.use('/api/reports', patientOnly, reportRoutes(pool, config, redis));
  app.use('/api/doctor', requireAuth, requireRole(pool, 'doctor'), doctorRoutes(pool, config, redis));
  app.use('/api', (req, res, next) => next(new HttpError(404, 'NOT_FOUND', 'API endpoint not found.')));
  app.use(express.static(webDirectory));
  app.get('/{*path}', (req, res, next) => {
    res.sendFile('index.html', { root: webDirectory }, (err) => {
      if (err) next(new HttpError(404, 'NOT_FOUND', 'Web build not found. Run npm run build or use the Vite dev server.'));
    });
  });
  app.use(sendError);
  return app;
}
