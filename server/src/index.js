import { createApp } from './app.js';
import { createPool } from './config/db.js';
import { readConfig } from './config/env.js';

let pool;
try {
  const config = readConfig();
  pool = createPool(config.databaseUrl);
  await pool.query('SELECT name FROM schema_migrations LIMIT 1');
  const server = createApp({ pool, config }).listen(config.port);
  server.once('listening', () => console.log(`Sweety API listening on port ${config.port}`));
  server.once('error', async (error) => {
    console.error('Unable to listen:', error.message);
    await pool.end();
    process.exitCode = 1;
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(() => pool.end()));
  }
} catch (error) {
  console.error('Unable to start Sweety:', error.message);
  await pool?.end();
  process.exitCode = 1;
}
