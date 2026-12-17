import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import { DEFAULT_TIME_ZONE, todayIn } from '@sweety/shared';
import { databaseUrl } from './config/env.js';
import { createPool } from './config/db.js';
import { logIncompleteDay, reminderDate, REMINDER_QUEUE } from './services/reminders.js';

let pool;
let connection;
let queue;
let worker;

async function shutdown() {
  await worker?.close();
  await queue?.close();
  connection?.disconnect();
  await pool?.end();
}

try {
  const { REDIS_URL, APP_TIMEZONE, REDIS_KEY_PREFIX } = process.env;
  if (!REDIS_URL) throw new Error('Set REDIS_URL to run the reminder worker.');
  const timeZone = APP_TIMEZONE || DEFAULT_TIME_ZONE;
  todayIn(timeZone); // Validate the timezone before creating a scheduling record.
  pool = createPool(databaseUrl());
  await pool.query('SELECT 1 FROM reminder_logs LIMIT 1');
  connection = new Redis(REDIS_URL, { maxRetriesPerRequest: null });
  connection.on('error', (error) => console.error('Reminder Redis connection:', error.code || error.name));
  const options = { connection, prefix: REDIS_KEY_PREFIX || 'sweety' };
  queue = new Queue(REMINDER_QUEUE, options);
  queue.on('error', (error) => console.error('Reminder queue:', error.code || error.name));
  await queue.upsertJobScheduler('daily-incomplete-readings', { pattern: '0 5 0 * * *', tz: timeZone }, {
    name: 'log-incomplete-readings',
    opts: { attempts: 3, backoff: { type: 'fixed', delay: 10_000 }, removeOnComplete: 30, removeOnFail: 30 },
  });
  worker = new Worker(REMINDER_QUEUE, async (job) => {
    const date = reminderDate(timeZone, new Date(job.opts.prevMillis ?? job.timestamp));
    const inserted = await logIncompleteDay(pool, date, timeZone);
    console.log(`Reminder logs for ${date}: ${inserted} new.`);
    return inserted;
  }, options);
  worker.on('error', (error) => console.error('Reminder worker:', error.code || error.name));
  worker.on('failed', (job, error) => console.error('Reminder job failed:', job?.name, error.code || error.name));
  console.log(`Reminder worker running daily at 00:05 in ${timeZone}.`);
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void shutdown(); });
} catch (error) {
  console.error('Unable to start reminder worker:', error.message);
  await shutdown();
  process.exitCode = 1;
}
