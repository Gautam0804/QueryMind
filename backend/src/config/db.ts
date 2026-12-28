
import 'dotenv/config';
import { Pool, PoolConfig } from 'pg';

// ==========================================
// 1. REQUIRED ENVIRONMENT VARIABLES
// ==========================================

const requiredEnv = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
  'HISTORY_DB_USER',
  'HISTORY_DB_PASSWORD',
  'AUTH_DB_USER',
  'AUTH_DB_PASSWORD',
] as const;

for (const key of requiredEnv) {
  if (!process.env[key]?.trim()) {
    throw new Error(
      `Missing required environment variable: ${key}`
    );
  }
}

// ==========================================
// 2. DATABASE CONFIGURATION
// ==========================================

const port = Number(process.env.DB_PORT);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('DB_PORT must be a valid port number.');
}

const isProduction = process.env.NODE_ENV === 'production';

const commonConfig: PoolConfig = {
  host: process.env.DB_HOST,
  port,
  database: process.env.DB_NAME,

  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 10000,
  max: 5,

  // SSL enabled in production.
  // SSL disabled for local Docker.
  ssl: isProduction
    ? { rejectUnauthorized: false }
    : false,
};

// ==========================================
// 3. MAIN DATABASE POOL
// ==========================================

// Used for schema inspection and query execution.

export const pool = new Pool({
  ...commonConfig,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  application_name: 'querymind-backend',
});

// ==========================================
// 4. QUERY HISTORY DATABASE POOL
// ==========================================

// Used for saving and retrieving query history.

export const historyPool = new Pool({
  ...commonConfig,
  user: process.env.HISTORY_DB_USER,
  password: process.env.HISTORY_DB_PASSWORD,
  application_name: 'querymind-history-writer',
});

// ==========================================
// 5. AUTHENTICATION DATABASE POOL
// ==========================================

// Used for authentication and user records.

export const authPool = new Pool({
  ...commonConfig,
  user: process.env.AUTH_DB_USER,
  password: process.env.AUTH_DB_PASSWORD,
  application_name: 'querymind-auth-writer',
});

// ==========================================
// 6. CONNECTION ERROR HANDLING
// ==========================================

pool.on('error', (err) => {
  console.error(
    '[QueryMind] Main database connection error:',
    err.message
  );
});

historyPool.on('error', (err) => {
  console.error(
    '[QueryMind] History database connection error:',
    err.message
  );
});

authPool.on('error', (err) => {
  console.error(
    '[QueryMind] Authentication database connection error:',
    err.message
  );
});

// ==========================================
// 7. DATABASE CONNECTION TEST
// ==========================================

export const testDatabaseConnection = async () => {
  const connections = [
    { name: 'Main Database', pool: pool },
    { name: 'History Database', pool: historyPool },
    { name: 'Authentication Database', pool: authPool },
  ];

  for (const connection of connections) {
    try {
      await connection.pool.query('SELECT 1');

      console.log(
        `[QueryMind] ${connection.name} connected successfully.`
      );
    } catch (error) {
      console.error(
        `[QueryMind] ${connection.name} connection failed:`,
        error instanceof Error ? error.message : error
      );

      throw error;
    }
  }
};
