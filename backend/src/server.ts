import { app } from './app.js';
import { config } from './config.js';
import { ensureAuthSchema } from './lib/ensure-auth-schema.js';

await ensureAuthSchema();
console.log('Better Auth database schema is available.');

app.listen(config.port, '0.0.0.0', () => {
  console.log(`COHDARP API listening on http://localhost:${config.port}`);
});
