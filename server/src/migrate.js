import { readdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { databaseUrl } from './config/env.js';
import { createPool } from './config/db.js';

const directory = new URL('../migrations/', import.meta.url);

export async function migrate(pool) {
  const files = (await readdir(directory)).filter((file) => /^\d+_.+\.sql$/.test(file)).sort();
  const connection = await pool.connect();
  try {
    await connection.query('BEGIN');
    // Serialize migration runners during deployment.
    await connection.query('SELECT pg_advisory_xact_lock($1)', [586193]);
    await connection.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    const { rows } = await connection.query('SELECT name FROM schema_migrations');
    const applied = new Set(rows.map(({ name }) => name));
    const completed = [];
    for (const file of files) {
      if (applied.has(file)) continue;
      await connection.query(await readFile(new URL(file, directory), 'utf8'));
      await connection.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
      completed.push(file);
    }
    await connection.query('COMMIT');
    return completed;
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  } finally {
    connection.release();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let pool;
  try {
    pool = createPool(databaseUrl());
    const completed = await migrate(pool);
    console.log(completed.length ? `Applied ${completed.join(', ')}` : 'Database is up to date.');
  } catch (error) {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool?.end();
  }
}
