import { FastifyInstance } from 'fastify';

export async function auditRoutes(fastify: FastifyInstance) {
  // Get audit logs
  fastify.get('/', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('audit:read'),
    ],
    schema: {
      querystring: {
        type: 'object',
        properties: {
          action: { type: 'string' },
          targetType: { type: 'string' },
          actorId: { type: 'string' },
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 20 },
        },
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;
    const { action, targetType, actorId, page = 1, limit = 20 } = request.query as any;

    const where: any = {
      tenantId: user.tenantId,
    };

    if (action) {
      where.action = { contains: action, mode: 'insensitive' };
    }
    if (targetType) {
      where.targetType = targetType;
    }
    if (actorId) {
      where.actorId = actorId;
    }

    const [logs, total] = await Promise.all([
      (fastify as any).prisma.auditLog.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          actor: {
            select: { id: true, name: true, email: true },
          },
        },
      }),
      (fastify as any).prisma.auditLog.count({ where }),
    ]);

    return {
      logs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  });
}
