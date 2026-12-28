
import 'dotenv/config';
import { Pool } from 'pg';

// ==========================================
// 1. REQUIRED ENVIRONMENT VARIABLES
// ==========================================

const required = ['RAG_DB_USER', 'RAG_DB_PASSWORD'] as const;

for (const key of required) {
  if (!process.env[key]?.trim()) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

// ==========================================
// 2. DATABASE CONFIGURATION
// ==========================================

const isProduction = process.env.NODE_ENV === 'production';

// ==========================================
// 3. RAG SEED DATABASE POOL
// ==========================================

export const seedPool = new Pool({
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 15433),
  database: process.env.DB_NAME ?? 'querymind',

  user: process.env.RAG_DB_USER,
  password: process.env.RAG_DB_PASSWORD,

  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 10000,
  max: 2,

  // Enable SSL in production.
  ssl: isProduction
    ? { rejectUnauthorized: false }
    : false,

  application_name: 'querymind-rag-seed',
});

// ==========================================
// 4. CONNECTION ERROR HANDLING
// ==========================================

seedPool.on('error', (err) => {
  console.error(
    '[QueryMind] RAG seed database connection error:',
    err.message
  );
});
