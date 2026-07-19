import fs from 'fs';
import path from 'path';
import { db } from './client';
import dotenv from 'dotenv';

dotenv.config();

export async function runMigrations() {
  console.log('🔄 Running database migrations...');
  
  const sqlPath = path.join(__dirname, '../../migrations/init.sql');
  if (!fs.existsSync(sqlPath)) {
    console.error(`❌ Migration SQL file not found at ${sqlPath}`);
    process.exit(1);
  }

  const sql = fs.readFileSync(sqlPath, 'utf8');

  try {
    // pg Pool query can run multiple SQL commands in a single string
    await db.query(sql);
    console.log('✅ Database schema initialized successfully');
  } catch (err: any) {
    console.error('❌ Migration failed:', err.message || err);
    process.exit(1);
  } finally {
    await db.end();
  }
}

if (require.main === module) {
  runMigrations();
}
