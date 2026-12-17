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

export function checkWriteOrigin(allowedOrigin) {
  return (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if ((req.get('origin') && req.get('origin') !== allowedOrigin) || req.get('sec-fetch-site') === 'cross-site') {
      return next(new HttpError(403, 'ORIGIN_NOT_ALLOWED', 'This request must come from Sweety.'));
    }
    next();
  };
}
