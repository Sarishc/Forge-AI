import { FastifyInstance } from 'fastify';
import { ProjectSchema } from '@forge/shared';

export async function projectRoutes(fastify: FastifyInstance) {
  // Create project
  fastify.post('/', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('project:write'),
    ],
    schema: {
      body: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', minLength: 1 },
          env: { type: 'string', enum: ['DEV', 'STAGING', 'PROD'], default: 'DEV' },
        },
      },
      response: {
        201: ProjectSchema,
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;
    const { name, env = 'DEV' } = request.body as any;

    const project = await (fastify as any).prisma.project.create({
      data: {
        tenantId: user.tenantId,
        name,
        env,
      },
    });

    return reply.code(201).send(project);
  });

  // Get projects
  fastify.get('/', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('project:read'),
    ],
    schema: {
      response: {
        200: {
          type: 'array',
          items: ProjectSchema,
        },
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;

    const projects = await (fastify as any).prisma.project.findMany({
      where: { tenantId: user.tenantId },
      orderBy: { createdAt: 'desc' },
    });

    return projects;
  });

  // Get specific project
  fastify.get('/:id', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('project:read'),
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

    const project = await (fastify as any).prisma.project.findFirst({
      where: {
        id,
        tenantId: user.tenantId,
      },
      include: {
        connectorConfigs: true,
        jobs: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!project) {
      return reply.code(404).send({ error: 'Project not found' });
    }

    return project;
  });
}
