FROM node:18-alpine

# Install OpenSSL and other dependencies needed by Prisma
RUN apk add --no-cache openssl libc6-compat

WORKDIR /app

# Install pnpm and tsx globally
RUN npm install -g pnpm tsx

# Copy workspace root files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
COPY db/package.json ./db/

# Install all dependencies
RUN pnpm install --no-frozen-lockfile

# Copy source code
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api
COPY db ./db

# Build shared package
RUN pnpm --filter @forge/shared build

# Generate Prisma client
RUN cd db && pnpm exec prisma generate

# Copy entrypoint script
COPY apps/api/docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

# Set working directory to app root
WORKDIR /app

EXPOSE 8000

ENTRYPOINT ["/docker-entrypoint.sh"]
