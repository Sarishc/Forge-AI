import { FastifyInstance } from 'fastify';
import { ApprovalRequestSchema } from '@forge/shared';
import { wsManager } from '../plugins/websocket';
import { EVENT_TYPES } from '@forge/shared';

export async function approvalRoutes(fastify: FastifyInstance) {
  // Get pending approvals
  fastify.get('/pending', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('approval:read'),
    ],
  }, async (request, reply) => {
    const user = (request as any).userData;

    const approvals = await (fastify as any).prisma.approval.findMany({
      where: {
        status: 'PENDING',
        run: {
          job: {
            tenantId: user.tenantId,
          },
        },
      },
      include: {
        run: {
          include: {
            job: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return approvals;
  });

  // Approve or reject
  fastify.post('/:id/decide', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('approval:write'),
    ],
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' },
        },
        required: ['id'],
      },
      body: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['APPROVED', 'REJECTED'] },
          reason: { type: 'string' },
        },
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;
    const { id } = request.params as any;
    const { status, reason } = request.body as any;

    const approval = await (fastify as any).prisma.approval.findFirst({
      where: {
        id,
        status: 'PENDING',
        run: {
          job: {
            tenantId: user.tenantId,
          },
        },
      },
      include: {
        run: {
          include: {
            job: true,
          },
        },
      },
    });

    if (!approval) {
      return reply.code(404).send({ error: 'Approval not found or already processed' });
    }

    const updatedApproval = await (fastify as any).prisma.approval.update({
      where: { id },
      data: {
        status,
        approverId: user.id,
        reason,
      },
    });

    // Emit WebSocket event
    wsManager.broadcast(user.tenantId, {
      type: status === 'APPROVED' ? EVENT_TYPES.APPROVAL_APPROVED : EVENT_TYPES.APPROVAL_REJECTED,
      payload: {
        approvalId: id,
        runId: approval.runId,
        jobId: approval.run.jobId,
        projectId: approval.run.job.projectId,
        tenantId: user.tenantId,
        step: approval.step,
        status,
        reason,
        proposedActions: approval.proposedActionsJson,
      },
      timestamp: new Date(),
    });

    return updatedApproval;
  });
}
