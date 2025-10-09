import { FastifyInstance } from 'fastify';
import { RunSchema } from '@forge/shared';

export async function runRoutes(fastify: FastifyInstance) {
  // Get runs for a job
  fastify.get('/job/:jobId', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('run:read'),
    ],
    schema: {
      params: {
        type: 'object',
        properties: {
          jobId: { type: 'string' },
        },
        required: ['jobId'],
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;
    const { jobId } = request.params as any;

    const runs = await (fastify as any).prisma.run.findMany({
      where: {
        job: {
          id: jobId,
          tenantId: user.tenantId,
        },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        approvals: true,
      },
    });

    return runs;
  });

  // Get specific run
  fastify.get('/:id', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('run:read'),
    ],
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' },
        },
        required: ['id'],
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;
    const { id } = request.params as any;

    const run = await (fastify as any).prisma.run.findFirst({
      where: {
        id,
        job: {
          tenantId: user.tenantId,
        },
      },
      include: {
        job: true,
        approvals: true,
      },
    });

    if (!run) {
      return reply.code(404).send({ error: 'Run not found' });
    }

    return run;
  });
}
