import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { SLOT_IDS } from '@sweety/shared';
import { createApp } from '../src/app.js';
import { testConfig, testDatabase } from './test-db.js';

let db;
let app;
let patient;
let other;
const reading = { date: '2024-02-29', timeSlot: 'after_lunch', glucoseValue: 132 };

beforeAll(async () => {
  db = await testDatabase();
  app = createApp({ pool: db.pool, config: testConfig(db.schemaName) });
  patient = request.agent(app);
  other = request.agent(app);
  await Promise.all([patient, other].map((agent, index) => agent.post('/api/auth/register')
    .send({ name: 'Fixture Patient', email: `fixture-${index}@example.test`, password: 'fixture-pass' }).expect(201)));
});
afterAll(() => db?.close());

describe('glucose readings', () => {
  it('protects the entire endpoint and rejects untrusted ownership fields', async () => {
    await request(app).get('/api/readings').expect(401);
    await request(app).post('/api/readings').send(reading).expect(401);
    await patient.post('/api/readings').send({ ...reading, userId: 'other' }).expect(400);
    await patient.get('/api/readings/not-a-uuid').expect(400);
  });

  it('creates, lists, retrieves, partially edits, and deletes a reading', async () => {
    const created = await patient.post('/api/readings').send(reading).expect(201);
    const entry = created.body.data;
    expect(entry).toMatchObject({ ...reading, id: expect.any(String), userId: expect.any(String) });
    expect(entry.createdAt).toBeTruthy();
    const list = await patient.get('/api/readings').expect(200);
    expect(list.body.data).toContainEqual(entry);
    const detail = await patient.get(`/api/readings/${entry.id}`).expect(200);
    expect(detail.body.data).toEqual(entry);
    const updated = await patient.patch(`/api/readings/${entry.id}`)
      .send({ date: reading.date, glucoseValue: 145 }).expect(200);
    expect(updated.body.data).toMatchObject({ ...reading, glucoseValue: 145 });
    expect(updated.body.data.updatedAt).not.toBe(entry.updatedAt);
    await patient.delete(`/api/readings/${entry.id}`).expect(204);
    await patient.get(`/api/readings/${entry.id}`).expect(404);
  });

  it.each([
    [undefined, 'Please enter a glucose value.'],
    [null, 'Please enter a glucose value.'],
    ['', 'Please enter a glucose value.'],
    [39, 'Value must be between 40 and 600 mg/dl.'],
    [601, 'Value must be between 40 and 600 mg/dl.'],
    [100.5, 'Value must be between 40 and 600 mg/dl.'],
    [-12, 'Value must be between 40 and 600 mg/dl.'],
    ['high', 'Value must be between 40 and 600 mg/dl.'],
  ])('validates glucose input %j on create and edit', async (value, message) => {
    const response = await patient.post('/api/readings').send({ ...reading, glucoseValue: value }).expect(400);
    expect(response.body.error.fields.glucoseValue).toBe(message);
    if (value !== undefined) {
      const data = await other.post('/api/readings').send(reading).expect(201);
      const edit = await other.patch(`/api/readings/${data.body.data.id}`).send({ glucoseValue: value }).expect(400);
      expect(edit.body.error.fields.glucoseValue).toBe(message);
      await other.delete(`/api/readings/${data.body.data.id}`).expect(204);
    }
  });

  it.each([40, 600])('accepts boundary %i', async (glucoseValue) => {
    const result = await patient.post('/api/readings').send({ ...reading, date: `2024-02-${glucoseValue === 40 ? '10' : '11'}`, glucoseValue }).expect(201);
    expect(result.body.data.glucoseValue).toBe(glucoseValue);
  });

  it.each([
    [{ date: '2999-01-01' }, 'date', 'Date cannot be in the future.'],
    [{ date: '2025-02-29' }, 'date', 'Enter a valid date.'],
    [{ date: '2026-04-31' }, 'date', 'Enter a valid date.'],
    [{ timeSlot: 'snack' }, 'timeSlot', 'Choose a valid time slot.'],
  ])('rejects invalid calendar dates and slots', async (changes, field, message) => {
    const result = await patient.post('/api/readings').send({ ...reading, ...changes }).expect(400);
    expect(result.body.error.fields[field]).toBe(message);
  });

  it('settles concurrent duplicate writes through the PostgreSQL constraint', async () => {
    const data = { ...reading, date: '2024-03-01' };
    const results = await Promise.all([1, 2].map(() => patient.post('/api/readings').send(data)));
    expect(results.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(results.find(({ status }) => status === 409).body.error.message)
      .toBe('You already have an After lunch reading for this date.');
  });

  it('stores at most four readings per day and rejects conflicting edits', async () => {
    const data = { ...reading, date: '2024-03-02' };
    const added = await Promise.all(SLOT_IDS.map((timeSlot) => patient.post('/api/readings').send({ ...data, timeSlot }).expect(201)));
    const full = await patient.post('/api/readings').send(data).expect(409);
    expect(full.body.error.message).toBe('You can add only 4 readings per day.');
    await patient.patch(`/api/readings/${added[0].body.data.id}`).send({ timeSlot: 'after_lunch' }).expect(409);
    const { rows: [{ count }] } = await db.pool.query('SELECT count(*)::int AS count FROM readings WHERE reading_date = $1', [data.date]);
    expect(count).toBe(4);
  });

  it('keeps history, detail, update, and deletion private to the owner', async () => {
    const { body } = await other.post('/api/readings').send({ ...reading, date: '2024-03-03' }).expect(201);
    const id = body.data.id;
    const others = await patient.get('/api/readings').expect(200);
    expect(others.body.data.map((entry) => entry.id)).not.toContain(id);
    await patient.get(`/api/readings/${id}`).expect(404);
    await patient.patch(`/api/readings/${id}`).send({ glucoseValue: 100 }).expect(404);
    await patient.delete(`/api/readings/${id}`).expect(404);
    await other.get(`/api/readings/${id}`).expect(200);
  });
});

it('paginates owned readings with a consistent order and total, even past the last page', async () => {
  const full = await patient.get('/api/readings?limit=100').expect(200);
  expect(full.body.pagination.total).toBe(full.body.data.length);
  const first = await patient.get('/api/readings?page=1&limit=2').expect(200);
  const second = await patient.get('/api/readings?page=2&limit=2').expect(200);
  expect([...first.body.data, ...second.body.data]).toEqual(full.body.data.slice(0, 4));
  const past = await patient.get('/api/readings?page=999&limit=2').expect(200);
  expect(past.body.data).toEqual([]);
  expect(past.body.pagination).toEqual({ page: 999, limit: 2, total: full.body.data.length, totalPages: Math.ceil(full.body.data.length / 2) });
});

it.each(['page=0', 'page=1.5', 'page=1&page=2', 'limit=101', 'limit=bad'])('rejects invalid pagination %s', async (query) => {
  await patient.get(`/api/readings?${query}`).expect(400);
});
