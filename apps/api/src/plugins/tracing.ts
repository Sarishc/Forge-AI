import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';

export async function setupTracing(fastify: FastifyInstance, options: FastifyPluginOptions) {
  // Only setup tracing if not in test environment
  if (process.env.NODE_ENV === 'test') {
    return;
  }

  try {
    const sdk = new NodeSDK({
      instrumentations: [
        getNodeAutoInstrumentations({
          '@opentelemetry/instrumentation-fs': {
            enabled: false
          }
        })
      ]
    });

    sdk.start();
    fastify.log.info('OpenTelemetry tracing initialized');

    // Graceful shutdown
    process.on('SIGTERM', () => {
      sdk.shutdown()
        .then(() => fastify.log.info('Tracing terminated'))
        .catch((error) => fastify.log.error('Error terminating tracing', error))
        .finally(() => process.exit(0));
    });
  } catch (error) {
    fastify.log.warn('Failed to initialize tracing:', error);
  }
}
