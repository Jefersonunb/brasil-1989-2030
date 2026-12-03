# syntax=docker/dockerfile:1
# SIEC · Sistema de Inteligência Estratégica da Conjuntura
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

FROM node:22-alpine
ARG GIT_SHA=local
ARG BUILD_DATE=
LABEL org.opencontainers.image.title="brasil-1989-2030" \
      org.opencontainers.image.description="SIEC · Sistema de Inteligência Estratégica da Conjuntura" \
      org.opencontainers.image.source="https://github.com/Jefersonunb/brasil-1989-2030" \
      org.opencontainers.image.url="https://jefersonunb.github.io/brasil-1989-2030/" \
      org.opencontainers.image.revision="${GIT_SHA}" \
      org.opencontainers.image.created="${BUILD_DATE}"
ENV NODE_ENV=production PORT=8080 HOST=0.0.0.0 GIT_SHA=${GIT_SHA} BUILD_DATE=${BUILD_DATE} APP_MODE=conteiner MONITOR_DIR=/app/dados-monitor
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY server ./server
COPY web ./web
# version.json é o mesmo arquivo que o GitHub Pages publica: os dois espelhos mostram o commit.
RUN printf '{"commit":"%s","builtAt":"%s","origem":"docker"}\n' "$GIT_SHA" "$BUILD_DATE" > web/version.json \
 && sed -i "s/__BUILD__/${GIT_SHA}/" web/sw.js \
 && mkdir -p /app/dados-monitor \
 && chown -R node:node /app
USER node
# dados coletados pelos monitores (monte um volume aqui para preservá-los entre atualizações)
VOLUME /app/dados-monitor
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/api/health > /dev/null || exit 1
CMD ["node", "server/index.js"]
