import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { CreateTenantSchema } from '@forge/shared';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function tenantsRoutes(fastify: FastifyInstance) {
  // List tenants (admin only)
  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner'])]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const tenants = await prisma.tenant.findMany({
        include: {
          _count: {
            select: {
              users: true,
              projects: true,
              jobs: true
            }
          }
        }
      });

      return {
        success: true,
        data: tenants
      };
    } catch (error: any) {
      fastify.log.error('Tenants list error:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch tenants'
      });
    }
  });

  // Create tenant (admin only)
  fastify.post('/', {
    preHandler: [fastify.authenticate, fastify.authorize(['Owner'])],
    schema: {
      body: CreateTenantSchema
    }
  }, async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
    try {
      const { name, slug } = request.body;

      const tenant = await prisma.tenant.create({
        data: { name, slug }
      });

      return reply.status(201).send({
        success: true,
        data: tenant
      });
    } catch (error: any) {
      fastify.log.error('Tenant creation error:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to create tenant'
      });
    }
  });
}
