import '@fastify/jwt';
import '@fastify/cookie';
import '@fastify/websocket';
import { JWT } from '@forge/shared';
import { PrismaClient } from '@prisma/client';

declare module 'fastify' {
  interface FastifyRequest {
    user: JWT;
    tenantId: string;
  }

  interface FastifyInstance {
    prisma: PrismaClient;
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JWT;
    user: JWT;
  }
}

