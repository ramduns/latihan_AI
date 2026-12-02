import { loadConfig } from './config/env.js';
import { createPgPool } from './db/pool.js';
import { createApp } from './app.js';
import { ConsoleEmailProvider } from './services/email.js';
import { LocalStorageProvider } from './services/storage.js';

const config = loadConfig();
const db = createPgPool(config.databaseUrl);
const storage = new LocalStorageProvider(config.uploadDir, config.apiUrl);
const emailProvider = new ConsoleEmailProvider();

const app = createApp({
  db,
  config,
  storage,
  emailProvider,
});

const server = app.listen(config.port, () => {
  console.info(`Portfolio CMS API listening on port ${config.port}`);
});

async function shutdown(): Promise<void> {
  server.close(async () => {
    await db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
