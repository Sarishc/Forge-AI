import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { CreateProjectSchema } from '@forge/shared';

export default async function projectsRoutes(fastify: FastifyInstance) {
  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.scopeToTenant()]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    // Implementation would go here
    return { success: true, data: [] };
  });

  fastify.post('/', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner', 'Admin'])],
    // schema validation temporarily disabled
  }, async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
    // Implementation would go here
    return reply.status(201).send({ success: true, data: {} });
  });
}
