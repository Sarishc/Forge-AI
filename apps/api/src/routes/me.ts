import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

export default async function meRoutes(fastify: FastifyInstance) {
  fastify.get('/', {
    preHandler: [fastify.authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    return {
      success: true,
      data: {
        id: request.user.id,
        email: request.user.email,
        name: request.user.name,
        role: request.user.role,
        tenant: request.user.tenant
      }
    };
  });
}
