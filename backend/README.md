# COHDARP SafeSpace API

The API is a separate Express service. The frontend defaults to prototype mode; set its local environment variables to connect it to this API.

For production container deployment, see the repository's [self-hosted deployment guide](../DEPLOYMENT.md). It documents the production environment file, pooled versus direct Neon URLs, migration-before-start behavior, reverse-proxy requirements, and Docker Compose commands.

## Local development

1. Run `npm install` in `backend/` for backend-only setup.
2. Copy `backend/.env.example` to `backend/.env`. Use the pooled and direct connection strings from the isolated development Neon branch. Set `BETTER_AUTH_BASE_URL=http://localhost:3000`, `BETTER_AUTH_JWKS_URL=http://localhost:4000/api/auth/jwks`, and a private random `BETTER_AUTH_SECRET` of at least 32 characters. Configure SMTP privately so signup verification and sign-in codes can be delivered. Set `INITIAL_ADMIN_EMAIL` locally to the verified account authorized to complete first-admin bootstrap. Do not use production URLs for local development.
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

Production requires `NODE_ENV=production`, `WEB_ORIGIN` (comma-separated HTTPS origins), `DATABASE_URL`, `RATE_LIMIT_HMAC_KEY`, the four `AWS_*` object-storage variables, `BETTER_AUTH_BASE_URL` (one of the frontend origins), `BETTER_AUTH_JWKS_URL` (the API's `/api/auth/jwks` URL), `BETTER_AUTH_SECRET`, and working email delivery settings. Resend is recommended: set `RESEND_API_KEY` and a verified `SMTP_FROM`; OTP messages use Resend's HTTPS API, which works on Render Free without SMTP egress. For other providers, leave `RESEND_API_KEY` unset and configure SMTP (port 587 with STARTTLS or port 465 with implicit TLS). The previous Resend configuration (`SMTP_HOST=smtp.resend.com` and the API key in `SMTP_PASSWORD`) remains supported. Configure `INITIAL_ADMIN_EMAIL` privately when preparing first-admin bootstrap. `DIRECT_URL` is needed for Prisma migrations. `GET /api/health` is liveness; `GET /api/ready` checks PostgreSQL readiness. The app trusts one proxy hop in production; keep the Render ingress configuration consistent with that setting.

Before listening, the API ensures the Better Auth tables exist in `DATABASE_URL`. The API database role must be allowed to create tables, indexes, and foreign-key constraints; this applies to Docker deployments that start `dist/server.js` directly as well.

Staff identity is managed by self-hosted Better Auth using the same PostgreSQL database. Signup verifies email by OTP; password sign-in is followed by a separate email OTP challenge. The Better Auth two-factor plugin withholds the authenticated session until OTP verification, and the API accepts only Better Auth-signed JWTs. Passwordless email-OTP sign-in is disabled. Managed Neon Auth remains provisioned on the development branch but is no longer used for staff login; existing Managed Auth accounts do not transfer and users must recreate their self-managed account.

The Prisma schema captures report, evidence metadata, notes, case activity, and persistent rate-limit buckets. The initial migration at `prisma/migrations/20261126213900_init` was applied to the development Neon database. Apply committed migrations to other environments with `npm run db:migrate:deploy --workspace backend`.

Run API checks with `npm run test --workspace backend` and build/type-check with `npm run build --workspace backend`.
