FROM node:18-alpine

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/orchestrator/package.json ./apps/orchestrator/

# Install dependencies
RUN pnpm install --no-frozen-lockfile

# Copy source code
COPY packages/shared ./packages/shared
COPY apps/orchestrator ./apps/orchestrator

# Build shared package
RUN pnpm --filter @forge/shared build

# Build orchestrator
RUN pnpm --filter @forge/orchestrator build

CMD ["pnpm", "--filter", "@forge/orchestrator", "start"]
