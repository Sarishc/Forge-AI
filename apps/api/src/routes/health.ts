import { FastifyInstance } from 'fastify';

export async function healthRoutes(fastify: FastifyInstance) {
  // Health check endpoint
  fastify.get('/', async (request, reply) => {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
    };
  });

  // Metrics endpoint
  fastify.get('/metrics', async (request, reply) => {
    // Basic metrics for Prometheus
    const metrics = {
      http_requests_total: 0,
      http_request_duration_seconds: 0,
      active_connections: 0,
      jobs_total: 0,
      runs_total: 0,
      approvals_pending: 0,
    };

    return metrics;
  });
}
