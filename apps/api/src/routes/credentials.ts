import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { CreateCredentialSchema } from '@forge/shared';

export default async function credentialsRoutes(fastify: FastifyInstance) {
  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.scopeToTenant()]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    return { success: true, data: [] };
  });

  fastify.post('/', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner', 'Admin', 'Operator'])],
    // schema validation temporarily disabled
  }, async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
    return reply.status(201).send({ success: true, data: {} });
  });

  fastify.post('/test', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner', 'Admin', 'Operator'])]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    return { success: true, data: { connected: true } };
  });
}
