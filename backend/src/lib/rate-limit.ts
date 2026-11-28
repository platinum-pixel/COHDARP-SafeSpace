import { createHmac } from 'node:crypto';
import type { RequestHandler } from 'express';
import { getPrismaClient } from './prisma.js';
import { config } from '../config.js';

const WINDOW_MS = 15 * 60 * 1000;
let lastCleanupAt = 0;

export function databaseRateLimit(scope: string, limit: number): RequestHandler {
  return async (request, response, next) => {
    try {
      const prisma = getPrismaClient();
      const now = new Date();
      const expiresAt = new Date(now.getTime() + WINDOW_MS);
      const clientKey = createHmac('sha256', config.rateLimitHmacKey)
        .update(`${scope}:${request.ip || request.socket.remoteAddress || 'unknown'}`)
        .digest('hex');

      const [bucket] = await prisma.$queryRaw<Array<{ count: number }>>`
        INSERT INTO "RateLimitBucket" ("key", "count", "expiresAt")
        VALUES (${clientKey}, 1, ${expiresAt})
        ON CONFLICT ("key") DO UPDATE
        SET
          "count" = CASE
            WHEN "RateLimitBucket"."expiresAt" <= ${now} THEN 1
            ELSE "RateLimitBucket"."count" + 1
          END,
          "expiresAt" = CASE
            WHEN "RateLimitBucket"."expiresAt" <= ${now} THEN ${expiresAt}
            ELSE "RateLimitBucket"."expiresAt"
          END
        RETURNING "count"
      `;

      if (Date.now() - lastCleanupAt >= WINDOW_MS) {
        lastCleanupAt = Date.now();
        await prisma.$executeRaw`DELETE FROM "RateLimitBucket" WHERE "expiresAt" <= ${now}`;
      }

      if (bucket.count > limit) {
        response
          .status(429)
          .set('Retry-After', String(Math.ceil(WINDOW_MS / 1000)))
          .json({ error: 'Too many requests. Please try again later.' });
        return;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
