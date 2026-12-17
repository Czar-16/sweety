import express from 'express';

export function createApp({ pool }) {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ data: { status: 'ok' } });
    } catch {
      res.status(503).json({ error: { code: 'UNAVAILABLE', message: 'Database is unavailable.' } });
    }
  });

  return app;
}
