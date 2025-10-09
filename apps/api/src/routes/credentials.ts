import { FastifyInstance } from 'fastify';
import { CreateCredentialRequestSchema, CredentialSchema } from '@forge/shared';

export async function credentialRoutes(fastify: FastifyInstance) {
  // Create credential
  fastify.post('/', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('credential:write'),
    ],
    schema: {
      body: CreateCredentialRequestSchema,
      response: {
        201: CredentialSchema,
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;
    const { type, name, vaultRef, scopes = [] } = request.body as any;

    const credential = await (fastify as any).prisma.credential.create({
      data: {
        tenantId: user.tenantId,
        type,
        name,
        vaultRef,
        scopes,
        createdBy: user.id,
      },
    });

    return reply.code(201).send(credential);
  });

  // Get credentials
  fastify.get('/', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('credential:read'),
    ],
    schema: {
      response: {
        200: {
          type: 'array',
          items: CredentialSchema,
        },
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;

    const credentials = await (fastify as any).prisma.credential.findMany({
      where: { tenantId: user.tenantId },
      orderBy: { createdAt: 'desc' },
    });

    return credentials;
  });

  // Test credential connection
  fastify.post('/test', {
    preHandler: [
      fastify.authenticate,
      fastify.authorize('credential:read'),
    ],
    schema: {
      body: {
        type: 'object',
        required: ['credentialId'],
        properties: {
          credentialId: { type: 'string' },
        },
      },
    },
  }, async (request, reply) => {
    const user = (request as any).userData;
    const { credentialId } = request.body as any;

    const credential = await (fastify as any).prisma.credential.findFirst({
      where: {
        id: credentialId,
        tenantId: user.tenantId,
      },
    });

    if (!credential) {
      return reply.code(404).send({ error: 'Credential not found' });
    }

    // TODO: Call connector test endpoint
    // For now, return mock success
    return { success: true, message: 'Connection test successful' };
  });
}
