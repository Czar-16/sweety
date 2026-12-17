import bcrypt from 'bcrypt';
import { calendarDate, daysInMonth, previousMonth, SLOT_IDS, todayIn } from '@sweety/shared';
import { createPool } from '../src/config/db.js';
import { databaseUrl } from '../src/config/env.js';

const demo = {
  id: '243e9c73-8600-4bc5-a3bb-424384514a60',
  name: 'Jamie Parker',
  role: 'patient',
  email: 'demo@sweety.example',
  password: 'SweetyDemo2026!',
};

const doctor = {
  id: '14b61246-7f79-4f89-bed4-e1cd84d39727',
  name: 'Dr. Avery Shah',
  role: 'doctor',
  email: 'doctor@sweety.example',
  password: 'SweetyDoctor2026!',
};

async function ensureAccount(connection, account, hash) {
  await connection.query(`
    INSERT INTO users (id, name, email, password_hash, role) VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT DO NOTHING
  `, [account.id, account.name, account.email, hash, account.role]);
  const { rowCount } = await connection.query(
    'SELECT 1 FROM users WHERE id = $1 AND email = $2 AND role = $3', [account.id, account.email, account.role],
  );
  if (!rowCount) throw new Error('A demo account identity conflicts with an existing account.');
}

function samples(today) {
  const [year, month, currentDay] = today.split('-').map(Number);
  const previous = previousMonth(today);
  const periods = [
    { ...previous, end: daysInMonth(previous.year, previous.month) },
    { year, month, end: currentDay },
  ];
  return periods.flatMap(({ year, month, end }) =>
    Array.from({ length: end }, (_, index) => index + 1).flatMap((day) => {
      const date = calendarDate(year, month, day);
      if (day % 4 === 1 && day !== 1 && date !== today) return [];
      const total = date === today ? 2 : day % 3 === 0 ? 4 : day % 3 + 1;
      return SLOT_IDS.slice(0, total).map((slot, index) => {
        const value = date === today ? 103 + index * 29 : 91 + ((day * 11 + month * 5 + index * 17) % 62);
        return [date, slot, value];
      });
    }),
  );
}

let pool;
let connection;
try {
  pool = createPool(databaseUrl());
  const [patientHash, doctorHash] = await Promise.all([demo, doctor].map(({ password }) => bcrypt.hash(password, 12)));
  const readings = samples(todayIn(process.env.APP_TIMEZONE));
  connection = await pool.connect();
  await connection.query('BEGIN');
  await ensureAccount(connection, demo, patientHash);
  await ensureAccount(connection, doctor, doctorHash);
  await connection.query(`
    INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2) ON CONFLICT DO NOTHING
  `, [doctor.id, demo.id]);
  let inserted = 0;
  for (const [date, slot, value] of readings) {
    const result = await connection.query(`
      INSERT INTO readings (user_id, reading_date, time_slot, glucose_value) VALUES ($1, $2, $3, $4)
      ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING
    `, [demo.id, date, slot, value]);
    inserted += result.rowCount;
  }
  await connection.query('COMMIT');
  console.log(`Demo patient and assigned doctor ready. Inserted ${inserted} fictional readings.`);
} catch (error) {
  if (connection) await connection.query('ROLLBACK');
  console.error('Demo seed failed:', error.message);
  process.exitCode = 1;
} finally {
  connection?.release();
  await pool?.end();
}
