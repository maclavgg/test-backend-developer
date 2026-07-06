import { buildApp, type Config } from './composition-root.js';

// Entry point: the ONLY place that reads process.env.
function loadConfig(): Config {
  const nodeEnv = (process.env.NODE_ENV as Config['nodeEnv'] | undefined) ?? 'development';
  const dbPath = process.env.DB_PATH ?? 'db/app.db';
  return { nodeEnv, dbPath };
}

const config = loadConfig();
const app = buildApp(config);
const port = Number(process.env.PORT ?? 3000);

await app.listen({ port, host: '0.0.0.0' });

// Graceful shutdown: let in-flight requests finish and release resources
// (e.g. the sqlite connection, closed via the onClose hook in the
// composition root) before the process actually exits.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    app.close().finally(() => process.exit(0));
  });
}
