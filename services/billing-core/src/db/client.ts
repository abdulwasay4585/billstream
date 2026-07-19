import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL ||
  'postgresql://billstream:billstream_secret@localhost:5432/billstream_db';

export const db = new Pool({
  connectionString,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
});

db.on('error', (err) => {
  console.error('Unexpected database pool error:', err);
});

export async function testConnection() {
  try {
    const client = await db.connect();
    await client.query('SELECT NOW()');
    client.release();
    console.log('✅ PostgreSQL connection established');
  } catch (err) {
    console.error('❌ PostgreSQL connection failed:', err);
    console.log('⚠️  Running in mock mode (no DB). Seed data will be served.');
  }
}

// ─── Query helper with error handling ────────────────────────────────────────
export async function query<T = any>(
  text: string,
  params?: any[]
): Promise<T[]> {
  const result = await db.query(text, params);
  return result.rows as T[];
}

export async function queryOne<T = any>(
  text: string,
  params?: any[]
): Promise<T | null> {
  const result = await db.query(text, params);
  return result.rows[0] as T || null;
}
