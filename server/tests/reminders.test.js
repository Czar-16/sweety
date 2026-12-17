import { afterAll, beforeAll, expect, it } from 'vitest';
import { testDatabase } from './test-db.js';
import { logIncompleteDay, reminderDate } from '../src/services/reminders.js';

let db;
beforeAll(async () => { db = await testDatabase(); });
afterAll(() => db?.close());

it('targets the previous day in the configured timezone across month and year boundaries', () => {
  expect(reminderDate('Asia/Kolkata', new Date('2025-12-31T18:35:00Z'))).toBe('2025-12-31');
  expect(reminderDate('Asia/Kolkata', new Date('2024-02-29T18:35:00Z'))).toBe('2024-02-29');
  expect(reminderDate('Asia/Kolkata', new Date('2026-06-15T07:00:00Z'))).toBe('2026-06-14');
});

it('logs incomplete days once and skips full days and pre-registration dates', async () => {
  const date = '2026-06-15';
  async function fixture(email, created) {
    const { rows: [{ id }] } = await db.pool.query(
      "INSERT INTO users (name, email, password_hash, created_at) VALUES ('Reminder Fixture', $1, 'unused', $2) RETURNING id",
      [email, created],
    );
    return id;
  }
  const empty = await fixture('empty@example.test', '2026-06-14T00:00:00Z');
  const incomplete = await fixture('incomplete@example.test', '2026-06-15T00:00:00Z');
  const full = await fixture('full@example.test', '2026-06-14T00:00:00Z');
  await fixture('new@example.test', '2026-06-15T20:00:00Z');
  await db.pool.query(`
    INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
    VALUES ($1, $3, 'morning_fasting', 100),
      ($2, $3, 'morning_fasting', 100), ($2, $3, 'after_breakfast', 100),
      ($2, $3, 'after_lunch', 100), ($2, $3, 'after_dinner', 100)
  `, [incomplete, full, date]);
  const inserts = await Promise.all([1, 2].map(() => logIncompleteDay(db.pool, date, 'Asia/Kolkata')));
  expect(inserts.sort()).toEqual([0, 2]);
  const { rows } = await db.pool.query('SELECT user_id, reading_count FROM reminder_logs ORDER BY reading_count');
  expect(rows).toEqual([{ user_id: empty, reading_count: 0 }, { user_id: incomplete, reading_count: 1 }]);
});
