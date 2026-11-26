# COHDARP SafeSpace API

The API is a separate Express service. The frontend defaults to prototype mode; set its local environment variables to connect it to this API.

## Local development

1. Run `npm install` from the repository root.
2. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` to the team's pooled Neon development connection string and `DIRECT_URL` to its direct connection string. Prisma generation and migrations require `DIRECT_URL`; Express and its health check start without either value.
3. Run `npm run db:generate --workspace backend`. Use `npm run db:migrate:dev --workspace backend -- --name <migration>` for schema changes during local development. Apply committed migrations to a database with `npm run db:migrate:deploy --workspace backend`.
4. To use the live API from the frontend, set `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api` and `NEXT_PUBLIC_USE_MOCK_BACKEND=false` in the repository-root `.env.local`. These are frontend configuration values; never put database credentials in this file. Restart Next.js after changing them.
5. Run both services with `npm run dev:all`.

The frontend is served on port 3000, the API on port 4000, and the API health check is `GET /api/health`. Keep real connection strings out of source control and frontend variables.

The API currently supports public report intake, report tracking by reference and verification code, and reporter follow-up notes:

- `POST /api/reports` creates a report and returns its reference and one-time verification code.
- `POST /api/reports/track` returns status and reporter-visible notes after verifying both credentials.
- `POST /api/reports/track/follow-up` adds a reporter-visible note and an activity record.

All routes accept JSON. Intake fields are `category`, `platform`, `incidentDate` (`YYYY-MM-DD`), `description`, `isOngoing` (`yes`, `no`, or `unsure`), and `preferredContactMethod` (`none`, `email`, or `secure-reference`). `incidentTime`, `reporterNameOrAlias`, `contactEmail`, `involvedHandle`, and `immediateSafetyNeeds` are optional; an email is required only when email contact is selected. Tracking and follow-up requests require `reference` and `verificationCode`; follow-ups also require a non-empty `message`.

Verification codes are stored as Argon2id hashes. Public intake is limited to five submissions per IP per 15 minutes; tracking and follow-ups share a limit of ten attempts per IP per 15 minutes. The default limiter store is in-memory, so use a shared store before running multiple API instances.

Request JSON is validated with Zod. Evidence bytes are not accepted by report intake or stored in PostgreSQL; `storageKey` is intended to reference private object storage, which still needs a separate authenticated upload flow. In live API mode, evidence uploads are unavailable in the frontend so selected files are never silently dropped.

The initial Prisma schema captures report, evidence metadata, notes, and case activity. The initial migration at `prisma/migrations/20261126213900_init` has been applied to the development Neon database. Apply committed migrations to other environments with `npm run db:migrate:deploy --workspace backend`.

Run API checks with `npm run test --workspace backend` and build/type-check with `npm run build --workspace backend`.
