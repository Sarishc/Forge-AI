import { z } from 'zod'

// Job schemas
export const JobTypeSchema = z.enum([
  'PIPELINE_CREATE_OR_EDIT',
  'DQ_CHECKS',
  'BACKFILL_CHUNKED',
  'ENVIRONMENT_PROMOTION',
  'MIGRATION',
])

export const JobStatusSchema = z.enum([
  'pending',
  'planning',
  'running',
  'completed',
  'failed',
  'approval_required',
])

export const JobSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  type: JobTypeSchema,
  status: JobStatusSchema,
  prompt: z.string().optional(),
  projectId: z.string(),
  tenantId: z.string(),
  userId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  metadata: z.record(z.any()).optional(),
})

export type Job = z.infer<typeof JobSchema>
export type JobType = z.infer<typeof JobTypeSchema>
export type JobStatus = z.infer<typeof JobStatusSchema>

// Run schemas
export const RunStatusSchema = z.enum([
  'pending',
  'running',
  'completed',
  'failed',
  'approval_required',
  'approved',
  'rejected',
])

export const RunSchema = z.object({
  id: z.string(),
  jobId: z.string(),
  status: RunStatusSchema,
  startedAt: z.string().optional(),
  completedAt: z.string().optional(),
  duration: z.number().optional(),
  logs: z.array(z.string()).optional(),
  plan: z.string().optional(),
  diff: z.string().optional(),
  artifacts: z.array(z.string()).optional(),
  approvalRequired: z.boolean().optional(),
  riskLevel: z.enum(['low', 'medium', 'high']).optional(),
  metadata: z.record(z.any()).optional(),
})

export type Run = z.infer<typeof RunSchema>
export type RunStatus = z.infer<typeof RunStatusSchema>

// Approval schemas
export const ApprovalSchema = z.object({
  id: z.string(),
  runId: z.string(),
  jobId: z.string(),
  status: z.enum(['pending', 'approved', 'rejected']),
  riskLevel: z.enum(['low', 'medium', 'high']),
  summary: z.string(),
  proposedActions: z.array(z.string()),
  impactedResources: z.array(z.string()),
  estimatedRowImpact: z.number().optional(),
  requestedAt: z.string(),
  respondedAt: z.string().optional(),
  respondedBy: z.string().optional(),
  notes: z.string().optional(),
})

export type Approval = z.infer<typeof ApprovalSchema>

// Credential schemas
export const CredentialTypeSchema = z.enum([
  'POSTGRES',
  'MYSQL',
  'MONGODB',
  'SNOWFLAKE',
  'BIGQUERY',
  'REDSHIFT',
  'DATABRICKS',
  'AIRFLOW',
])

export const CredentialSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: CredentialTypeSchema,
  config: z.record(z.any()),
  projectId: z.string(),
  tenantId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type Credential = z.infer<typeof CredentialSchema>
export type CredentialType = z.infer<typeof CredentialTypeSchema>

// Project schemas
export const ProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  tenantId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type Project = z.infer<typeof ProjectSchema>

// Event schemas (WebSocket)
export const EventTypeSchema = z.enum([
  'job.updated',
  'run.started',
  'run.completed',
  'run.failed',
  'run.logs',
  'approval.requested',
  'approval.responded',
])

export const EventSchema = z.object({
  type: EventTypeSchema,
  payload: z.record(z.any()),
  timestamp: z.string(),
})

export type Event = z.infer<typeof EventSchema>
export type EventType = z.infer<typeof EventTypeSchema>

// Policy schemas
export const PolicyCategorySchema = z.enum([
  'ddl',
  'large_backfill',
  'terminal_operation',
  'data_deletion',
])

export const PolicySchema = z.object({
  category: PolicyCategorySchema,
  enabled: z.boolean(),
  threshold: z.number().optional(),
})

export type Policy = z.infer<typeof PolicySchema>
export type PolicyCategory = z.infer<typeof PolicyCategorySchema>

