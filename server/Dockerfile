# syntax=docker/dockerfile:1

# Backend-only image (Express + TS build)
FROM node:20-slim AS build
WORKDIR /app

COPY server/package.json server/package-lock.json ./server/
RUN npm --prefix server ci

COPY server/tsconfig.json ./server/tsconfig.json
COPY server/src ./server/src

RUN npm --prefix server run build

FROM node:20-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/server/package.json ./server/package.json
COPY --from=build /app/server/package-lock.json ./server/package-lock.json

RUN npm --prefix server ci --omit=dev

EXPOSE 8080

CMD ["npm", "--prefix", "server", "start"]
