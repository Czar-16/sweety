import { Router } from 'express';
import { calendarDate, dateError, daysInMonth, previousMonth, SLOT_IDS, todayIn } from '@sweety/shared';
import { cachedReport } from '../services/report-cache.js';
import { HttpError, invalid } from '../middleware/errors.js';

function reportRange(type, date) {
  if (type === 'daily') return { startDate: date, endDate: date };
  if (type === 'month-to-date') return { startDate: date.slice(0, 7) + '-01', endDate: date };
  if (type === 'monthly') {
    const { year, month } = previousMonth(date);
    if (year < 1) throw invalid({ date: 'Choose a date with a supported previous month.' });
    return {
      startDate: calendarDate(year, month, 1),
      endDate: calendarDate(year, month, daysInMonth(year, month)),
    };
  }
  throw new HttpError(404, 'REPORT_NOT_FOUND', 'Report not found.');
}

export function reportRoutes(pool, config, redis) {
  const router = Router();

  router.get('/:type', async (req, res) => {
    const { type } = req.params;
    const { date } = req.query;
    const error = dateError(date, todayIn(config.timeZone));
    if (error) throw invalid({ date: error });
    const range = reportRange(type, date);
    const userId = req.reportUserId ?? req.session.userId;
    const data = await cachedReport({
      pool, redis, namespace: config.redisPrefix || 'sweety', userId, type, date,
      load: () => loadReport(pool, userId, type, date, range),
    });
    res.json({ data });
  });

  return router;
}

async function loadReport(pool, userId, type, date, range) {
  const daily = type === 'daily';
  const monthly = type === 'monthly';
  const { rows: [row] } = await pool.query(`
    WITH scoped AS (
      SELECT * FROM readings WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
    )
    SELECT max(glucose_value) AS highest, min(glucose_value) AS lowest,
      round(avg(glucose_value), 1) AS average, count(*)::int AS count
      ${daily ? `, coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'date', to_char(reading_date, 'YYYY-MM-DD'), 'timeSlot', time_slot,
        'glucoseValue', glucose_value, 'createdAt', created_at, 'updatedAt', updated_at
      ) ORDER BY array_position($4::text[], time_slot)), '[]'::jsonb) AS readings` : ''}
      ${monthly ? `, (
        SELECT coalesce(jsonb_agg(series ORDER BY series.date), '[]'::jsonb)
        FROM (
          SELECT to_char(reading_date, 'YYYY-MM-DD') AS date,
            round(avg(glucose_value), 1) AS average, count(*)::int AS count
          FROM scoped GROUP BY reading_date
        ) series
      ) AS trend` : ''}
    FROM scoped
  `, [userId, range.startDate, range.endDate, ...(daily ? [SLOT_IDS] : [])]);

  const { highest, lowest, average, count, readings, trend } = row;
  return {
    type, date, range,
    stats: { highest, lowest, average: average === null ? null : Number(average), count },
    ...(daily && { readings }),
    ...(monthly && { trend }),
  };
}
