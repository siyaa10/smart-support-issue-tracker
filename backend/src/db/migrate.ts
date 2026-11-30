import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrationsAndSeed(): Promise<void> {
  const client = await pool.connect();
  try {
    console.log('[Database] Connecting to PostgreSQL database:', process.env.PGDATABASE);

    const schemaPath = path.join(__dirname, 'schema.sql');
    const seedPath = path.join(__dirname, 'seed.sql');

    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    const seedSql = fs.readFileSync(seedPath, 'utf8');

    console.log('[Database] Starting atomic migration & seed transaction...');
    await client.query('BEGIN');

    console.log('[Database] Executing schema.sql...');
    await client.query(schemaSql);
    console.log('[Database] Schema execution successful.');

    console.log('[Database] Executing seed.sql...');
    await client.query(seedSql);
    console.log('[Database] Seed data execution successful.');

    await client.query('COMMIT');
    console.log('[Database] Transaction committed successfully.');

    const userCountRes = await client.query('SELECT COUNT(*) FROM users');
    const ticketCountRes = await client.query('SELECT COUNT(*) FROM tickets');
    console.log(`[Database] Verification: ${userCountRes.rows[0].count} users, ${ticketCountRes.rows[0].count} tickets present.`);
  } catch (error) {
    try {
      await client.query('ROLLBACK');
      console.log('[Database] Transaction rolled back due to error.');
    } catch (rbErr) {
      console.error('[Database] Rollback error:', rbErr);
    }
    console.error('[Database] Migration/Seed error:', error);
    throw error;
  } finally {
    client.release();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runMigrationsAndSeed()
    .then(() => {
      console.log('[Database] Migration & seed complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Database] Failed to migrate/seed:', err);
      process.exit(1);
    });
}
