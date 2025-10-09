/**
 * FORGE Workers - Node.js workers for connector operations
 */

import Queue from 'bull';
import Redis from 'ioredis';
import { PrismaClient } from '@prisma/client';
import { logger } from './utils/logger';
import { ConnectorWorker } from './connectors/connector-worker';

const prisma = new PrismaClient();
const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:8000';

// Create Redis connection
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

// Create queues for different connector types
const connectorQueues = {
  postgres: new Queue('postgres-connector', { redis }),
  mysql: new Queue('mysql-connector', { redis }),
  mongo: new Queue('mongo-connector', { redis }),
  snowflake: new Queue('snowflake-connector', { redis }),
  databricks: new Queue('databricks-connector', { redis }),
  airflow: new Queue('airflow-connector', { redis }),
};

const connectorWorker = new ConnectorWorker();

// Process PostgreSQL jobs
connectorQueues.postgres.process(async (job) => {
  const { action, config, runId } = job.data;
  logger.info(`Processing PostgreSQL job: ${action}`);
  
  try {
    const result = await connectorWorker.executePostgresAction(action, config, runId);
    await updateRunLogs(runId, `PostgreSQL ${action} completed successfully`);
    return result;
  } catch (error) {
    logger.error(`PostgreSQL job failed:`, error);
    await updateRunLogs(runId, `PostgreSQL ${action} failed: ${error.message}`);
    throw error;
  }
});

// Process MySQL jobs
connectorQueues.mysql.process(async (job) => {
  const { action, config, runId } = job.data;
  logger.info(`Processing MySQL job: ${action}`);
  
  try {
    const result = await connectorWorker.executeMysqlAction(action, config, runId);
    await updateRunLogs(runId, `MySQL ${action} completed successfully`);
    return result;
  } catch (error) {
    logger.error(`MySQL job failed:`, error);
    await updateRunLogs(runId, `MySQL ${action} failed: ${error.message}`);
    throw error;
  }
});

// Process MongoDB jobs
connectorQueues.mongo.process(async (job) => {
  const { action, config, runId } = job.data;
  logger.info(`Processing MongoDB job: ${action}`);
  
  try {
    const result = await connectorWorker.executeMongoAction(action, config, runId);
    await updateRunLogs(runId, `MongoDB ${action} completed successfully`);
    return result;
  } catch (error) {
    logger.error(`MongoDB job failed:`, error);
    await updateRunLogs(runId, `MongoDB ${action} failed: ${error.message}`);
    throw error;
  }
});

// Process Snowflake jobs (mock)
connectorQueues.snowflake.process(async (job) => {
  const { action, config, runId } = job.data;
  logger.info(`Processing Snowflake job: ${action}`);
  
  try {
    const result = await connectorWorker.executeSnowflakeAction(action, config, runId);
    await updateRunLogs(runId, `Snowflake ${action} completed successfully`);
    return result;
  } catch (error) {
    logger.error(`Snowflake job failed:`, error);
    await updateRunLogs(runId, `Snowflake ${action} failed: ${error.message}`);
    throw error;
  }
});

// Process Databricks jobs (mock)
connectorQueues.databricks.process(async (job) => {
  const { action, config, runId } = job.data;
  logger.info(`Processing Databricks job: ${action}`);
  
  try {
    const result = await connectorWorker.executeDatabricksAction(action, config, runId);
    await updateRunLogs(runId, `Databricks ${action} completed successfully`);
    return result;
  } catch (error) {
    logger.error(`Databricks job failed:`, error);
    await updateRunLogs(runId, `Databricks ${action} failed: ${error.message}`);
    throw error;
  }
});

// Process Airflow jobs
connectorQueues.airflow.process(async (job) => {
  const { action, config, runId } = job.data;
  logger.info(`Processing Airflow job: ${action}`);
  
  try {
    const result = await connectorWorker.executeAirflowAction(action, config, runId);
    await updateRunLogs(runId, `Airflow ${action} completed successfully`);
    return result;
  } catch (error) {
    logger.error(`Airflow job failed:`, error);
    await updateRunLogs(runId, `Airflow ${action} failed: ${error.message}`);
    throw error;
  }
});

// Handle job events for all queues
Object.values(connectorQueues).forEach((queue) => {
  queue.on('completed', (job, result) => {
    logger.info(`Job ${job.id} completed:`, result);
  });

  queue.on('failed', (job, error) => {
    logger.error(`Job ${job.id} failed:`, error);
  });

  queue.on('stalled', (job) => {
    logger.warn(`Job ${job.id} stalled`);
  });
});

async function updateRunLogs(runId: string, message: string) {
  try {
    // In a real implementation, this would update the run logs in the database
    // and emit WebSocket events
    logger.info(`Run ${runId}: ${message}`);
  } catch (error) {
    logger.error('Failed to update run logs:', error);
  }
}

// Graceful shutdown
async function shutdown() {
  logger.info('Shutting down workers...');
  
  // Close all queues
  await Promise.all(
    Object.values(connectorQueues).map(queue => queue.close())
  );
  
  // Close Redis connection
  redis.disconnect();
  
  // Close Prisma connection
  await prisma.$disconnect();
  
  logger.info('Workers shut down gracefully');
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

logger.info('FORGE Workers started');

// Keep the process alive
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection at:', promise, 'reason:', reason);
});
