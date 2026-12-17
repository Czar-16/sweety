import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { testConfig, testDatabase } from './test-db.js';

const entries = new Map();
const redis = {
  status: 'ready',
  get: vi.fn(async (key) => entries.get(key)),
  set: vi.fn(async (key, value) => entries.set(key, value)),
};
let db;
let user;
let other;
const date = '2024-06-01';
const path = `/api/reports/daily?date=${date}`;

beforeAll(async () => {
  db = await testDatabase();
  const app = createApp({ pool: db.pool, config: testConfig(db.schemaName), redis });
  user = request.agent(app);
  other = request.agent(app);
  await Promise.all([user, other].map((agent, index) => agent.post('/api/auth/register')
    .send({ name: 'Cache Fixture', email: `cache-${index}@example.test`, password: 'fixture-pass' }).expect(201)));
});
afterAll(() => db?.close());

it('reuses a user-scoped entry and bypasses old versions after create, edit, and delete', async () => {
  expect((await user.get(path).expect(200)).body.data.stats.count).toBe(0);
  expect((await user.get(path).expect(200)).body.data.stats.count).toBe(0);
  expect(redis.set).toHaveBeenCalledTimes(1);
  expect(redis.set.mock.calls[0].slice(2)).toEqual(['EX', 300]);

  const { body } = await user.post('/api/readings').send({ date, timeSlot: 'after_lunch', glucoseValue: 111 }).expect(201);
  expect((await user.get(path).expect(200)).body.data.stats.highest).toBe(111);
  expect((await other.get(path).expect(200)).body.data.stats.count).toBe(0);

  const id = body.data.id;
  await user.patch(`/api/readings/${id}`).send({ glucoseValue: 122 }).expect(200);
  expect((await user.get(path).expect(200)).body.data.stats.highest).toBe(122);
  await user.delete(`/api/readings/${id}`).expect(204);
  expect((await user.get(path).expect(200)).body.data.stats.count).toBe(0);
});

it('returns database results if Redis read and write commands fail', async () => {
  redis.get.mockRejectedValueOnce(new Error('offline'));
  redis.set.mockRejectedValueOnce(new Error('offline'));
  const result = await user.get(path).expect(200);
  expect(result.body.data.stats.count).toBe(0);
});
