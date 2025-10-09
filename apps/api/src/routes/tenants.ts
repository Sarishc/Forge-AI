import { FastifyInstance } from 'fastify';
import { TenantSchema } from '@forge/shared';

export async function tenantRoutes(fastify: FastifyInstance) {
  // Get tenants for current user
  fastify.get('/', {
    preHandler: [fastify.authenticate],
    schema: {
      response: {
        200: {
          type: 'array',
          items: TenantSchema,
        },
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;
    
    const tenant = await (fastify as any).prisma.tenant.findUnique({
      where: { id: user.tenantId },
    });

    return [tenant];
  });

  // Create new tenant (for demo purposes)
  fastify.post('/', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('tenant:write'),
    ],
    schema: {
      body: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', minLength: 1 },
        },
      },
    },
  }, async (request, reply) => {
    const { name } = request.body as any;
    
    const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    
    const tenant = await (fastify as any).prisma.tenant.create({
      data: {
        name,
        slug,
        plan: 'free',
      },
    });

    return reply.code(201).send(tenant);
  });
}
