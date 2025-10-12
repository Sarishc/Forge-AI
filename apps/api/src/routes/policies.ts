import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { PolicySchema } from '@forge/shared';

export default async function policiesRoutes(fastify: FastifyInstance) {
  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.scopeToTenant()]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    return { success: true, data: [] };
  });

  fastify.put('/', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner', 'Admin'])],
    // schema validation temporarily disabled
  }, async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
    return { success: true, data: {} };
  });
}
