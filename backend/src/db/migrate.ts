import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../config/env.js';
import { createPgPool } from './pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.resolve(__dirname, '../../migrations');

async function run(): Promise<void> {
  const direction = process.argv[2] === 'down' ? 'down' : 'up';
  const config = loadConfig();
  const pool = createPgPool(config.databaseUrl);

  try {
    const files = (await fs.readdir(migrationsDir))
      .filter((f) => f.endsWith(`.${direction}.sql`))
      .sort((a, b) => (direction === 'up' ? a.localeCompare(b) : b.localeCompare(a)));

    for (const file of files) {
      const sql = await fs.readFile(path.join(migrationsDir, file), 'utf-8');
      await pool.query(sql);
      console.info(`Executed migration: ${file}`);
    }
  } finally {
    await pool.close();
  }
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
