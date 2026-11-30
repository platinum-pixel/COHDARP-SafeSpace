FROM node:24-bookworm-slim AS dependencies

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS build

COPY . .
ARG DIRECT_URL=postgresql://build:build@localhost:5432/build?sslmode=disable
ENV DIRECT_URL=${DIRECT_URL}
RUN npm run build

FROM build AS migrate

CMD ["npm", "run", "db:migrate:deploy", "--workspace", "backend"]

FROM node:24-bookworm-slim AS production-dependencies

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:24-bookworm-slim AS runner

ENV NODE_ENV=production
ENV PORT=4000
WORKDIR /app

COPY --from=production-dependencies /app/node_modules ./node_modules
COPY package.json ./
COPY --from=build /app/dist ./dist
COPY --from=build /app/src/generated/prisma ./src/generated/prisma

USER node
EXPOSE 4000

CMD ["node", "dist/server.js"]
