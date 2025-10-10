import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

export default async function notificationsRoutes(fastify: FastifyInstance) {
  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.scopeToTenant()]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    return { success: true, data: [] };
  });

  fastify.put('/', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner', 'Admin'])]
  }, async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
    return { success: true, data: {} };
  });
}
