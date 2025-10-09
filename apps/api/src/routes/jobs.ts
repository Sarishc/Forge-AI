import { FastifyInstance } from 'fastify';
import { CreateJobRequestSchema, JobSchema } from '@forge/shared';
import { prisma } from '../server';
import { wsManager } from '../plugins/websocket';
import { EVENT_TYPES } from '@forge/shared';

export async function jobRoutes(fastify: FastifyInstance) {
  // Create a new job
  fastify.post('/', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('job:write'),
    ],
    schema: {
      body: CreateJobRequestSchema,
      response: {
        201: JobSchema,
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;
    const { projectId, type, prompt, safeMode = true } = request.body as any;

    // Verify project belongs to user's tenant
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        tenantId: user.tenantId,
      },
    });

    if (!project) {
      return reply.code(404).send({ error: 'Project not found' });
    }

    // Create job
    const job = await prisma.job.create({
      data: {
        projectId,
        type,
        title: `Job: ${type} - ${new Date().toISOString()}`,
        prompt,
        createdBy: user.id,
        status: 'PENDING',
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        tenantId: user.tenantId,
        actorId: user.id,
        action: 'job.create',
        targetType: 'job',
        targetId: job.id,
        metaJson: { type, prompt, safeMode },
      },
    });

    // Emit WebSocket event
    wsManager.broadcast(user.tenantId, {
      type: EVENT_TYPES.JOB_CREATED,
      payload: {
        jobId: job.id,
        projectId,
        tenantId: user.tenantId,
        job,
      },
      timestamp: new Date(),
    });

    return reply.code(201).send({
      id: job.id,
      projectId: job.projectId,
      type: job.type,
      title: job.title,
      prompt: job.prompt,
      createdBy: job.createdBy,
      status: job.status,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
    });
  });

  // Get jobs for a project
  fastify.get('/', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('job:read'),
    ],
    schema: {
      querystring: {
        type: 'object',
        properties: {
          projectId: { type: 'string' },
          status: { type: 'string' },
          type: { type: 'string' },
          page: { type: 'number', minimum: 1, default: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100, default: 20 },
        },
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;
    const { projectId, status, type, page = 1, limit = 20 } = request.query as any;

    const where: any = {
      tenantId: user.tenantId,
    };

    if (projectId) {
      where.projectId = projectId;
    }
    if (status) {
      where.status = status;
    }
    if (type) {
      where.type = type;
    }

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          createdByUser: {
            select: { id: true, name: true, email: true },
          },
          runs: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      }),
      prisma.job.count({ where }),
    ]);

    return {
      jobs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  });

  // Get specific job
  fastify.get('/:id', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('job:read'),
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

    const job = await prisma.job.findFirst({
      where: {
        id,
        tenantId: user.tenantId,
      },
      include: {
        createdByUser: {
          select: { id: true, name: true, email: true },
        },
        runs: {
          orderBy: { createdAt: 'desc' },
          include: {
            approvals: true,
          },
        },
      },
    });

    if (!job) {
      return reply.code(404).send({ error: 'Job not found' });
    }

    return job;
  });
}
