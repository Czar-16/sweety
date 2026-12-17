import bcrypt from 'bcrypt';
import { afterAll, beforeAll, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { testConfig, testDatabase } from './test-db.js';

const date = '2026-10-15';
let db;
let app;
let doctor;
let patient;
let assigned;
let unassigned;
let doctorId;

beforeAll(async () => {
  db = await testDatabase();
  app = createApp({ pool: db.pool, config: testConfig(db.schemaName) });
  patient = request.agent(app);
  const other = request.agent(app);
  const credentials = { name: 'Assigned Fixture', email: 'assigned@example.test', password: 'fixture-password' };
  const created = await patient.post('/api/auth/register').send({ ...credentials, role: 'doctor' }).expect(201);
  assigned = created.body.data.user;
  const separate = await other.post('/api/auth/register')
    .send({ ...credentials, name: 'Unassigned Fixture', email: 'unassigned@example.test' }).expect(201);
  unassigned = separate.body.data.user;
  await patient.post('/api/readings').send({ date, timeSlot: 'after_lunch', glucoseValue: 118 }).expect(201);
  await other.post('/api/readings').send({ date, timeSlot: 'after_lunch', glucoseValue: 400 }).expect(201);
  const passwordHash = await bcrypt.hash(credentials.password, 4);
  const { rows: [{ id }] } = await db.pool.query(`
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('Doctor Fixture', 'doctor@example.test', $1, 'doctor') RETURNING id
  `, [passwordHash]);
  doctorId = id;
  await db.pool.query('INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2)', [doctorId, assigned.id]);
  doctor = request.agent(app);
  await doctor.post('/api/auth/login').send({ email: 'doctor@example.test', password: credentials.password }).expect(200);
});
afterAll(() => db?.close());

it('keeps public registration patient-only and protects the doctor namespace', async () => {
  expect(assigned.role).toBe('patient');
  await patient.get('/api/doctor/patients').expect(403);
  await request(app).get('/api/doctor/patients').expect(401);
});

it('lists only assigned patients and returns their report with no other readings', async () => {
  const directory = await doctor.get('/api/doctor/patients').expect(200);
  expect(directory.body.data).toEqual([{ id: assigned.id, name: assigned.name, email: assigned.email }]);
  const report = await doctor.get(`/api/doctor/patients/${assigned.id}/reports/daily`).query({ date }).expect(200);
  expect(report.body.data.stats).toEqual({ highest: 118, lowest: 118, average: 118, count: 1 });
  await doctor.get(`/api/doctor/patients/${unassigned.id}/reports/daily`).query({ date }).expect(404);
});

it('blocks doctor reading writes and patient impersonation', async () => {
  await doctor.post('/api/readings').send({ date, timeSlot: 'after_lunch', glucoseValue: 120 }).expect(403);
  await doctor.get(`/api/reports/daily?date=${date}`).expect(403);
  await doctor.patch(`/api/doctor/patients/${assigned.id}/reports/daily`).query({ date }).send({ glucoseValue: 200 }).expect(404);
});

it('rechecks assignments on every report request', async () => {
  await db.pool.query('DELETE FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2', [doctorId, assigned.id]);
  await doctor.get(`/api/doctor/patients/${assigned.id}/reports/daily`).query({ date }).expect(404);
  expect((await doctor.get('/api/doctor/patients').expect(200)).body.data).toEqual([]);
});
