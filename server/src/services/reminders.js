import { calendarDate, daysInMonth, previousMonth, todayIn } from '@sweety/shared';

export const REMINDER_QUEUE = 'reading-reminders';

export function reminderDate(timeZone, scheduledAt) {
  const today = todayIn(timeZone, scheduledAt);
  const [year, month, day] = today.split('-').map(Number);
  if (day > 1) return calendarDate(year, month, day - 1);
  const previous = previousMonth(today);
  return calendarDate(previous.year, previous.month, daysInMonth(previous.year, previous.month));
}

export async function logIncompleteDay(pool, date, timeZone) {
  const { rowCount } = await pool.query(`
    INSERT INTO reminder_logs (user_id, reminder_date, reading_count)
    SELECT users.id, $1::date, count(readings.id)::smallint
    FROM users
    LEFT JOIN readings ON readings.user_id = users.id AND readings.reading_date = $1::date
    WHERE users.role = 'patient' AND (users.created_at AT TIME ZONE $2)::date <= $1::date
    GROUP BY users.id HAVING count(readings.id) < 4
    ON CONFLICT (user_id, reminder_date) DO NOTHING
  `, [date, timeZone]);
  return rowCount;
}
