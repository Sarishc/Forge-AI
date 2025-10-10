/**
 * FORGE Workers - Connector execution workers
 * 
 * Handles data connector operations and transformations
 */

import { Worker, Queue } from 'bullmq';
import Redis from 'ioredis';
import { logger } from './logger';
import * as connectors from './connectors';

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const QUEUE_NAME = 'forge-jobs';

async function run() {
  logger.info('🚀 Starting FORGE Workers...');

  try {
    // Connect to Redis
    const connection = new Redis(REDIS_URL, {
      maxRetriesPerRequest: null,
    });

    // Create job queue
    const queue = new Queue(QUEUE_NAME, { connection });

    // Create worker
    const worker = new Worker(
      QUEUE_NAME,
      async (job) => {
        logger.info(`Processing job: ${job.id} (${job.name})`);
        
        const { type, config } = job.data;

        switch (type) {
          case 'postgres':
            return await connectors.executePostgres(config);
          case 'mysql':
            return await connectors.executeMysql(config);
          case 'mongodb':
            return await connectors.executeMongodb(config);
          default:
            throw new Error(`Unknown connector type: ${type}`);
        }
      },
      {
        connection,
        concurrency: parseInt(process.env.WORKER_CONCURRENCY || '5'),
      }
    );

    worker.on('completed', (job) => {
      logger.info(`✅ Job ${job.id} completed`);
    });

    worker.on('failed', (job, err) => {
      logger.error(`❌ Job ${job?.id} failed: ${err?.message || err}`);
    });

    logger.info(`✅ Worker connected to Redis at ${REDIS_URL}`);
    logger.info(`📋 Processing queue: ${QUEUE_NAME}`);

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      logger.info('SIGTERM received, closing worker...');
      await worker.close();
      await connection.quit();
      process.exit(0);
    });

  } catch (error) {
    logger.error(`❌ Worker failed to start: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

run().catch((err) => {
  logger.error(`Fatal error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});

