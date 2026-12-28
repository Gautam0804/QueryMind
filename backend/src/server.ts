
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import { pool, historyPool, authPool } from './config/db';
import queryRouter from './routes/query';
import analyticsRouter from './routes/analytics';
import queryHistoryRouter from './routes/queryHistory';
import authRouter from './routes/auth';
import { getSchemaTables } from './services/schema';

const app = express();

const port = Number(process.env.PORT) || 4000;
const host = '0.0.0.0';

const frontendUrl =
  process.env.FRONTEND_URL ?? 'http://localhost:3000';

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Invalid PORT environment variable.');
}

app.disable('x-powered-by');

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(
  cors({
    origin: frontendUrl,
    credentials: true,
  }),
);

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

// ==========================================
// HEALTH CHECK
// ==========================================

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'QueryMind API',
  });
});

// ==========================================
// AUTHENTICATION
// ==========================================

app.use('/api/auth', authRouter);

// ==========================================
// DATABASE HEALTH CHECK
// ==========================================

app.get('/api/db-health', async (_req, res) => {
  try {
    await pool.query('SELECT 1 AS connected');

    res.json({
      status: 'ok',
      database: 'connected',
    });
  } catch (error) {
    console.error(
      '[DB Health] Connection failed:',
      error instanceof Error ? error.message : error,
    );

    res.status(503).json({
      status: 'error',
      database: 'unavailable',
      message: 'Database connection failed.',
    });
  }
});

// ==========================================
// DATABASE SCHEMA
// ==========================================

app.get('/api/schema', async (_req, res) => {
  try {
    const tables = await getSchemaTables();

    res.json({ tables });
  } catch (error) {
    console.error(
      '[Schema] Failed to retrieve schema:',
      error instanceof Error ? error.message : error,
    );

    res.status(503).json({
      error: 'Unable to retrieve database schema.',
    });
  }
});

// ==========================================
// APPLICATION ROUTES
// ==========================================

app.use('/api/analytics', analyticsRouter);
app.use('/api/query-history', queryHistoryRouter);
app.use('/api/query', queryRouter);

// ==========================================
// 404 HANDLER
// ==========================================

app.use((_req, res) => {
  res.status(404).json({
    error: 'Route not found.',
  });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(
      '[QueryMind API] Unhandled error:',
      err instanceof Error ? err.message : 'Unknown error',
    );

    if (res.headersSent) return;

    res.status(500).json({
      error: 'Internal server error.',
    });
  },
);

// ==========================================
// SERVER START
// ==========================================

const server = app.listen(port, host, () => {
  console.log(
    `QueryMind API running on ${host}:${port}`,
  );
});

server.on('error', (error) => {
  console.error('[QueryMind] Server startup error:', error);
  process.exit(1);
});

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

let shuttingDown = false;

async function shutdown() {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log('[QueryMind] Shutting down server...');

  server.close(async (error) => {
    if (error) {
      console.error('[QueryMind] Server shutdown error:', error);
    }

    await Promise.allSettled([
      pool.end(),
      historyPool.end(),
      authPool.end(),
    ]);

    process.exit(error ? 1 : 0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
