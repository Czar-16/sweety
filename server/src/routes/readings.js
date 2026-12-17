import { Router } from 'express';
import { readingErrors, SLOT_IDS, SLOTS, todayIn } from '@sweety/shared';
import { HttpError, invalid } from '../middleware/errors.js';

const columns = `id, user_id AS "userId", reading_date::text AS date, time_slot AS "timeSlot",
  glucose_value AS "glucoseValue", created_at AS "createdAt", updated_at AS "updatedAt"`;
const fields = ['date', 'timeSlot', 'glucoseValue'];
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const notFound = () => new HttpError(404, 'READING_NOT_FOUND', 'Reading not found.');

function payload(body, timeZone, partial = false) {
  if (!body || Array.isArray(body) || typeof body !== 'object') body = {};
  if (Object.keys(body).some((key) => !fields.includes(key))) {
    throw new HttpError(400, 'UNEXPECTED_FIELDS', 'Send only date, timeSlot and glucoseValue.');
  }
  if (partial && !Object.keys(body).length) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Enter at least one field to update.');
  }
  const errors = readingErrors(body, todayIn(timeZone), { partial });
  if (Object.keys(errors).length) throw invalid(errors);
  return body;
}

function duplicate(slot) {
  const article = slot === 'morning_fasting' ? 'a' : 'an';
  const message = `You already have ${article} ${SLOTS[slot]} reading for this date.`;
  return new HttpError(409, 'DUPLICATE_SLOT', message, { timeSlot: message });
}

function isSlotConflict(error) {
  return error.code === '23505' && error.constraint === 'readings_user_date_slot_unique';
}

function pageNumber(value, fallback, field, maximum) {
  if (value === undefined) return fallback;
  const number = Number(value);
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(number) || number > maximum) {
    throw invalid({ [field]: field === 'limit' ? 'Page size must be between 1 and 100.' : 'Enter a valid page number.' });
  }
  return number;
}

export function readingRoutes(pool, config) {
  const router = Router();

  router.param('id', (req, res, next, id) => {
    if (!uuid.test(id)) return next(new HttpError(400, 'INVALID_ID', 'Enter a valid reading ID.'));
    next();
  });

  router.get('/', async (req, res) => {
    const limit = pageNumber(req.query.limit, 20, 'limit', 100);
    const page = pageNumber(req.query.page, 1, 'page', Math.floor(Number.MAX_SAFE_INTEGER / limit));
    const { rows } = await pool.query(`
      SELECT entries.*, totals.total FROM (
        SELECT count(*)::int AS total FROM readings WHERE user_id = $1
      ) totals LEFT JOIN LATERAL (
        SELECT ${columns} FROM readings WHERE user_id = $1
        ORDER BY reading_date DESC, id DESC LIMIT $2 OFFSET $3
      ) entries ON true ORDER BY entries.date DESC, entries.id DESC
    `, [req.session.userId, limit, (page - 1) * limit]);
    const total = rows[0].total;
    const data = rows.filter(({ id }) => id).map((entry) => {
      delete entry.total;
      return entry;
    });
    res.json({ data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  router.get('/:id', async (req, res) => {
    const { rows: [reading] } = await pool.query(
      `SELECT ${columns} FROM readings WHERE id = $1 AND user_id = $2`, [req.params.id, req.session.userId],
    );
    if (!reading) throw notFound();
    res.json({ data: reading });
  });

  router.post('/', async (req, res) => {
    const { date, timeSlot, glucoseValue } = payload(req.body, config.timeZone);
    const userId = req.session.userId;
    try {
      const { rows: [reading] } = await pool.query(`
        INSERT INTO readings (user_id, reading_date, time_slot, glucose_value) VALUES ($1, $2, $3, $4)
        RETURNING ${columns}
      `, [userId, date, timeSlot, Number(glucoseValue)]);
      res.status(201).json({ data: reading });
    } catch (error) {
      if (!isSlotConflict(error)) throw error;
      const { rows: [{ count }] } = await pool.query(
        'SELECT count(*)::int AS count FROM readings WHERE user_id = $1 AND reading_date = $2', [userId, date],
      );
      if (count === SLOT_IDS.length) {
        throw new HttpError(409, 'DAY_FULL', 'You can add only 4 readings per day.');
      }
      throw duplicate(timeSlot);
    }
  });

  router.patch('/:id', async (req, res) => {
    const changes = payload(req.body, config.timeZone, true);
    const ownedId = [req.params.id, req.session.userId];
    const connection = await pool.connect();
    let slot;
    try {
      await connection.query('BEGIN');
      const { rows: [current] } = await connection.query(
        `SELECT ${columns} FROM readings WHERE id = $1 AND user_id = $2 FOR UPDATE`, ownedId,
      );
      if (!current) throw notFound();
      const edited = { ...current, ...changes };
      slot = edited.timeSlot;
      const { rows: [reading] } = await connection.query(`
        UPDATE readings SET reading_date = $3, time_slot = $4, glucose_value = $5, updated_at = now()
        WHERE id = $1 AND user_id = $2 RETURNING ${columns}
      `, [...ownedId, edited.date, slot, Number(edited.glucoseValue)]);
      await connection.query('COMMIT');
      res.json({ data: reading });
    } catch (error) {
      await connection.query('ROLLBACK');
      if (isSlotConflict(error)) throw duplicate(slot);
      if (error.code === '40P01') throw new HttpError(409, 'READING_CONFLICT', 'This reading changed. Try again.');
      throw error;
    } finally {
      connection.release();
    }
  });

  router.delete('/:id', async (req, res) => {
    const { rowCount } = await pool.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2', [req.params.id, req.session.userId],
    );
    if (!rowCount) throw notFound();
    res.sendStatus(204);
  });

  return router;
}
