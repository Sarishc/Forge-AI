import { FastifyError, FastifyRequest, FastifyReply } from 'fastify';
import { ZodError } from 'zod';
// import { Prisma } from '@prisma/client';  // Commented until Prisma is generated
import { ApiResponse } from '@forge/shared';

export async function setupErrorHandler(error: FastifyError, request: FastifyRequest<any, any>, reply: FastifyReply) {
  request.log.error(error);

  // Zod validation errors
  if (error instanceof ZodError) {
    return reply.status(400).send({
      success: false,
      error: 'Validation Error',
      message: 'Request validation failed',
      details: error.errors.map(err => ({
        path: err.path.join('.'),
        message: err.message
      }))
    } as ApiResponse);
  }

  // Prisma errors
  if (error?.constructor?.name === 'PrismaClientKnownRequestError') {
    const errorCode = (error as any).code;
    switch (errorCode) {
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
          message: 'A database error occurred'
        } as ApiResponse);
    }
  }

  // Authentication errors
  if (error.statusCode === 401) {
    return reply.status(401).send({
      success: false,
      error: 'Unauthorized',
      message: error.message || 'Authentication required'
    } as ApiResponse);
  }

  // Authorization errors
  if (error.statusCode === 403) {
    return reply.status(403).send({
      success: false,
      error: 'Forbidden',
      message: error.message || 'Insufficient permissions'
    } as ApiResponse);
  }

  // Not found errors
  if (error.statusCode === 404) {
    return reply.status(404).send({
      success: false,
      error: 'Not Found',
      message: error.message || 'Resource not found'
    } as ApiResponse);
  }

  // Default error handler
  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal Server Error';

  return reply.status(statusCode).send({
    success: false,
    error: statusCode >= 500 ? 'Internal Server Error' : 'Bad Request',
    message: statusCode >= 500 ? 'An unexpected error occurred' : message
  } as ApiResponse);
}
