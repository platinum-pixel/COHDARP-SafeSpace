import 'dotenv/config';
import { defineConfig } from 'prisma/config';

const migrationDatabaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

if (!migrationDatabaseUrl) {
  throw new Error('Prisma migrations require DIRECT_URL or DATABASE_URL.');
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: migrationDatabaseUrl,
  },
});
