import { randomUUID } from 'node:crypto';
import { createPool } from '../src/config/db.js';
import { migrate } from '../src/migrate.js';

export async function testDatabase() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || !decodeURIComponent(new URL(url).pathname).endsWith('_test') || url === process.env.DATABASE_URL) {
    throw new Error('Set TEST_DATABASE_URL to a separate PostgreSQL database with a name ending in _test.');
  }
  const schemaName = 'test_' + randomUUID().replaceAll('-', '');
  const admin = createPool(url);
  const pool = createPool(url, { options: `-c search_path=${schemaName}` });
  const close = async () => {
    await pool.end();
    try {
      await admin.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
    } finally {
      await admin.end();
    }
  };
  try {
    await admin.query(`CREATE SCHEMA "${schemaName}"`);
    await migrate(pool);
    return { pool, schemaName, close };
  } catch (error) {
    await close();
    throw error;
  }
}

export function testConfig(schemaName, options = {}) {
  return {
    schemaName, timeZone: 'Asia/Kolkata', bcryptRounds: 4,
    sessionSecret: 'test-session-secret-with-at-least-32-characters',
    clientOrigin: 'http://localhost:5173', cookieSecure: false, ...options,
  };
}
