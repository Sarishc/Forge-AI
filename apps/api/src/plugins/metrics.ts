import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import client from 'prom-client';

// Create a Registry to register the metrics
const register = new client.Registry();

// Add a default label which is added to all metrics
register.setDefaultLabels({
  app: 'forge-api'
});

// Enable the collection of default metrics
client.collectDefaultMetrics({ register });

// Custom metrics
const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
});

const httpRequestTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code']
});

const activeConnections = new client.Gauge({
  name: 'websocket_connections_active',
  help: 'Number of active WebSocket connections'
});

const jobsTotal = new client.Counter({
  name: 'jobs_total',
  help: 'Total number of jobs created',
  labelNames: ['type', 'status']
});

const runsTotal = new client.Counter({
  name: 'runs_total',
  help: 'Total number of runs executed',
  labelNames: ['status']
});

const approvalsPending = new client.Gauge({
  name: 'approvals_pending',
  help: 'Number of pending approvals'
});

const tokenUsage = new client.Counter({
  name: 'tokens_used_total',
  help: 'Total tokens used by LLM',
  labelNames: ['model', 'tenant_id']
});

// Register the metrics
register.registerMetric(httpRequestDuration);
register.registerMetric(httpRequestTotal);
register.registerMetric(activeConnections);
register.registerMetric(jobsTotal);
register.registerMetric(runsTotal);
register.registerMetric(approvalsPending);
register.registerMetric(tokenUsage);

export async function setupMetrics(fastify: FastifyInstance, options: FastifyPluginOptions) {
  // Expose metrics endpoint
  fastify.get('/metrics', async (request, reply) => {
    reply.type('text/plain');
    return register.metrics();
  });

  // Add request tracking
  fastify.addHook('onRequest', async (request, reply) => {
    request.startTime = Date.now();
  });

  fastify.addHook('onResponse', async (request, reply) => {
    const duration = (Date.now() - request.startTime) / 1000;
    const route = request.routerPath || request.url;
    
    httpRequestDuration
      .labels(request.method, route, reply.statusCode.toString())
      .observe(duration);
    
    httpRequestTotal
      .labels(request.method, route, reply.statusCode.toString())
      .inc();
  });

  // Decorators for custom metrics
  fastify.decorate('incrementJobs', (type: string, status: string) => {
    jobsTotal.labels(type, status).inc();
  });

  fastify.decorate('incrementRuns', (status: string) => {
    runsTotal.labels(status).inc();
  });

  fastify.decorate('setApprovalsPending', (count: number) => {
    approvalsPending.set(count);
  });

  fastify.decorate('incrementTokenUsage', (model: string, tokens: number, tenantId: string) => {
    tokenUsage.labels(model, tenantId).inc(tokens);
  });

  fastify.decorate('setActiveConnections', (count: number) => {
    activeConnections.set(count);
  });
}

declare module 'fastify' {
  interface FastifyInstance {
    incrementJobs: (type: string, status: string) => void;
    incrementRuns: (status: string) => void;
    setApprovalsPending: (count: number) => void;
    incrementTokenUsage: (model: string, tokens: number, tenantId: string) => void;
    setActiveConnections: (count: number) => void;
  }

  interface FastifyRequest {
    startTime: number;
  }
}
