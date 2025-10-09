import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import websocket from '@fastify/websocket';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import rateLimit from '@fastify/rate-limit';
import { PrismaClient } from '@prisma/client';
import { JWTPayloadSchema } from '@forge/shared';

import { authRoutes } from './routes/auth';
import { meRoutes } from './routes/me';
import { tenantRoutes } from './routes/tenants';
import { projectRoutes } from './routes/projects';
import { credentialRoutes } from './routes/credentials';
import { jobRoutes } from './routes/jobs';
import { runRoutes } from './routes/runs';
import { approvalRoutes } from './routes/approvals';
import { auditRoutes } from './routes/audit';
import { healthRoutes } from './routes/health';
import { websocketPlugin } from './plugins/websocket';
import { logger } from './utils/logger';
import { errorHandler } from './utils/error-handler';

const prisma = new PrismaClient();

const fastify = Fastify({
  logger: logger,
  disableRequestLogging: false,
  requestIdHeader: 'x-request-id',
  requestIdLogLabel: 'reqId',
});

// Register plugins
fastify.register(cors, {
  origin: true,
  credentials: true,
});

fastify.register(helmet, {
  contentSecurityPolicy: false,
});

fastify.register(jwt, {
  secret: process.env.JWT_ACCESS_SECRET || 'your-access-secret-key-here',
  sign: {
    expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m',
  },
});

fastify.register(rateLimit, {
  max: 100,
  timeWindow: '1 minute',
});

fastify.register(swagger, {
  openapi: {
    openapi: '3.1.0',
    info: {
      title: 'FORGE AI Data Engineer API',
      description: 'Production-ready AI Data Engineer platform API',
      version: '1.0.0',
    },
    servers: [
      {
        url: process.env.API_BASE_URL || 'http://localhost:8000/api/v1',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
});

fastify.register(swaggerUi, {
  routePrefix: '/docs',
  uiConfig: {
    docExpansion: 'full',
    deepLinking: false,
  },
  uiHooks: {
    onRequest: function (request, reply, next) {
      next();
    },
    preHandler: function (request, reply, next) {
      next();
    },
  },
  staticCSP: true,
  transformStaticCSP: (header) => header,
  transformSpecification: (swaggerObject, request, reply) => {
    return swaggerObject;
  },
  transformSpecificationClone: true,
});

fastify.register(websocket);

// Register WebSocket plugin
fastify.register(websocketPlugin);

// Authentication decorator
fastify.decorate('authenticate', async function (request: any, reply: any) {
  try {
    await request.jwtVerify();
    
    // Verify user still exists and is active
    const payload = JWTPayloadSchema.parse(request.user);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { tenant: true },
    });

    if (!user) {
      reply.code(401).send({ error: 'User not found' });
      return;
    }

    request.user = payload;
    request.userData = user;
  } catch (err) {
    reply.code(401).send({ error: 'Unauthorized' });
  }
});

// Authorization decorator
fastify.decorate('authorize', function (permission: string) {
  return async function (request: any, reply: any) {
    const userRole = request.user.role;
    const permissions = require('@forge/shared').ROLE_PERMISSIONS[userRole];
    
    if (!permissions.includes(permission)) {
      reply.code(403).send({ error: 'Forbidden' });
      return;
    }
  };
});

// Error handler
fastify.setErrorHandler(errorHandler);

// Register routes
fastify.register(authRoutes, { prefix: '/api/v1/auth' });
fastify.register(meRoutes, { prefix: '/api/v1/me' });
fastify.register(tenantRoutes, { prefix: '/api/v1/tenants' });
fastify.register(projectRoutes, { prefix: '/api/v1/projects' });
fastify.register(credentialRoutes, { prefix: '/api/v1/credentials' });
fastify.register(jobRoutes, { prefix: '/api/v1/jobs' });
fastify.register(runRoutes, { prefix: '/api/v1/runs' });
fastify.register(approvalRoutes, { prefix: '/api/v1/approvals' });
fastify.register(auditRoutes, { prefix: '/api/v1/audit' });
fastify.register(healthRoutes, { prefix: '/health' });

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}, shutting down gracefully`);
  await fastify.close();
  await prisma.$disconnect();
  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server
const start = async () => {
  try {
    const port = parseInt(process.env.API_PORT || '8000');
    const host = process.env.API_HOST || '0.0.0.0';
    
    await fastify.listen({ port, host });
    logger.info(`Server listening on http://${host}:${port}`);
    logger.info(`API Documentation available at http://${host}:${port}/docs`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();

export { fastify, prisma };
