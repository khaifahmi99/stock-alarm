# syntax=docker/dockerfile:1

# Build the dashboard once, then copy the static output into the runtime image.
FROM node:22-alpine AS web-build

WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build


FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    DATA_DIR=/app/data

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates openssl tzdata \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# The Prisma Python client shells out to a global Node/npm install when generating.
RUN apt-get update \
    && apt-get install -y --no-install-recommends nodejs \
    && corepack prepare npm@10.9.2 --activate \
    && ln -sf /usr/share/nodejs/corepack/dist/npm.js /usr/local/bin/npm \
    && ln -sf /usr/share/nodejs/corepack/dist/npx.js /usr/local/bin/npx \
    && rm -rf /var/lib/apt/lists/*

COPY . .
COPY --from=web-build /app/web/dist ./web/dist

# The Prisma client is only used when DATABASE_URL is set, but it has to be generated
# at build time. The URL is a build-time placeholder and is not persisted.
RUN DATABASE_URL="mongodb://localhost:27017/stock-alarm" prisma generate

RUN mkdir -p /app/data

EXPOSE 8000

CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8000"]
