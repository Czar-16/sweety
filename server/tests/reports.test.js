import { afterAll, beforeAll, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { testConfig, testDatabase } from './test-db.js';

let db;
let app;
let patient;

beforeAll(async () => {
  db = await testDatabase();
  app = createApp({ pool: db.pool, config: testConfig(db.schemaName) });
  patient = request.agent(app);
  const { body } = await patient.post('/api/auth/register')
    .send({ name: 'Report Fixture', email: 'reports@example.test', password: 'fixture-pass' }).expect(201);
  const owner = body.data.user.id;
  const { rows: [{ id: another }] } = await db.pool.query(
    "INSERT INTO users (name, email, password_hash) VALUES ('Other Fixture', 'other@example.test', 'unused') RETURNING id",
  );
  const readings = [
    ['2026-09-01', 'morning_fasting', 80], ['2026-09-30', 'after_dinner', 160],
    ['2026-10-01', 'after_dinner', 153], ['2026-10-15', 'after_lunch', 140],
    ['2026-10-15', 'morning_fasting', 99], ['2026-10-15', 'after_dinner', 110],
    ['2026-10-16', 'after_lunch', 200], ['2025-12-01', 'after_lunch', 120],
    ['2025-12-31', 'after_lunch', 145], ['2026-01-01', 'after_lunch', 155],
    ['2024-02-29', 'after_lunch', 111], ['2024-02-29', 'morning_fasting', 120], ['2024-03-01', 'after_lunch', 145],
  ];
  for (const [date, slot, value] of readings) {
    await db.pool.query('INSERT INTO readings (user_id, reading_date, time_slot, glucose_value) VALUES ($1, $2, $3, $4)',
      [owner, date, slot, value]);
  }
  for (const date of ['2026-09-15', '2026-10-15', '2024-02-29']) {
    await db.pool.query("INSERT INTO readings (user_id, reading_date, time_slot, glucose_value) VALUES ($1, $2, 'after_breakfast', 600)", [another, date]);
  }
});
afterAll(() => db?.close());

async function report(type, date) {
  const response = await patient.get(`/api/reports/${type}`).query({ date }).expect(200);
  return response.body.data;
}

it('calculates daily statistics, rounds the average and orders the owned slots', async () => {
  const data = await report('daily', '2026-10-15');
  expect(data.range).toEqual({ startDate: '2026-10-15', endDate: '2026-10-15' });
  expect(data.stats).toEqual({ lowest: 99, highest: 140, average: 116.3, count: 3 });
  expect(data.readings.map(({ timeSlot }) => timeSlot)).toEqual(['morning_fasting', 'after_lunch', 'after_dinner']);
});

it('includes the selected date but excludes the following day from month-to-date', async () => {
  const data = await report('month-to-date', '2026-10-15');
  expect(data.range).toEqual({ startDate: '2026-10-01', endDate: '2026-10-15' });
  expect(data.stats).toEqual({ lowest: 99, highest: 153, average: 125.5, count: 4 });
});

it('includes both previous-month boundaries and excludes other users', async () => {
  const data = await report('monthly', '2026-10-15');
  expect(data.range).toEqual({ startDate: '2026-09-01', endDate: '2026-09-30' });
  expect(data.stats).toEqual({ lowest: 80, highest: 160, average: 120, count: 2 });
  expect(data.trend).toEqual([
    { date: '2026-09-01', average: 80, count: 1 },
    { date: '2026-09-30', average: 160, count: 1 },
  ]);
});

it.each([
  ['2026-01-01', '2025-12-01', '2025-12-31', 2],
  ['2024-03-02', '2024-02-01', '2024-02-29', 2],
  ['2025-03-31', '2025-02-01', '2025-02-28', 0],
])('handles calendar boundaries for %s', async (date, startDate, endDate, count) => {
  const data = await report('monthly', date);
  expect(data.range).toEqual({ startDate, endDate });
  expect(data.stats.count).toBe(count);
});

it('returns explicit empty statistics and a daily breakdown with zero entries', async () => {
  const data = await report('daily', '2026-10-02');
  expect(data.stats).toEqual({ lowest: null, highest: null, average: null, count: 0 });
  expect(data.readings).toEqual([]);
});

it('rejects unauthenticated, invalid, and future report requests', async () => {
  await request(app).get('/api/reports/daily?date=2026-10-15').expect(401);
  await patient.get('/api/reports/daily?date=2026-02-29').expect(400);
  const future = await patient.get('/api/reports/monthly?date=2999-01-01').expect(400);
  expect(future.body.error.message).toBe('Date cannot be in the future.');
});

it('groups multiple readings into one rounded daily average for the chart', async () => {
  const data = await report('monthly', '2024-03-02');
  expect(data.trend).toEqual([{ date: '2024-02-29', average: 115.5, count: 2 }]);
});
