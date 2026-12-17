import { createApp } from './app.js';
import { createPool } from './config/db.js';
import { createReportCache } from './services/report-cache.js';
import { readConfig } from './config/env.js';

let pool;
let redis;
try {
  const config = readConfig();
  pool = createPool(config.databaseUrl);
  await pool.query('SELECT name FROM schema_migrations LIMIT 1');
  redis = createReportCache(config.redisUrl);
  const server = createApp({ pool, config, redis }).listen(config.port);
  server.once('listening', () => console.log(`Sweety API listening on port ${config.port}`));
  server.once('error', async (error) => {
    console.error('Unable to listen:', error.message);
    redis?.disconnect();
    await pool.end();
    process.exitCode = 1;
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(() => {
      redis?.disconnect();
      void pool.end();
    }));
  }
} catch (error) {
  console.error('Unable to start Sweety:', error.message);
  redis?.disconnect();
  await pool?.end();
  process.exitCode = 1;
}
