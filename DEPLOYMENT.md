# Production deployment preparation

The repository is configured for a Vercel frontend and a separate Render API. This does not deploy either service. Do not direct real reports to the service until an authorized staff workflow, operational ownership, and final privacy/legal review are in place.

## Provisioned Neon production resources

- Production project: `COHDARP SafeSpace Production` (`fragrant-mud-81480625`), AWS `us-east-2`.
- Private object-storage bucket: `evidence`.
- The existing development Neon project is not used as production.
- Production branch credentials were pulled into the ignored root `.env.local`. Never commit this file or copy its secrets into client-side variables.
- The production database migration has not yet been verified as applied. The local attempt failed with Neon `P1001`; Render's pre-deploy step is configured to run it, but a successful hosted deployment is still required to confirm it.

## Render API

Create a Render Blueprint from this repository and use the `render.yaml` service. It defines a paid Starter instance, runs migrations as a pre-deploy step, and checks `/api/ready`.

Configure these values in Render's secret/environment settings:

- `WEB_ORIGIN`: exact HTTPS Vercel production origin, without a trailing slash.
- `DATABASE_URL`: pooled Neon connection string from the production branch.
- `DIRECT_URL`: direct, unpooled Neon connection string from the production branch.
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_ENDPOINT_URL_S3`: production branch Object Storage credentials and endpoint.

Render generates `RATE_LIMIT_HMAC_KEY`. Keep all credentials server-side. Do not paste credentials into GitHub, source files, or this document.

## Vercel frontend

Import the repository into Vercel with the repository root as the project root and Next.js auto-detection enabled. Set the production environment variable:

- `NEXT_PUBLIC_API_BASE_URL=https://<your-render-service-host>/api`

Production builds force live API mode; mock report data and the demo admin dashboard are disabled in production. Set `NEXT_PUBLIC_USE_MOCK_BACKEND=false` in local/preview environments when testing the live API.

## Before accepting real reports

1. Make sure the Render API is healthy at `/api/health` and ready at `/api/ready`. Readiness checks both Postgres and the private evidence bucket.
2. Verify migrations have applied to the production database, and test submission, tracking, follow-up, and private evidence upload in a separate staging environment first.
3. Keep the current admin dashboard disabled: it is a sample-data demo and does not have staff authentication or authorization. Until a protected review workflow exists, submitted reports have no operational case-review path.
4. Replace placeholder contact information and review the privacy policy, terms, consent language, data retention/deletion policy, incident response, and staff access process with the organization.
5. Configure and test Neon backups/restore, Render/Vercel access controls, monitoring, and credential rotation before public launch.

The API rate limiter persists hashed client identifiers in Postgres and requires a separate high-entropy `RATE_LIMIT_HMAC_KEY` in production. The API trusts one proxy hop for Render's forwarded client IP. Do not increase Render instances until deployment proxy behavior and request limits are verified.
