import 'dotenv/config';
import { z } from 'zod';

const configSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_ORIGIN: z.string().url().default('http://localhost:3000'),
});

const result = configSchema.safeParse(process.env);

if (!result.success) {
  throw new Error(`Invalid backend configuration: ${result.error.message}`);
}

export const config = {
  port: result.data.PORT,
  webOrigin: result.data.WEB_ORIGIN,
};
