import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

export default async function auditRoutes(fastify: FastifyInstance) {
  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner', 'Admin']), fastify.scopeToTenant()]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    return { success: true, data: [] };
  });
}
