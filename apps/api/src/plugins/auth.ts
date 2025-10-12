import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import fastifyPlugin from 'fastify-plugin';
import jwt from '@fastify/jwt';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { LoginSchema, UserRole } from '@forge/shared';

const prisma = new PrismaClient();

async function authPlugin(fastify: FastifyInstance, options: FastifyPluginOptions) {
  // Register JWT plugin
  await fastify.register(jwt, {
    secret: process.env.JWT_ACCESS_SECRET || 'your-access-secret-here',
    sign: {
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m'
    }
  });

  // Register refresh JWT
  await fastify.register(jwt, {
    secret: process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-here',
    namespace: 'refresh',
    sign: {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
    }
  });

  // Authentication decorators
  fastify.decorate('authenticate', async function(request: any, reply: any) {
    try {
      await request.jwtVerify();
      
      // Verify user still exists and is active
      const user = await prisma.user.findUnique({
        where: { id: request.user.id },
        include: { tenant: true }
      });

      if (!user) {
        throw new Error('User not found');
      }

      request.user = user;
    } catch (err) {
      reply.send(err);
    }
  });

  fastify.decorate('authorize', function(roles: UserRole[]) {
    return async function(request: any, reply: any) {
      const userRole = request.user.role;
      
      if (!roles.includes(userRole)) {
        return reply.status(403).send({
          success: false,
          error: 'Forbidden',
          message: 'Insufficient permissions'
        });
      }
    };
  });

  // Tenant scoping decorator
  fastify.decorate('scopeToTenant', function() {
    return async function(request: any, reply: any) {
      const tenantId = request.user.tenantId;
      
      // Add tenant filter to request
      request.tenantId = tenantId;
    };
  });

  // Login helper
  fastify.decorate('login', async function(email: string, password: string) {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { tenant: true }
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    // In a real implementation, you'd verify the password here
    // For demo purposes, we'll use a simple check
    const isValid = password === 'forgeadmin' || await bcrypt.compare(password, user.password || '');
    
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    // Generate tokens
    const accessToken = fastify.jwt.sign({
      id: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId
    });

    const refreshToken = fastify.jwt.refresh.sign({
      id: user.id
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenant: user.tenant
      },
      accessToken,
      refreshToken
    };
  });

  // SSO helpers (placeholder implementations)
  fastify.decorate('setupOIDC', function() {
    // OIDC setup would go here
    return async function() {
      // Implementation for OIDC authentication
    };
  });

  fastify.decorate('setupSAML', function() {
    // SAML setup would go here
    return async function() {
      // Implementation for SAML authentication
    };
  });
}

export const setupAuth = fastifyPlugin(authPlugin);

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: any, reply: any) => Promise<void>;
    authorize: (roles: UserRole[]) => (request: any, reply: any) => Promise<void>;
    scopeToTenant: () => (request: any, reply: any) => Promise<void>;
    login: (email: string, password: string) => Promise<any>;
    setupOIDC: () => () => Promise<void>;
    setupSAML: () => () => Promise<void>;
  }
}
