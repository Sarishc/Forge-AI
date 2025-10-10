import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { CreateJobSchema } from '@forge/shared';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function jobsRoutes(fastify: FastifyInstance) {
  // Create job
  fastify.post('/', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner', 'Admin', 'Operator']), fastify.scopeToTenant()],
    schema: {
      body: CreateJobSchema,
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { $ref: '#/components/schemas/Job' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
    try {
      const { name, description, type, prompt, projectId, safeMode } = request.body;
      const tenantId = request.tenantId;
      const userId = request.user.id;

      // Verify project belongs to tenant
      const project = await prisma.project.findFirst({
        where: {
          id: projectId,
          tenantId: tenantId
        }
      });

      if (!project) {
        return reply.status(404).send({
          success: false,
          error: 'Project not found'
        });
      }

      // Create job
      const job = await prisma.job.create({
        data: {
          name,
          description,
          type,
          prompt,
          status: 'Pending',
          tenantId,
          projectId,
          userId
        }
      });

      // Emit job created event
      fastify.emitEvent({
        id: crypto.randomUUID(),
        type: 'job.created',
        timestamp: new Date().toISOString(),
        tenantId,
        userId,
        metadata: {
          jobId: job.id,
          jobName: job.name,
          jobType: job.type,
          safeMode
        }
      });

      // Increment metrics
      fastify.incrementJobs(job.type, job.status);

      return reply.status(201).send({
        success: true,
        data: job
      });
    } catch (error: any) {
      fastify.log.error('Job creation error:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to create job',
        message: error.message
      });
    }
  });

  // List jobs
  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.scopeToTenant()],
    schema: {
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', default: 1 },
          limit: { type: 'number', default: 20 },
          projectId: { type: 'string' },
          status: { type: 'string' },
          type: { type: 'string' }
        }
      }
    }
  }, async (request: FastifyRequest<{ Querystring: any }>, reply: FastifyReply) => {
    try {
      const { page = 1, limit = 20, projectId, status, type } = request.query;
      const tenantId = request.tenantId;
      const skip = (page - 1) * limit;

      const where: any = { tenantId };
      if (projectId) where.projectId = projectId;
      if (status) where.status = status;
      if (type) where.type = type;

      const [jobs, total] = await Promise.all([
        prisma.job.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: { id: true, name: true, email: true }
            },
            project: {
              select: { id: true, name: true }
            },
            runs: {
              take: 1,
              orderBy: { createdAt: 'desc' }
            }
          }
        }),
        prisma.job.count({ where })
      ]);

      return {
        success: true,
        data: jobs,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error: any) {
      fastify.log.error('Jobs list error:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch jobs'
      });
    }
  });

  // Get job by ID
  fastify.get('/:id', {
    preHandler: [fastify.authenticate, fastify.scopeToTenant()]
  }, async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    try {
      const { id } = request.params;
      const tenantId = request.tenantId;

      const job = await prisma.job.findFirst({
        where: {
          id,
          tenantId
        },
        include: {
          user: {
            select: { id: true, name: true, email: true }
          },
          project: {
            select: { id: true, name: true }
          },
          runs: {
            orderBy: { createdAt: 'desc' }
          }
        }
      });

      if (!job) {
        return reply.status(404).send({
          success: false,
          error: 'Job not found'
        });
      }

      return {
        success: true,
        data: job
      };
    } catch (error: any) {
      fastify.log.error('Job fetch error:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch job'
      });
    }
  });

  // Update job
  fastify.patch('/:id', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner', 'Admin', 'Operator']), fastify.scopeToTenant()]
  }, async (request: FastifyRequest<{ Params: { id: string }, Body: any }>, reply: FastifyReply) => {
    try {
      const { id } = request.params;
      const tenantId = request.tenantId;
      const updates = request.body;

      const job = await prisma.job.findFirst({
        where: { id, tenantId }
      });

      if (!job) {
        return reply.status(404).send({
          success: false,
          error: 'Job not found'
        });
      }

      const updatedJob = await prisma.job.update({
        where: { id },
        data: updates
      });

      return {
        success: true,
        data: updatedJob
      };
    } catch (error: any) {
      fastify.log.error('Job update error:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to update job'
      });
    }
  });

  // Cancel job
  fastify.post('/:id/cancel', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner', 'Admin', 'Operator']), fastify.scopeToTenant()]
  }, async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    try {
      const { id } = request.params;
      const tenantId = request.tenantId;

      const job = await prisma.job.findFirst({
        where: { id, tenantId }
      });

      if (!job) {
        return reply.status(404).send({
          success: false,
          error: 'Job not found'
        });
      }

      if (!['Pending', 'Planning', 'WaitingApproval', 'Running'].includes(job.status)) {
        return reply.status(400).send({
          success: false,
          error: 'Job cannot be cancelled in current status'
        });
      }

      const updatedJob = await prisma.job.update({
        where: { id },
        data: { status: 'Cancelled' }
      });

      // Emit job cancelled event
      fastify.emitEvent({
        id: crypto.randomUUID(),
        type: 'job.cancelled',
        timestamp: new Date().toISOString(),
        tenantId,
        userId: request.user.id,
        metadata: {
          jobId: job.id,
          jobName: job.name,
          jobType: job.type
        }
      });

      return {
        success: true,
        data: updatedJob
      };
    } catch (error: any) {
      fastify.log.error('Job cancellation error:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to cancel job'
      });
    }
  });
}
