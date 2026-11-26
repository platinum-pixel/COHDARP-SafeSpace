import { PrismaNeon } from '@prisma/adapter-neon';
import { neonConfig } from '@neondatabase/serverless';
import WebSocket from 'ws';
import { PrismaClient } from '../generated/prisma/client.js';

neonConfig.webSocketConstructor = WebSocket;

const globalForPrisma = globalThis as typeof globalThis & {
  cohdarpPrisma?: PrismaClient;
};

export function getPrismaClient(): PrismaClient {
  if (globalForPrisma.cohdarpPrisma) {
    return globalForPrisma.cohdarpPrisma;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL must be set before using the database.');
  }

  const client = new PrismaClient({
    adapter: new PrismaNeon({ connectionString }),
  });

  if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.cohdarpPrisma = client;
  }

  return client;
}
