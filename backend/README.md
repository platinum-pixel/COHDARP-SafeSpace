# COHDARP SafeSpace API

The API is a separate Express service. The frontend defaults to prototype mode; set its local environment variables to connect it to this API.

For production container deployment, see the repository's [self-hosted deployment guide](../DEPLOYMENT.md). It documents the production environment file, pooled versus direct Neon URLs, migration-before-start behavior, reverse-proxy requirements, and Docker Compose commands.

## Local development

1. Run `npm install` in `backend/` for backend-only setup.
2. Copy `backend/.env.example` to `backend/.env`. Use the pooled and direct connection strings from the isolated development Neon branch. Set `BETTER_AUTH_BASE_URL=http://localhost:3000`, `BETTER_AUTH_JWKS_URL=http://localhost:4000/api/auth/jwks`, and a private random `BETTER_AUTH_SECRET` of at least 32 characters. Set `INITIAL_ADMIN_EMAIL` and a private random `INITIAL_ADMIN_BOOTSTRAP_SECRET` (at least 32 characters) for first-admin setup. Email verification and email OTP are disabled. Do not use production URLs for local development.
3. Run `npm run db:generate --workspace backend`. Use `npm run db:migrate:dev --workspace backend -- --name <migration>` for schema changes during local development. Apply committed migrations to a database with `npm run db:migrate:deploy --workspace backend`.
4. Copy `frontend/.env.example` to `frontend/.env.local`. Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api` and `NEXT_PUBLIC_USE_MOCK_BACKEND=false`. Auth requests are proxied through Next.js to the API. Never put database credentials or auth signing secrets in frontend environment files. Restart Next.js after changing them.
5. Run both services with `npm run dev:all`.

The frontend is served on port 3000, the API on port 4000, and the API health check is `GET /api/health`. Keep real connection strings out of source control and frontend variables.

The API supports public report intake, report tracking by reference and verification code, and reporter follow-up notes:

- `POST /api/reports` creates a report and returns its reference and one-time verification code.
- `POST /api/reports/track` returns status and reporter-visible notes after verifying both credentials.
- `POST /api/reports/track/follow-up` adds a reporter-visible note and an activity record.
- Verified staff can manage assigned cases, notes, notifications, and—when Admin—officer provisioning and case assignment. Staff roles and assignment scope are enforced by the API.
- `GET /api/staff/cases/:reference/evidence/:evidenceId` streams private evidence only after staff identity and case assignment are verified.

All routes accept JSON. Intake fields are `category`, `platform`, `incidentDate` (`YYYY-MM-DD`), `description`, `isOngoing` (`yes`, `no`, or `unsure`), and `preferredContactMethod` (`none`, `email`, or `secure-reference`). `incidentTime`, `reporterNameOrAlias`, `contactEmail`, `involvedHandle`, and `immediateSafetyNeeds` are optional; an email is required only when email contact is selected. Tracking and follow-up requests require `reference` and `verificationCode`; follow-ups also require a non-empty `message`.

Verification codes are stored as Argon2id hashes. Public intake is limited to five submissions per IP per 15 minutes; tracking, follow-ups, and evidence uploads share a limit of ten attempts per IP per 15 minutes. The rate limits are stored in PostgreSQL using HMAC-hashed client identifiers; production must set a random `RATE_LIMIT_HMAC_KEY` of at least 32 characters.

Request JSON is validated with Zod. Evidence uploads are separately authenticated with the report reference and verification code. The API accepts PNG, JPEG, and PDF files up to 10 MB, verifies the file signature, computes SHA-256, stores bytes in the private Neon `evidence` bucket, and records only metadata in PostgreSQL. Files are uploaded to the API rather than directly from the browser, so the object-storage credential remains server-side.

Production requires `NODE_ENV=production`, `WEB_ORIGIN` (comma-separated HTTPS origins), `DATABASE_URL`, `RATE_LIMIT_HMAC_KEY`, the four `AWS_*` object-storage variables, `BETTER_AUTH_BASE_URL` (one of the frontend origins), `BETTER_AUTH_JWKS_URL` (the API's `/api/auth/jwks` URL), and `BETTER_AUTH_SECRET`. Email is not used for authentication. Set `INITIAL_ADMIN_EMAIL` and a random `INITIAL_ADMIN_BOOTSTRAP_SECRET` of at least 32 characters before initial setup. The initial administrator enters that secret once to bootstrap the account. Administrators provision case officers in Admin Settings and securely give each officer the generated, seven-day, single-use invitation token; email matching alone never grants staff access. Password-only authentication is used after onboarding. `DIRECT_URL` is needed for Prisma migrations. `GET /api/health` is liveness; `GET /api/ready` checks PostgreSQL readiness. The app trusts one proxy hop in production; keep the Render ingress configuration consistent with that setting.

Before listening, the API ensures the Better Auth tables exist in `DATABASE_URL`. The API database role must be allowed to create tables, indexes, and foreign-key constraints; this applies to Docker deployments that start `dist/server.js` directly as well.

Staff identity is managed by self-hosted Better Auth using the same PostgreSQL database. Signup and sign-in use email/password without email verification or email OTP. Better Auth-signed JWTs identify the user; API roles are granted only after the initial-admin secret or a single-use officer invitation is validated. Existing users with unverified email addresses can sign in, but previously provisioned officers without a linked account need an administrator to issue an invitation from Admin Settings. Managed Neon Auth remains provisioned on the development branch but is no longer used for staff login; existing Managed Auth accounts do not transfer and users must recreate their self-managed account.

The Prisma schema captures report, evidence metadata, notes, case activity, and persistent rate-limit buckets. The initial migration at `prisma/migrations/20261126213900_init` was applied to the development Neon database. Apply committed migrations to other environments with `npm run db:migrate:deploy --workspace backend`.

Run API checks with `npm run test --workspace backend` and build/type-check with `npm run build --workspace backend`.
