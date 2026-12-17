import pg from 'pg';

export function createPool(connectionString, options = {}) {
  const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 5000, ...options });
  pool.on('error', (error) => console.error('Idle PostgreSQL connection error:', error.code || 'unknown'));
  return pool;
}
