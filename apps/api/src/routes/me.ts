import { FastifyInstance } from 'fastify';
import { UserSchema } from '@forge/shared';

export async function meRoutes(fastify: FastifyInstance) {
  // Get current user profile
  fastify.get('/', {
    preHandler: [fastify.authenticate],
    schema: {
      response: {
        200: UserSchema,
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;

    return {
      id: user.id,
      tenantId: user.tenantId,
      email: user.email,
      name: user.name,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  });

  // Update current user profile
  fastify.put('/', {
    preHandler: [fastify.authenticate],
    schema: {
      body: {
        type: 'object',
        properties: {
          name: { type: 'string', minLength: 1 },
          email: { type: 'string', format: 'email' },
        },
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;
    const { name, email } = request.body as any;

    // Check if email is already taken by another user in the same tenant
    if (email && email !== user.email) {
      const existingUser = await (fastify as any).prisma.user.findFirst({
        where: {
          tenantId: user.tenantId,
          email,
          id: { not: user.id },
        },
      });

      if (existingUser) {
        return reply.code(409).send({ error: 'Email already exists' });
      }
    }

    const updatedUser = await (fastify as any).prisma.user.update({
      where: { id: user.id },
      data: {
        ...(name && { name }),
        ...(email && { email }),
      },
    });

    // Log audit event
    await (fastify as any).prisma.auditLog.create({
      data: {
        tenantId: user.tenantId,
        actorId: user.id,
        action: 'user.update',
        targetType: 'user',
        targetId: user.id,
        metaJson: { changes: { name, email } },
      },
    });

    return {
      id: updatedUser.id,
      tenantId: updatedUser.tenantId,
      email: updatedUser.email,
      name: updatedUser.name,
      role: updatedUser.role,
      createdAt: updatedUser.createdAt,
      updatedAt: updatedUser.updatedAt,
    };
  });
}
