import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import { createApp } from '../src/app.js';
import { testDatabase } from './test-db.js';

const account = { name: 'Jamie Example', email: 'Jamie@example.test', password: 'demo-password' };
let db;
let app;

beforeAll(async () => {
  db = await testDatabase();
  app = createApp({ pool: db.pool, config: {
    schemaName: db.schemaName, timeZone: 'Asia/Kolkata', bcryptRounds: 4,
    sessionSecret: 'test-session-secret-with-at-least-32-characters',
    clientOrigin: 'http://localhost:5173', port: 3000, cookieSecure: false,
  } });
});
afterAll(() => db?.close());

async function register(email) {
  return request(app).post('/api/auth/register').send({ ...account, email }).expect(201);
}

describe('authentication', () => {
  it('creates a user and persists an HttpOnly session without exposing the password hash', async () => {
    const agent = request.agent(app);
    const registration = await agent.post('/api/auth/register').send(account).expect(201);
    const { user } = registration.body.data;
    expect(user).toEqual({ id: expect.any(String), name: account.name, email: 'jamie@example.test', role: 'patient' });
    expect(registration.headers['set-cookie'][0]).toMatch(/HttpOnly; SameSite=Lax/i);
    const { rows: [stored] } = await db.pool.query('SELECT password_hash FROM users WHERE id = $1', [user.id]);
    expect(stored.password_hash).not.toEqual(account.password);
    expect(await bcrypt.compare(account.password, stored.password_hash)).toBe(true);
    const profile = await agent.get('/api/auth/me').expect(200);
    expect(profile.body.data.user).toEqual(user);
  });

  it('rejects duplicate emails after normalization', async () => {
    await register('duplicate@example.test');
    const response = await request(app).post('/api/auth/register')
      .send({ ...account, email: '  DUPLICATE@example.test  ' }).expect(409);
    expect(response.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('accepts valid login and invalidates the stored session on logout', async () => {
    await register('login@example.test');
    const agent = request.agent(app);
    const login = await agent.post('/api/auth/login').send({ ...account, email: 'login@example.test' }).expect(200);
    await agent.get('/api/auth/me').expect(200);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
    await request(app).get('/api/auth/me').set('Cookie', login.headers['set-cookie'][0].split(';')[0]).expect(401);
  });

  it('returns the same error for an unknown email and a wrong password', async () => {
    await register('known@example.test');
    const wrong = await request(app).post('/api/auth/login')
      .send({ email: 'known@example.test', password: 'wrong-password' }).expect(401);
    const unknown = await request(app).post('/api/auth/login')
      .send({ email: 'unknown@example.test', password: 'wrong-password' }).expect(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it('validates credentials and denies unauthorized access', async () => {
    const result = await request(app).post('/api/auth/register').send({ email: 'bad', password: 'short' }).expect(400);
    expect(Object.keys(result.body.error.fields)).toEqual(['name', 'email', 'password']);
    await request(app).get('/api/auth/me').expect(401);
  });

  it('rejects cross-origin browser writes', async () => {
    await request(app).post('/api/auth/register').set('Origin', 'https://irrelevant.example').send(account).expect(403);
  });

  it('accepts registration and subsequent writes from the Express-served localhost frontend', async () => {
    const agent = request.agent(app);
    const register = await agent.post('/api/auth/register')
      .set('Host', 'localhost:3000').set('Origin', 'http://localhost:3000')
      .send({ ...account, email: 'express-frontend@example.test' }).expect(201);
    expect(register.body.data.user.email).toBe('express-frontend@example.test');
    await agent.post('/api/auth/logout')
      .set('Host', 'localhost:3000').set('Origin', 'http://localhost:3000').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('accepts the configured Vite origin through the local API proxy', async () => {
    await request(app).post('/api/auth/register')
      .set('Host', 'localhost:3000').set('Origin', 'http://localhost:5173')
      .send({ ...account, email: 'vite-frontend@example.test' }).expect(201);
  });

  it.each([
    ['localhost:8080', 'http://localhost:3000', 'same-site'],
    ['localhost:3000', 'http://localhost:9999', 'same-site'],
    ['localhost:3000', 'http://localhost:3000', 'cross-site'],
  ])('rejects writes from untrusted local port and request metadata combinations', async (host, origin, site) => {
    await request(app).post('/api/auth/register')
      .set('Host', host).set('Origin', origin).set('Sec-Fetch-Site', site)
      .send({ ...account, email: 'blocked@example.test' }).expect(403);
  });
});
