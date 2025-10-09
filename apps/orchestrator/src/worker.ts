/**
 * FORGE Orchestrator Worker
 * Handles job execution via Temporal.io or BullMQ fallback
 */

import { Worker } from 'temporalio';
import { Connection } from '@temporalio/client';
import { PrismaClient } from '@prisma/client';
import axios from 'axios';
import { logger } from './utils/logger';
import { JobWorkflow, JobActivities } from './workflows/job-workflow';

const prisma = new PrismaClient();
const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:8000';

async function runTemporalWorker() {
  logger.info('Starting Temporal worker...');
  
  const connection = await Connection.connect({
    address: process.env.TEMPORAL_ADDRESS || 'localhost:7233',
  });

  const worker = await Worker.create({
    connection,
    namespace: process.env.TEMPORAL_NAMESPACE || 'default',
    taskQueue: 'forge-jobs',
    workflowsPath: require.resolve('./workflows/job-workflow'),
    activities: {
      ...JobActivities,
    },
  });

  logger.info('Temporal worker started');
  await worker.run();
}

async function runBullMQWorker() {
  logger.info('Starting BullMQ worker...');
  
  const Queue = require('bull');
  const Redis = require('ioredis');
  
  const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
  const jobQueue = new Queue('forge-jobs', {
    redis: {
      host: 'localhost',
      port: 6379,
    },
  });

  // Process jobs
  jobQueue.process(async (job: any) => {
    const { jobId, runId, tenantId, projectId, prompt, jobType, safeMode } = job.data;
    
    logger.info(`Processing job ${jobId} with BullMQ`);
    
    try {
      // Update run status to running
      await updateRunStatus(runId, 'RUNNING', 'Execution started');
      
      // Call AI agent to generate plan
      const plan = await callAIAgent(prompt, { tenantId, projectId, safeMode });
      
      // Check if approval is required
      if (safeMode && plan.requires_approval) {
        await updateRunStatus(runId, 'PAUSED', 'Waiting for approval');
        await requestApproval(runId, plan);
        return { status: 'paused', plan };
      }
      
      // Execute the plan
      await executePlan(runId, plan);
      
      await updateRunStatus(runId, 'COMPLETED', 'Execution completed successfully');
      
      return { status: 'completed', plan };
    } catch (error) {
      logger.error(`Job ${jobId} failed:`, error);
      await updateRunStatus(runId, 'FAILED', `Execution failed: ${error.message}`);
      throw error;
    }
  });

  // Handle job events
  jobQueue.on('completed', (job: any, result: any) => {
    logger.info(`Job ${job.id} completed:`, result);
  });

  jobQueue.on('failed', (job: any, error: any) => {
    logger.error(`Job ${job.id} failed:`, error);
  });

  logger.info('BullMQ worker started');
}

async function updateRunStatus(runId: string, status: string, message: string) {
  try {
    await axios.patch(`${API_BASE_URL}/api/v1/runs/${runId}`, {
      status,
      message,
    });
  } catch (error) {
    logger.error('Failed to update run status:', error);
  }
}

async function callAIAgent(prompt: string, context: any) {
  try {
    const response = await axios.post(`${API_BASE_URL.replace('8000', '8001')}/plan`, {
      prompt,
      context,
    });
    return response.data;
  } catch (error) {
    logger.error('Failed to call AI agent:', error);
    throw error;
  }
}

async function requestApproval(runId: string, plan: any) {
  try {
    // Create approval request in database
    await prisma.approval.create({
      data: {
        runId,
        step: 'plan_execution',
        status: 'PENDING',
        proposedActionsJson: plan.proposed_actions,
      },
    });
    
    // Emit WebSocket event
    await axios.post(`${API_BASE_URL}/api/v1/events`, {
      type: 'approval.required',
      payload: {
        runId,
        plan,
      },
    });
  } catch (error) {
    logger.error('Failed to request approval:', error);
  }
}

async function executePlan(runId: string, plan: any) {
  // Mock execution for demo
  logger.info(`Executing plan for run ${runId}`);
  
  for (const action of plan.actions) {
    logger.info(`Executing action: ${action.type}`);
    
    // Simulate action execution
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Update progress
    await updateRunStatus(runId, 'RUNNING', `Executing ${action.type}...`);
  }
}

async function main() {
  const runner = process.env.FORGE_RUNNER || 'temporal';
  
  try {
    if (runner === 'temporal') {
      await runTemporalWorker();
    } else {
      await runBullMQWorker();
    }
  } catch (error) {
    logger.error('Worker failed:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('Received SIGTERM, shutting down gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('Received SIGINT, shutting down gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

main().catch((error) => {
  logger.error('Worker startup failed:', error);
  process.exit(1);
});
