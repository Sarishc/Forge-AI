/**
 * Temporal workflow for job execution
 */

import { proxyActivities, log } from '@temporalio/workflow';
import { JobExecutionInput, JobExecutionResult } from './types';

const activities = proxyActivities<typeof JobActivities>({
  startToCloseTimeout: '10 minutes',
});

export async function executeJob(input: JobExecutionInput): Promise<JobExecutionResult> {
  log.info('Starting job execution', { jobId: input.jobId });

  try {
    // Step 1: Generate plan with AI agent
    const plan = await activities.generatePlan(input.prompt, {
      tenantId: input.tenantId,
      projectId: input.projectId,
      safeMode: input.safeMode,
    });

    // Step 2: Validate policies
    const validation = await activities.validatePolicies(plan, input.tenantId);

    // Step 3: Check if approval is required
    if (validation.requiresApproval) {
      log.info('Job requires approval, pausing execution');
      
      // Request approval
      const approval = await activities.requestApproval(input.runId, plan);
      
      if (!approval.approved) {
        return {
          success: false,
          message: 'Job rejected during approval',
          plan,
        };
      }
    }

    // Step 4: Execute the plan
    const executionResult = await activities.executePlan(input.runId, plan);

    if (!executionResult.success) {
      return {
        success: false,
        message: executionResult.message,
        plan,
      };
    }

    // Step 5: Finalize
    await activities.finalizeExecution(input.runId, executionResult);

    log.info('Job execution completed successfully', { jobId: input.jobId });

    return {
      success: true,
      message: 'Job executed successfully',
      plan,
      result: executionResult,
    };
  } catch (error) {
    log.error('Job execution failed', { jobId: input.jobId, error: error.message });
    
    await activities.handleFailure(input.runId, error);
    
    return {
      success: false,
      message: `Job execution failed: ${error.message}`,
    };
  }
}

// Activities (external functions that can be called from workflows)
export const JobActivities = {
  async generatePlan(prompt: string, context: any) {
    // Call AI agent to generate plan
    const axios = require('axios');
    const response = await axios.post('http://agent:8001/plan', {
      prompt,
      context,
    });
    return response.data;
  },

  async validatePolicies(plan: any, tenantId: string) {
    // Validate against tenant policies
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    
    const policies = await prisma.policy.findMany({
      where: { tenantId },
    });
    
    // Check if any actions require approval
    const requiresApproval = plan.actions.some((action: any) => 
      action.requires_approval || action.type.includes('DDL')
    );
    
    await prisma.$disconnect();
    
    return { requiresApproval };
  },

  async requestApproval(runId: string, plan: any) {
    // Create approval request and wait for response
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    
    const approval = await prisma.approval.create({
      data: {
        runId,
        step: 'plan_execution',
        status: 'PENDING',
        proposedActionsJson: plan,
      },
    });
    
    // In a real implementation, this would use Temporal's waitForCondition
    // For demo purposes, we'll simulate approval
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Simulate approval
    await prisma.approval.update({
      where: { id: approval.id },
      data: { status: 'APPROVED' },
    });
    
    await prisma.$disconnect();
    
    return { approved: true, approvalId: approval.id };
  },

  async executePlan(runId: string, plan: any) {
    // Execute each action in the plan
    for (const action of plan.actions) {
      await this.executeAction(action, runId);
    }
    
    return { success: true, message: 'Plan executed successfully' };
  },

  async executeAction(action: any, runId: string) {
    // Mock action execution
    console.log(`Executing action: ${action.type}`);
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { success: true };
  },

  async finalizeExecution(runId: string, result: any) {
    // Update final status and generate artifacts
    console.log(`Finalizing execution for run ${runId}`);
    return { success: true };
  },

  async handleFailure(runId: string, error: any) {
    // Handle execution failure
    console.log(`Handling failure for run ${runId}:`, error.message);
    return { success: false, error: error.message };
  },
};

// Types
export interface JobExecutionInput {
  jobId: string;
  runId: string;
  tenantId: string;
  projectId: string;
  prompt: string;
  safeMode: boolean;
}

export interface JobExecutionResult {
  success: boolean;
  message: string;
  plan?: any;
  result?: any;
}
