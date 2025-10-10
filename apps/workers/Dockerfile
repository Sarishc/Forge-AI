FROM node:18-alpine

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/workers/package.json ./apps/workers/

# Install dependencies
RUN pnpm install --no-frozen-lockfile

# Copy source code
COPY packages/shared ./packages/shared
COPY apps/workers ./apps/workers

# Build shared package
RUN pnpm --filter @forge/shared build

# Build workers
RUN pnpm --filter @forge/workers build

CMD ["pnpm", "--filter", "@forge/workers", "start"]
