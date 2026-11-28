FROM node:24-bookworm-slim AS dependencies

WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
RUN npm ci --workspace backend --include-workspace-root=false

FROM dependencies AS build

COPY backend ./backend
ARG DIRECT_URL=postgresql://build:build@localhost:5432/build?sslmode=disable
ENV DIRECT_URL=${DIRECT_URL}
RUN npm run build --workspace backend

FROM build AS migrate

CMD ["npm", "run", "db:migrate:deploy", "--workspace", "backend"]

FROM node:24-bookworm-slim AS production-dependencies

WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
RUN npm ci --omit=dev --workspace backend --include-workspace-root=false

FROM node:24-bookworm-slim AS runner

ENV NODE_ENV=production
ENV PORT=4000
WORKDIR /app

COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=production-dependencies /app/backend/package.json ./backend/package.json
COPY package.json package-lock.json ./
COPY --from=build /app/backend/dist ./backend/dist
COPY --from=build /app/backend/src/generated/prisma ./backend/src/generated/prisma

USER node
EXPOSE 4000

CMD ["npm", "run", "start", "--workspace", "backend"]
