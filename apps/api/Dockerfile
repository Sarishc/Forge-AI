FROM node:18-alpine

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/

# Install dependencies
RUN pnpm install --no-frozen-lockfile

# Copy source code
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

# Build shared package
RUN pnpm --filter @forge/shared build

# Build API
RUN pnpm --filter @forge/api build

# Generate Prisma client
RUN pnpm --filter @forge/api db:generate

EXPOSE 8000

CMD ["pnpm", "--filter", "@forge/api", "start"]
