/**
 * Temporal Workflows - Orchestrate job execution
 */

import { proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities';

const { executeJob, validatePlan, notifyCompletion } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 minutes',
});

export async function jobExecutionWorkflow(jobId: string): Promise<{ success: boolean }> {
  // Validate plan
  const validation = await validatePlan(jobId);
  
  if (!validation.valid) {
    throw new Error('Plan validation failed');
  }

  // Execute job
  const result = await executeJob(jobId);

  // Notify completion
  await notifyCompletion(jobId);

  return result;
}

