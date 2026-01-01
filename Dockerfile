# syntax=docker/dockerfile:1

# Build both the Vite frontend and the TS Express backend.
FROM node:20-slim AS build
WORKDIR /app

# Frontend deps
COPY package.json package-lock.json ./
RUN npm ci

# Backend deps
COPY server/package.json server/package-lock.json ./server/
RUN npm --prefix server ci

# Copy sources
COPY index.html postcss.config.mjs vite.config.ts ./
COPY src ./src
COPY guidelines ./guidelines
COPY README.md ATTRIBUTIONS.md ./
COPY server/src ./server/src
COPY server/tsconfig.json ./server/tsconfig.json

# Build frontend + backend
RUN npm run build
RUN npm --prefix server run build

# Runtime image
FROM node:20-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

# Static site
COPY --from=build /app/dist ./dist

# Backend app
COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/server/package.json ./server/package.json
COPY --from=build /app/server/package-lock.json ./server/package-lock.json

# Install only production deps for backend
RUN npm --prefix server ci --omit=dev

EXPOSE 8080

CMD ["npm", "--prefix", "server", "start"]
