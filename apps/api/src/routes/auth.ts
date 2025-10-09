import { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { prisma } from '../server';
import { LoginRequestSchema, LoginResponseSchema } from '@forge/shared';

export async function authRoutes(fastify: FastifyInstance) {
  // Login
  fastify.post('/login', {
    schema: {
      body: LoginRequestSchema,
      response: {
        200: LoginResponseSchema,
      },
    },
  }, async (request, reply) => {
    const { email, password } = request.body as any;

    // Find user by email
    const user = await prisma.user.findFirst({
      where: { email },
      include: { tenant: true },
    });

    if (!user) {
      return reply.code(401).send({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      return reply.code(401).send({ error: 'Invalid credentials' });
    }

    // Generate tokens
    const accessToken = fastify.jwt.sign({
      sub: user.id,
      tenantId: user.tenantId,
      email: user.email,
      role: user.role,
    });

    const refreshToken = fastify.jwt.sign({
      sub: user.id,
      tenantId: user.tenantId,
      type: 'refresh',
    }, {
      expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d',
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        tenantId: user.tenantId,
        actorId: user.id,
        action: 'auth.login',
        targetType: 'user',
        targetId: user.id,
        metaJson: { ip: request.ip, userAgent: request.headers['user-agent'] },
      },
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        tenantId: user.tenantId,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      tenant: user.tenant,
    };
  });

  // Refresh token
  fastify.post('/refresh', {
    schema: {
      body: {
        type: 'object',
        required: ['refreshToken'],
        properties: {
          refreshToken: { type: 'string' },
        },
      },
    },
  }, async (request, reply) => {
    const { refreshToken } = request.body as any;

    try {
      const decoded = fastify.jwt.verify(refreshToken) as any;
      
      if (decoded.type !== 'refresh') {
        return reply.code(401).send({ error: 'Invalid refresh token' });
      }

      // Find user
      const user = await prisma.user.findUnique({
        where: { id: decoded.sub },
        include: { tenant: true },
      });

      if (!user) {
        return reply.code(401).send({ error: 'User not found' });
      }

      // Generate new access token
      const accessToken = fastify.jwt.sign({
        sub: user.id,
        tenantId: user.tenantId,
        email: user.email,
        role: user.role,
      });

      return { accessToken };
    } catch (error) {
      return reply.code(401).send({ error: 'Invalid refresh token' });
    }
  });

  // Logout (client-side token invalidation)
  fastify.post('/logout', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const user = (request as any).user;

    // Log audit event
    await prisma.auditLog.create({
      data: {
        tenantId: user.tenantId,
        actorId: user.sub,
        action: 'auth.logout',
        targetType: 'user',
        targetId: user.sub,
        metaJson: { ip: request.ip },
      },
    });

    return { message: 'Logged out successfully' };
  });
}
