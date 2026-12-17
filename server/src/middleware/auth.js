import session from 'express-session';
import pgStore from 'connect-pg-simple';
import { HttpError } from './errors.js';

const PgStore = pgStore(session);
const hours = 8;
export const cookieName = 'sweety.sid';

export function cookieOptions(config) {
  return { httpOnly: true, secure: config.cookieSecure, sameSite: 'lax', path: '/' };
}

export function sessionMiddleware(pool, config) {
  return session({
    name: cookieName,
    store: new PgStore({
      pool,
      schemaName: config.schemaName,
      tableName: 'sessions',
      pruneSessionInterval: config.schemaName ? false : 15 * 60,
    }),
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: { ...cookieOptions(config), maxAge: hours * 60 * 60 * 1000 },
  });
}

export function requireAuth(req, res, next) {
  if (!req.session.userId) return next(new HttpError(401, 'UNAUTHORIZED', 'Please sign in to continue.'));
  next();
}

export function sessionAction(session, method) {
  return new Promise((resolve, reject) => {
    session[method]((error) => error ? reject(error) : resolve());
  });
}

export function checkWriteOrigin({ clientOrigin, port }) {
  const localApp = new URL(clientOrigin);
  const servesLocalApp = port && localApp.protocol === 'http:' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(localApp.hostname);
  if (servesLocalApp) localApp.port = String(port);

  return (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origin = req.get('origin');
    const fromLocalApp = servesLocalApp && origin === localApp.origin &&
      req.protocol === localApp.protocol.slice(0, -1) && req.get('host')?.toLowerCase() === localApp.host;
    if ((origin && origin !== clientOrigin && !fromLocalApp) || req.get('sec-fetch-site') === 'cross-site') {
      return next(new HttpError(403, 'ORIGIN_NOT_ALLOWED', 'This request must come from Sweety.'));
    }
    next();
  };
}

export function requireRole(pool, role) {
  return async (req, res, next) => {
    const { rows: [account] } = await pool.query('SELECT role FROM users WHERE id = $1', [req.session.userId]);
    if (!account) throw new HttpError(401, 'UNAUTHORIZED', 'Please sign in to continue.');
    if (account.role !== role) throw new HttpError(403, 'FORBIDDEN', 'Your account cannot access this page.');
    next();
  };
}
