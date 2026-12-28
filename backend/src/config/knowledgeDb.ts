
import 'dotenv/config';
import { Pool } from 'pg';

// ==========================================
// 1. REQUIRED ENVIRONMENT VARIABLES
// ==========================================

const required = [
  'RAG_READER_DB_USER',
  'RAG_READER_DB_PASSWORD',
] as const;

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
// 3. RAG READER DATABASE POOL
// ==========================================

export const knowledgePool = new Pool({
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 15433),
  database: process.env.DB_NAME ?? 'querymind',

  user: process.env.RAG_READER_DB_USER,
  password: process.env.RAG_READER_DB_PASSWORD,

  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 10000,
  max: 3,

  // Enable SSL in production.
  ssl: isProduction
    ? { rejectUnauthorized: false }
    : false,

  application_name: 'querymind-rag-reader',
});

// ==========================================
// 4. CONNECTION ERROR HANDLING
// ==========================================

knowledgePool.on('error', (err) => {
  console.error(
    '[QueryMind] RAG reader database connection error:',
    err.message
  );
});
