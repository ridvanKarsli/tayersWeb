# ---- Bağımlılıklar ----
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---- Derleme ----
FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---- Çalışma (yalnızca standalone çıktı) ----
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S tayers && adduser -S -G tayers -u 10001 tayers
COPY --from=build --chown=tayers:tayers /app/.next/standalone ./
COPY --from=build --chown=tayers:tayers /app/.next/static ./.next/static
COPY --from=build --chown=tayers:tayers /app/public ./public
USER tayers
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/lisanslar || exit 1
CMD ["node", "server.js"]
