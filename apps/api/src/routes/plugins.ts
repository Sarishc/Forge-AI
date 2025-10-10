import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

export default async function pluginsRoutes(fastify: FastifyInstance) {
  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.scopeToTenant()]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    return { success: true, data: [] };
  });

  fastify.post('/', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner', 'Admin'])]
  }, async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
    return reply.status(201).send({ success: true, data: {} });
  });

  fastify.put('/:id', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner', 'Admin'])]
  }, async (request: FastifyRequest<{ Params: { id: string }, Body: any }>, reply: FastifyReply) => {
    return { success: true, data: {} };
  });
}
