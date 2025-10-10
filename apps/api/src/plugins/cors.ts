import cors from '@fastify/cors';
import { FastifyInstance, FastifyPluginOptions } from 'fastify';

export async function setupCors(fastify: FastifyInstance, options: FastifyPluginOptions) {
  await fastify.register(cors, {
    origin: process.env.NODE_ENV === 'production' 
      ? process.env.ALLOWED_ORIGINS?.split(',') || ['https://forge.ai']
      : true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
  });
}
