import Redis from 'ioredis';

export function createReportCache(url) {
  if (!url) return undefined;
  const redis = new Redis(url, {
    enableOfflineQueue: false,
    connectTimeout: 2000,
    commandTimeout: 250,
    maxRetriesPerRequest: 0,
    retryStrategy: () => 3000,
  });
  redis.on('error', () => {
    // Reports remain available from PostgreSQL during Redis outages.
  });
  return redis;
}

export async function cachedReport({ pool, redis, namespace, userId, type, date, load }) {
  if (redis?.status !== 'ready') return load();
  const { rows: [user] } = await pool.query('SELECT reading_revision FROM users WHERE id = $1', [userId]);
  if (!user) return load();
  const key = `${namespace}:reports:v1:${userId}:${type}:${date}:${user.reading_revision}`;
  try {
    const stored = await redis.get(key);
    if (stored) return JSON.parse(stored);
  } catch {
    // A cache miss or outage uses the same database path.
  }
  const result = await load();
  try {
    await redis.set(key, JSON.stringify(result), 'EX', 300);
  } catch {
    // The database result is still usable.
  }
  return result;
}
