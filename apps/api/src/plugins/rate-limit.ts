import rateLimit from '@fastify/rate-limit';
import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { FORGE_CONSTANTS } from '@forge/shared';

export async function setupRateLimit(fastify: FastifyInstance, options: FastifyPluginOptions) {
  await fastify.register(rateLimit, {
    max: FORGE_CONSTANTS.RATE_LIMIT_MAX,
    timeWindow: FORGE_CONSTANTS.RATE_LIMIT_WINDOW,
    keyGenerator: (request) => {
      // Rate limit by user if authenticated, otherwise by IP
      return request.user?.id || request.ip;
    },
    errorResponseBuilder: (request, context) => {
      return {
        success: false,
        error: 'Too Many Requests',
        message: `Rate limit exceeded, retry in ${Math.round(context.ttl / 1000)} seconds`,
        retryAfter: Math.round(context.ttl / 1000)
      };
    }
  });
}
