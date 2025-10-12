import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { ApprovalSchema } from '@forge/shared';

export default async function approvalsRoutes(fastify: FastifyInstance) {
  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.scopeToTenant()]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    return { success: true, data: [] };
  });

  fastify.post('/:id/approve', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner', 'Admin', 'Operator'])],
    // schema validation temporarily disabled
  }, async (request: FastifyRequest<{ Params: { id: string }, Body: any }>, reply: FastifyReply) => {
    return { success: true, data: {} };
  });
}
