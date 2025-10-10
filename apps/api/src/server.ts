import Fastify from 'fastify';
// Prisma client will be generated at runtime
// import { PrismaClient } from '@prisma/client';
import { FORGE_CONSTANTS } from '@forge/shared';
import { setupAuth } from './plugins/auth';
import { setupCors } from './plugins/cors';
import { setupHelmet } from './plugins/helmet';
import { setupRateLimit } from './plugins/rate-limit';
import { setupSwagger } from './plugins/swagger';
import { setupWebSocket } from './plugins/websocket';
import { setupMetrics } from './plugins/metrics';
import { setupTracing } from './plugins/tracing';
import { setupErrorHandler } from './utils/error-handler';
import { setupLogger } from './utils/logger';

// Import routes
import authRoutes from './routes/auth';
import meRoutes from './routes/me';
import tenantsRoutes from './routes/tenants';
import projectsRoutes from './routes/projects';
import credentialsRoutes from './routes/credentials';
import jobsRoutes from './routes/jobs';
import runsRoutes from './routes/runs';
import approvalsRoutes from './routes/approvals';
import policiesRoutes from './routes/policies';
import notificationsRoutes from './routes/notifications';
import pluginsRoutes from './routes/plugins';
import lineageRoutes from './routes/lineage';
import memoryRoutes from './routes/memory';
import auditRoutes from './routes/audit';
import healthRoutes from './routes/health';

// Prisma client will be generated at runtime  
// const prisma = new PrismaClient();

async function buildApp() {
  const fastify = Fastify({
    logger: setupLogger(),
    trustProxy: true,
    disableRequestLogging: process.env.NODE_ENV === 'test'
  });

  // Setup tracing first
  await setupTracing(fastify, {});

  // Register core plugins
  await fastify.register(setupHelmet);
  await fastify.register(setupCors);
  await fastify.register(setupRateLimit);
  await fastify.register(setupMetrics);

  // Register auth
  await fastify.register(setupAuth);

  // Register Swagger
  await fastify.register(setupSwagger);

  // Register WebSocket
  await fastify.register(setupWebSocket);

  // Register error handler
  fastify.setErrorHandler(setupErrorHandler);

  // Register routes
  await fastify.register(authRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/auth` });
  await fastify.register(meRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/me` });
  await fastify.register(tenantsRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/tenants` });
  await fastify.register(projectsRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/projects` });
  await fastify.register(credentialsRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/credentials` });
  await fastify.register(jobsRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/jobs` });
  await fastify.register(runsRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/runs` });
  await fastify.register(approvalsRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/approvals` });
  await fastify.register(policiesRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/policies` });
  await fastify.register(notificationsRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/notifications` });
  await fastify.register(pluginsRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/plugins` });
  await fastify.register(lineageRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/lineage` });
  await fastify.register(memoryRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/memory` });
  await fastify.register(auditRoutes, { prefix: `${FORGE_CONSTANTS.API_PREFIX}/audit` });
  await fastify.register(healthRoutes, { prefix: '/health' });

  // Health check
  fastify.get('/health', async () => {
    try {
      // await prisma.$queryRaw`SELECT 1`;
      return { status: 'healthy', timestamp: new Date().toISOString() };
    } catch (error) {
      fastify.log.error(error);
      return { status: 'unhealthy', timestamp: new Date().toISOString() };
    }
  });

  // Graceful shutdown
  const gracefulShutdown = async () => {
    fastify.log.info('Starting graceful shutdown...');
    await fastify.close();
    // await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);

  return fastify;
}

async function start() {
  try {
    const app = await buildApp();
    const port = parseInt(process.env.PORT || '8000', 10);
    const host = process.env.HOST || '0.0.0.0';

    await app.listen({ port, host });
    app.log.info(`🚀 FORGE API Gateway running on http://${host}:${port}`);
    app.log.info(`📚 API Documentation available at http://${host}:${port}/docs`);
    app.log.info(`🔌 WebSocket endpoint available at ws://${host}:${port}${FORGE_CONSTANTS.WS_PREFIX}`);
  } catch (err) {
    console.error('Error starting server:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  start();
}

export { buildApp };
