import { z } from 'zod';

// Event schemas for WebSocket and webhook notifications
export const JobEventSchema = z.object({
  type: z.literal('job.created').or(z.literal('job.updated')).or(z.literal('job.deleted')),
  payload: z.object({
    jobId: z.string(),
    projectId: z.string(),
    tenantId: z.string(),
    job: z.any(), // Full job object
  }),
  timestamp: z.date(),
});

export const RunEventSchema = z.object({
  type: z.literal('run.started').or(z.literal('run.paused')).or(z.literal('run.resumed')).or(z.literal('run.completed')).or(z.literal('run.failed')),
  payload: z.object({
    runId: z.string(),
    jobId: z.string(),
    projectId: z.string(),
    tenantId: z.string(),
    status: z.enum(['PENDING', 'RUNNING', 'PAUSED', 'COMPLETED', 'FAILED', 'CANCELLED']),
    logs?: z.string(),
    artifacts?: z.string(),
  }),
  timestamp: z.date(),
});

export const ApprovalEventSchema = z.object({
  type: z.literal('approval.required').or(z.literal('approval.approved')).or(z.literal('approval.rejected')),
  payload: z.object({
    approvalId: z.string(),
    runId: z.string(),
    jobId: z.string(),
    projectId: z.string(),
    tenantId: z.string(),
    step: z.string(),
    status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
    reason?: z.string(),
    proposedActions: z.any(),
  }),
  timestamp: z.date(),
});

export const CredentialEventSchema = z.object({
  type: z.literal('credential.created').or(z.literal('credential.updated')).or(z.literal('credential.deleted')),
  payload: z.object({
    credentialId: z.string(),
    tenantId: z.string(),
    type: z.enum([
      'SNOWFLAKE',
      'DATABRICKS_SQL',
      'DATABRICKS_JOBS',
      'POSTGRES',
      'MYSQL',
      'MONGO',
      'SUPABASE',
      'AIRFLOW',
    ]),
    name: z.string(),
  }),
  timestamp: z.date(),
});

// Union of all event types
export const ForgeEventSchema = z.union([
  JobEventSchema,
  RunEventSchema,
  ApprovalEventSchema,
  CredentialEventSchema,
]);

export type JobEvent = z.infer<typeof JobEventSchema>;
export type RunEvent = z.infer<typeof RunEventSchema>;
export type ApprovalEvent = z.infer<typeof ApprovalEventSchema>;
export type CredentialEvent = z.infer<typeof CredentialEventSchema>;
export type ForgeEvent = z.infer<typeof ForgeEventSchema>;

// Event emitter interface
export interface EventEmitter {
  emit(event: ForgeEvent): Promise<void>;
  subscribe(eventType: string, callback: (event: ForgeEvent) => void): void;
  unsubscribe(eventType: string, callback: (event: ForgeEvent) => void): void;
}
