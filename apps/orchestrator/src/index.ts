/**
 * FORGE Orchestrator - Temporal Workflow Worker
 * 
 * Runs Temporal workflows for job orchestration
 */

import { Worker, NativeConnection } from '@temporalio/worker';
import * as activities from './activities';
import { logger } from './logger';

const TEMPORAL_ADDRESS = process.env.TEMPORAL_ADDRESS || 'localhost:7233';
const TASK_QUEUE = 'forge-jobs';

async function run() {
  logger.info('🚀 Starting FORGE Orchestrator...');

  try {
    // Connect to Temporal
    const connection = await NativeConnection.connect({
      address: TEMPORAL_ADDRESS,
    });

    // Create worker
    const worker = await Worker.create({
      connection,
      namespace: 'default',
      taskQueue: TASK_QUEUE,
      workflowsPath: require.resolve('./workflows'),
      activities,
    });

    logger.info(`✅ Orchestrator worker connected to ${TEMPORAL_ADDRESS}`);
    logger.info(`📋 Listening on task queue: ${TASK_QUEUE}`);

    // Start accepting tasks
    await worker.run();
  } catch (error) {
    logger.error(`❌ Orchestrator failed to start: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

run().catch((err) => {
  logger.error(`Fatal error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});

