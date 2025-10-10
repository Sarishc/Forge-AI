import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { LoginSchema } from '@forge/shared';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function authRoutes(fastify: FastifyInstance) {
  // Login endpoint
  fastify.post('/login', {
    schema: {
      body: LoginSchema,
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                user: { $ref: '#/components/schemas/User' },
                accessToken: { type: 'string' },
                refreshToken: { type: 'string' }
              }
            }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
    try {
      const { email, password } = request.body;
      
      const result = await fastify.login(email, password);
      
      // Set HTTP-only cookies
      reply.setCookie('forge-token', result.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 15 * 60 * 1000 // 15 minutes
      });
      
      reply.setCookie('forge-refresh', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      // Emit login event
      fastify.emitEvent({
        id: crypto.randomUUID(),
        type: 'user.login',
        timestamp: new Date().toISOString(),
        tenantId: result.user.tenant.id,
        userId: result.user.id,
        metadata: {
          userEmail: result.user.email,
          userRole: result.user.role
        }
      });

      return {
        success: true,
        data: result
      };
    } catch (error: any) {
      fastify.log.error('Login error:', error);
      return reply.status(401).send({
        success: false,
        error: 'Authentication failed',
        message: error.message
      });
    }
  });

  // Refresh token endpoint
  fastify.post('/refresh', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const refreshToken = request.cookies['forge-refresh'];
      
      if (!refreshToken) {
        return reply.status(401).send({
          success: false,
          error: 'No refresh token provided'
        });
      }

      const decoded = fastify.jwt.refresh.verify(refreshToken);
      
      // Get user from database
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        include: { tenant: true }
      });

      if (!user) {
        return reply.status(401).send({
          success: false,
          error: 'User not found'
        });
      }

      // Generate new tokens
      const accessToken = fastify.jwt.sign({
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId
      });

      const newRefreshToken = fastify.jwt.refresh.sign({
        id: user.id
      });

      // Set new cookies
      reply.setCookie('forge-token', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 15 * 60 * 1000
      });
      
      reply.setCookie('forge-refresh', newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      return {
        success: true,
        data: {
          accessToken,
          refreshToken: newRefreshToken
        }
      };
    } catch (error: any) {
      return reply.status(401).send({
        success: false,
        error: 'Invalid refresh token'
      });
    }
  });

  // Logout endpoint
  fastify.post('/logout', {
    preHandler: [fastify.authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    // Clear cookies
    reply.clearCookie('forge-token');
    reply.clearCookie('forge-refresh');

    // Emit logout event
    fastify.emitEvent({
      id: crypto.randomUUID(),
      type: 'user.logout',
      timestamp: new Date().toISOString(),
      tenantId: request.user.tenantId,
      userId: request.user.id,
      metadata: {
        userEmail: request.user.email,
        userRole: request.user.role
      }
    });

    return {
      success: true,
      message: 'Logged out successfully'
    };
  });

  // OIDC callback (placeholder)
  fastify.get('/oidc/callback', async (request: FastifyRequest, reply: FastifyReply) => {
    // OIDC callback implementation would go here
    return reply.status(501).send({
      success: false,
      error: 'OIDC authentication not implemented'
    });
  });

  // SAML ACS (placeholder)
  fastify.post('/saml/acs', async (request: FastifyRequest, reply: FastifyReply) => {
    // SAML ACS implementation would go here
    return reply.status(501).send({
      success: false,
      error: 'SAML authentication not implemented'
    });
  });

  // Get current user info
  fastify.get('/me', {
    preHandler: [fastify.authenticate],
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { $ref: '#/components/schemas/User' }
          }
        }
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    return {
      success: true,
      data: {
        id: request.user.id,
        email: request.user.email,
        name: request.user.name,
        role: request.user.role,
        tenantId: request.user.tenantId,
        createdAt: request.user.createdAt
      }
    };
  });
}
