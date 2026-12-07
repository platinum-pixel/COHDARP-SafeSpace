import 'dotenv/config';
import { z } from 'zod';

const configSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_ORIGIN: z
    .string()
    .default('http://localhost:3000')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim().replace(/\/+$/, ''))
        .filter(Boolean),
    )
    .refine((origins) => origins.every((origin) => z.string().url().safeParse(origin).success), {
      message: 'WEB_ORIGIN must be a comma-separated list of valid origins.',
    }),
  DATABASE_URL: z.string().url().optional(),
  BETTER_AUTH_BASE_URL: z
    .string()
    .url()
    .transform((value) => value.replace(/\/+$/, ''))
    .optional(),
  BETTER_AUTH_JWKS_URL: z.string().url().optional(),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  INITIAL_ADMIN_EMAIL: z.string().email().optional(),
  INITIAL_ADMIN_BOOTSTRAP_SECRET: z.string().min(32).optional(),
  RATE_LIMIT_HMAC_KEY: z.string().min(32).optional(),
  AWS_ACCESS_KEY_ID: z.string().min(1).optional(),
  AWS_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  AWS_ENDPOINT_URL_S3: z.string().url().optional(),
  AWS_REGION: z.string().min(1).optional(),
});

const result = configSchema.safeParse(process.env);

if (!result.success) {
  const invalidVariables = [
    ...new Set(result.error.issues.map((issue) => issue.path.map(String).join('.'))),
  ];
  throw new Error(`Invalid backend configuration for: ${invalidVariables.join(', ')}.`);
}

if (result.data.NODE_ENV === 'production') {
  const missing = [
    !process.env.WEB_ORIGIN && 'WEB_ORIGIN',
    !result.data.DATABASE_URL && 'DATABASE_URL',
    !result.data.RATE_LIMIT_HMAC_KEY && 'RATE_LIMIT_HMAC_KEY',
    !result.data.AWS_ACCESS_KEY_ID && 'AWS_ACCESS_KEY_ID',
    !result.data.AWS_SECRET_ACCESS_KEY && 'AWS_SECRET_ACCESS_KEY',
    !result.data.AWS_ENDPOINT_URL_S3 && 'AWS_ENDPOINT_URL_S3',
    !result.data.AWS_REGION && 'AWS_REGION',
    !result.data.BETTER_AUTH_BASE_URL && 'BETTER_AUTH_BASE_URL',
    !result.data.BETTER_AUTH_JWKS_URL && 'BETTER_AUTH_JWKS_URL',
    !result.data.BETTER_AUTH_SECRET && 'BETTER_AUTH_SECRET',
  ].filter(Boolean);

  if (missing.length > 0) {
    throw new Error(`Missing required production configuration: ${missing.join(', ')}.`);
  }

  if (result.data.WEB_ORIGIN.some((origin) => !origin.startsWith('https://'))) {
    throw new Error('Production WEB_ORIGIN values must use HTTPS.');
  }
  if (
    !result.data.BETTER_AUTH_BASE_URL ||
    !result.data.WEB_ORIGIN.includes(result.data.BETTER_AUTH_BASE_URL)
  ) {
    throw new Error(
      'BETTER_AUTH_BASE_URL must match one of the configured WEB_ORIGIN values. ' +
        `Received BETTER_AUTH_BASE_URL="${result.data.BETTER_AUTH_BASE_URL ?? ''}" and ` +
        `WEB_ORIGIN="${result.data.WEB_ORIGIN.join(', ')}".`,
    );
  }
}

export const config = {
  nodeEnv: result.data.NODE_ENV,
  port: result.data.PORT,
  webOrigins: result.data.WEB_ORIGIN,
  databaseUrl: result.data.DATABASE_URL,
  betterAuthBaseUrl: result.data.BETTER_AUTH_BASE_URL,
  betterAuthJwksUrl: result.data.BETTER_AUTH_JWKS_URL,
  betterAuthSecret: result.data.BETTER_AUTH_SECRET,
  initialAdminBootstrapSecret: result.data.INITIAL_ADMIN_BOOTSTRAP_SECRET,
  initialAdminEmail: result.data.INITIAL_ADMIN_EMAIL?.toLowerCase(),
  rateLimitHmacKey: result.data.RATE_LIMIT_HMAC_KEY ?? 'development-only-rate-limit-key',
  trustProxy: result.data.NODE_ENV === 'production' ? 1 : false,
};
