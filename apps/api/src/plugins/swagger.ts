import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { FastifyInstance, FastifyPluginOptions } from 'fastify';

export async function setupSwagger(fastify: FastifyInstance, options: FastifyPluginOptions) {
  await fastify.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'FORGE AI Data Engineer API',
        description: 'Enterprise-grade AI Data Engineer platform API',
        version: '1.0.0',
        contact: {
          name: 'FORGE Team',
          email: 'team@forge.ai'
        },
        license: {
          name: 'MIT',
          url: 'https://opensource.org/licenses/MIT'
        }
      },
      servers: [
        {
          url: process.env.NODE_ENV === 'production' 
            ? 'https://api.forge.ai' 
            : 'http://localhost:8000',
          description: process.env.NODE_ENV === 'production' ? 'Production server' : 'Development server'
        }
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT'
          },
          cookieAuth: {
            type: 'apiKey',
            in: 'cookie',
            name: 'forge-token'
          }
        },
        schemas: {
          Error: {
            type: 'object',
            properties: {
              success: { type: 'boolean', example: false },
              error: { type: 'string', example: 'Bad Request' },
              message: { type: 'string', example: 'Invalid request data' }
            }
          },
          User: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              email: { type: 'string', format: 'email' },
              name: { type: 'string' },
              role: { type: 'string', enum: ['Owner', 'Admin', 'Operator', 'Viewer'] },
              tenantId: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' }
            }
          },
          Job: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              description: { type: 'string' },
              type: { 
                type: 'string',
                enum: [
                  'MIGRATION_EXPAND_CONTRACT',
                  'BACKFILL_CHUNKED',
                  'PIPELINE_CREATE_OR_EDIT',
                  'DQ_CHECKS',
                  'DEBUG_FIX',
                  'CDC_INGEST'
                ]
              },
              status: {
                type: 'string',
                enum: ['Pending', 'Planning', 'WaitingApproval', 'Running', 'Completed', 'Failed', 'Cancelled']
              },
              prompt: { type: 'string' },
              plan: { type: 'object' },
              tenantId: { type: 'string' },
              projectId: { type: 'string' },
              userId: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' }
            }
          }
        }
      },
      security: [
        { bearerAuth: [] },
        { cookieAuth: [] }
      ]
    }
  });

  await fastify.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false
    },
    uiHooks: {
      onRequest: function (request, reply, next) {
        next();
      },
      preHandler: function (request, reply, next) {
        next();
      }
    },
    staticCSP: true,
    transformStaticCSP: (header) => header,
    transformSpecification: (swaggerObject, request, reply) => {
      return swaggerObject;
    },
    transformSpecificationClone: true
  });
}
