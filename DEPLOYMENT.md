# Self-hosted deployment

The frontend and Express API can be deployed as separate Docker containers on one Linux server or as separate Node services on Render. PostgreSQL and evidence files remain in the provisioned Neon production project; do not run a local database container or put database/storage credentials in the frontend.

The Render Blueprint in `render.yaml` configures one Node service per app, each building from its own directory. The Docker and self-hosted steps below are for hosting the application yourself and do not deploy anything automatically.

## Requirements

- Docker Engine with Docker Compose v2 on a Linux server.
- A reverse proxy on the server that terminates HTTPS and forwards the frontend and API hostnames to ports 3000 and 4000, respectively.
- Production Neon pooled and direct database connection strings, plus the private `evidence` bucket credentials.
- A domain for the frontend and an API hostname. The examples below use `reports.example.org` and `api.example.org`.

The containers bind to localhost by default. Keep the API behind exactly one trusted reverse proxy, as configured by the production API. Configure the proxy's request-body limit to at least 12 MB for evidence uploads (the API accepts files up to 10 MB).

## Render deployment

Create or update the Render services from the repository Blueprint in `render.yaml` so both services use the Node runtime. Set `NEXT_PUBLIC_API_BASE_URL` on the frontend to the public API URL ending in `/api`. Set `WEB_ORIGIN` on the API to the frontend's exact public HTTPS origin. Configure `DATABASE_URL`, `DIRECT_URL`, `RATE_LIMIT_HMAC_KEY`, and the four `AWS_*` object-storage variables on the API service; never add backend credentials to the frontend.

If an existing Render service continues to run `docker build` after syncing the Blueprint, its runtime is still configured as Docker in Render. Change that service to Node if Render permits it, or create a new service from the Blueprint with Node selected. A repository change cannot override a service's saved Docker runtime setting.

## Self-hosted Docker deployment

On the server, clone this repository and create local environment files from the examples:

```powershell
Copy-Item deploy/compose.env.example .env.deploy
Copy-Item backend/production.env.example backend/.env.production
Copy-Item backend/migrate.env.example backend/.env.migrate
```

Use `cp` instead of `Copy-Item` in a POSIX shell. Edit the new files:

- `.env.deploy`: set `WEB_ORIGIN` to the exact public HTTPS frontend origin and `NEXT_PUBLIC_API_BASE_URL` to the public HTTPS API URL ending in `/api`. The frontend API URL is embedded at image build time; rebuild the frontend image if it changes.
- `backend/.env.production`: set `DATABASE_URL` to the pooled Neon URL for API traffic. Set the production branch's `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, and `AWS_REGION` values for the private `evidence` bucket. The example intentionally leaves `RATE_LIMIT_HMAC_KEY` unset so the API refuses to start until you generate and add a real key.
- `backend/.env.migrate`: set `DIRECT_URL` to the direct, unpooled Neon URL. The migration container alone receives this credential; the running API only receives the pooled URL.
- Generate a unique `RATE_LIMIT_HMAC_KEY` of at least 32 characters. For example, run `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"` and place the result only in `backend/.env.production`.

All three environment files are ignored by Git. Keep them readable only by the deployment operator. Do not copy backend secrets into `.env.deploy`, `NEXT_PUBLIC_*` variables, the Docker image, or the frontend.

## Build and start

Test migrations and the report flow in a separate staging Neon branch first. The production database migration has not yet been verified as applied; the initial local attempt failed with Neon `P1001`.

On the server, start the services:

```sh
docker compose --env-file .env.deploy up --build -d
docker compose --env-file .env.deploy ps
docker compose --env-file .env.deploy logs --tail=100 migrate api
```

Compose runs the migration container first. It uses `DIRECT_URL` and must complete successfully before the API starts. The API uses `DATABASE_URL`, and its health check waits for both PostgreSQL and the private evidence bucket. The one-shot migration container receives only `DIRECT_URL`, not the API's storage or rate-limit secrets. If the migration fails, the API will not start; inspect the migration logs and correct the connection/configuration before retrying.

After configuring DNS and HTTPS in the reverse proxy, verify:

```sh
curl -fsS https://api.example.org/api/health
curl -fsS https://api.example.org/api/ready
```

`/api/health` is liveness; `/api/ready` confirms database and evidence-storage connectivity. Check the frontend in a browser and test submission, tracking, follow-up, and evidence upload using staging data before directing public users to production.

For subsequent releases, pull the new code and run the same `docker compose ... up --build -d` command. The migration service applies committed Prisma migrations before the API restarts. Back up the database and review migrations before each production release.

## Launch safeguards

The application can be deployed, but do not accept real public reports until the organization has:

1. Implemented staff authentication, authorization, and a protected case-review workflow. The sample admin dashboard is disabled in production and is not a review system.
2. Replaced placeholder contact details and approved the privacy policy, terms, consent language, retention/deletion policy, and staff access process.
3. Assigned operational ownership and configured monitoring, incident response, credential rotation, and tested backup/restore procedures.
4. Completed end-to-end testing against staging, including private evidence upload and verification that its database metadata and stored object agree.

The Render Blueprint remains available in `render.yaml` if you later choose that hosting option; its service requires a separate configuration. The self-hosted Compose deployment does not require Vercel or Render.
