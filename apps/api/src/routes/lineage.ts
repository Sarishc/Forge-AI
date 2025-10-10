import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

export default async function lineageRoutes(fastify: FastifyInstance) {
  fastify.get('/events', {
    preHandler: [fastify.authenticate, fastify.scopeToTenant()]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    return { success: true, data: [] };
  });
}
