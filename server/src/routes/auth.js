import { Router } from 'express';
import bcrypt from 'bcrypt';
import { rateLimit } from 'express-rate-limit';
import { cookieName, cookieOptions, requireAuth, sessionAction } from '../middleware/auth.js';
import { HttpError, invalid } from '../middleware/errors.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
const invalidCredentials = () => new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');

function credentials(body, register) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const fields = {};
  if (register && (name.length < 1 || name.length > 100)) fields.name = 'Enter a name between 1 and 100 characters.';
  if (!emailPattern.test(email) || email.length > 254) fields.email = 'Enter a valid email address.';
  if (!password) fields.password = 'Enter a password.';
  else if ((register && password.length < 8) || Buffer.byteLength(password, 'utf8') > 72) {
    fields.password = 'Use at least 8 characters and at most 72 bytes.';
  }
  if (Object.keys(fields).length) throw invalid(fields);
  return { name, email, password };
}

async function beginSession(req, userId) {
  await sessionAction(req.session, 'regenerate');
  req.session.userId = userId;
  await sessionAction(req.session, 'save');
}

export function authRoutes(pool, config) {
  const router = Router();
  const rounds = config.bcryptRounds ?? 12;
  const dummyHash = bcrypt.hashSync('unused sign-in value', rounds);
  const limit = (count) => rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: count,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again in a few minutes.' } },
  });

  router.post('/register', limit(12), async (req, res) => {
    const { name, email, password } = credentials(req.body, true);
    const hash = await bcrypt.hash(password, rounds);
    const { rows: [user] } = await pool.query(`
      INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
      ON CONFLICT (email) DO NOTHING RETURNING id, name, email, role
    `, [name, email, hash]);
    if (!user) throw new HttpError(409, 'EMAIL_TAKEN', 'An account already exists for this email.', {
      email: 'An account already exists for this email.',
    });
    await beginSession(req, user.id);
    res.status(201).json({ data: { user, timeZone: config.timeZone } });
  });

  router.post('/login', limit(30), async (req, res) => {
    const { email, password } = credentials(req.body, false);
    const { rows: [record] } = await pool.query(
      'SELECT id, name, email, role, password_hash FROM users WHERE email = $1', [email],
    );
    const matches = await bcrypt.compare(password, record?.password_hash ?? dummyHash);
    if (!record || !matches) throw invalidCredentials();
    const { id, name, role } = record;
    await beginSession(req, id);
    res.json({ data: { user: { id, name, email, role }, timeZone: config.timeZone } });
  });

  router.get('/me', requireAuth, async (req, res) => {
    const { rows: [user] } = await pool.query('SELECT id, name, email, role FROM users WHERE id = $1', [req.session.userId]);
    if (!user) throw new HttpError(401, 'UNAUTHORIZED', 'Please sign in to continue.');
    res.json({ data: { user, timeZone: config.timeZone } });
  });

  router.post('/logout', async (req, res) => {
    await sessionAction(req.session, 'destroy');
    res.clearCookie(cookieName, cookieOptions(config)).sendStatus(204);
  });

  return router;
}
