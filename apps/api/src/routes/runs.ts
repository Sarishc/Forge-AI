import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

export default async function runsRoutes(fastify: FastifyInstance) {
  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.scopeToTenant()]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    return { success: true, data: [] };
  });

  fastify.get('/:id', {
    preHandler: [fastify.authenticate, fastify.scopeToTenant()]
  }, async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    return { success: true, data: {} };
  });

  fastify.get('/:id/logs', {
    preHandler: [fastify.authenticate, fastify.scopeToTenant()]
  }, async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    return { success: true, data: { logs: [] } };
  });
}
