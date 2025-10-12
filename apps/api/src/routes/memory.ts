import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { MemorySearchSchema } from '@forge/shared';

export default async function memoryRoutes(fastify: FastifyInstance) {
  fastify.post('/search', {
    preHandler: [fastify.authenticate, fastify.scopeToTenant()],
    // schema validation temporarily disabled
  }, async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
    return { success: true, data: [] };
  });
}
