# 1. Builder stage
FROM node:20-slim AS builder

RUN apt-get update -y && apt-get install -y openssl

WORKDIR /app
COPY api/package*.json ./api/
WORKDIR /app/api
RUN npm ci

# Setup Prisma and build
COPY api/prisma ./prisma
RUN npx prisma generate

COPY api/src ./src
COPY api/tsconfig.json ./
COPY shared /app/shared

RUN npm run build

# 2. Runner stage
FROM node:20-slim

RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app/api
COPY api/package*.json ./
RUN npm ci --only=production

# Copy generated prisma client and built code
COPY --from=builder /app/api/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/api/prisma ./prisma
COPY --from=builder /app/api/dist ./dist

EXPOSE 3000

# Run migrations and start server
CMD ["sh", "-c", "npm run migrate && npm start"]
