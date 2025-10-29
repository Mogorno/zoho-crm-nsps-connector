FROM node:20-alpine AS builder

WORKDIR /app

# Install deps (prefer package-lock if present)
COPY package.json package-lock.json* ./
RUN npm ci --silent || npm install --silent

# Copy source and build
COPY . .
RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

# Copy only runtime artifacts
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/resources ./resources

RUN mkdir -p /app/logs

EXPOSE 3000

CMD ["node", "dist/server.js"]
