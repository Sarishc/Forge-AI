import { FastifyError, FastifyRequest, FastifyReply } from 'fastify';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { ApiResponse } from '@forge/shared';

export function setupErrorHandler(logger: any) {
  return async (error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
    logger.error(error);

    // Zod validation errors
    if (error instanceof ZodError) {
      return reply.status(400).send({
        success: false,
        error: 'Validation Error',
        message: 'Invalid request data',
        details: error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }))
      } as ApiResponse);
    }

    // Prisma errors
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      switch (error.code) {
        case 'P2002':
          return reply.status(409).send({
            success: false,
            error: 'Conflict',
            message: 'Resource already exists'
          } as ApiResponse);
        case 'P2025':
          return reply.status(404).send({
            success: false,
            error: 'Not Found',
            message: 'Resource not found'
          } as ApiResponse);
        default:
          return reply.status(500).send({
            success: false,
            error: 'Database Error',
            message: 'An unexpected database error occurred'
          } as ApiResponse);
      }
    }

    // JWT errors
    if (error.code === 'FST_JWT_NO_AUTHORIZATION_IN_HEADER') {
      return reply.status(401).send({
        success: false,
        error: 'Unauthorized',
        message: 'No authorization token provided'
      } as ApiResponse);
    }

    if (error.code === 'FST_JWT_AUTHORIZATION_TOKEN_INVALID') {
      return reply.status(401).send({
        success: false,
        error: 'Unauthorized',
        message: 'Invalid authorization token'
      } as ApiResponse);
    }

    // Rate limit errors
    if (error.statusCode === 429) {
      return reply.status(429).send({
        success: false,
        error: 'Too Many Requests',
        message: 'Rate limit exceeded'
      } as ApiResponse);
    }

    // Default error response
    const statusCode = error.statusCode || 500;
    const message = error.message || 'Internal Server Error';

    return reply.status(statusCode).send({
      success: false,
      error: statusCode >= 500 ? 'Internal Server Error' : 'Bad Request',
      message: statusCode >= 500 ? 'An unexpected error occurred' : message
    } as ApiResponse);
  };
}
