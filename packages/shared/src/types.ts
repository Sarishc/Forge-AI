import { z } from 'zod';

// Base types
export const TenantSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  plan: z.enum(['free', 'pro', 'enterprise']),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const UserSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  email: z.string().email(),
  name: z.string(),
  role: z.enum(['OWNER', 'ADMIN', 'OPERATOR', 'VIEWER']),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const ProjectSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  name: z.string(),
  env: z.enum(['DEV', 'STAGING', 'PROD']),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CredentialSchema = z.object({
  id: z.string(),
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
  vaultRef: z.string(),
  scopes: z.array(z.string()),
  createdBy: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const JobSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  type: z.enum([
    'PIPELINE_CREATE',
    'PIPELINE_EDIT',
    'MIGRATION',
    'BACKFILL',
    'DQ_CHECK',
    'DEBUG',
    'ADHOC',
  ]),
  title: z.string(),
  prompt: z.string(),
  createdBy: z.string(),
  status: z.enum(['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED']),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const RunSchema = z.object({
  id: z.string(),
  jobId: z.string(),
  status: z.enum(['PENDING', 'RUNNING', 'PAUSED', 'COMPLETED', 'FAILED', 'CANCELLED']),
  startedAt: z.date().nullable(),
  endedAt: z.date().nullable(),
  planJson: z.any().nullable(),
  diffText: z.string().nullable(),
  logsRef: z.string().nullable(),
  artifactsRef: z.string().nullable(),
  safeMode: z.boolean(),
  riskLevel: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const ApprovalSchema = z.object({
  id: z.string(),
  runId: z.string(),
  step: z.string(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
  approverId: z.string().nullable(),
  reason: z.string().nullable(),
  proposedActionsJson: z.any(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Task Plan types (from Python agent)
export const ActionSchema = z.object({
  type: z.enum([
    'MIGRATION_EXPAND_CONTRACT',
    'BACKFILL_CHUNKED',
    'PIPELINE_CREATE_OR_EDIT',
    'DQ_CHECKS',
    'DEBUG_FIX',
  ]),
  config: z.any(),
  requiresApproval: z.boolean(),
});

export const TaskPlanSchema = z.object({
  summary: z.string(),
  actions: z.array(ActionSchema),
  riskLevel: z.enum(['low', 'medium', 'high']),
  requiresApproval: z.boolean(),
  proposedActions: z.array(z.any()),
});

// API Request/Response types
export const CreateJobRequestSchema = z.object({
  projectId: z.string(),
  type: z.enum([
    'PIPELINE_CREATE',
    'PIPELINE_EDIT',
    'MIGRATION',
    'BACKFILL',
    'DQ_CHECK',
    'DEBUG',
    'ADHOC',
  ]),
  prompt: z.string(),
  safeMode: z.boolean().optional().default(true),
});

export const CreateCredentialRequestSchema = z.object({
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
  vaultRef: z.string(),
  scopes: z.array(z.string()).default([]),
});

export const LoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const LoginResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: UserSchema,
  tenant: TenantSchema,
});

export const ApprovalRequestSchema = z.object({
  approvalId: z.string(),
  status: z.enum(['APPROVED', 'REJECTED']),
  reason: z.string().optional(),
});

// WebSocket event types
export const WebSocketEventSchema = z.object({
  type: z.string(),
  payload: z.any(),
  timestamp: z.date(),
});

// Type exports
export type Tenant = z.infer<typeof TenantSchema>;
export type User = z.infer<typeof UserSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type Credential = z.infer<typeof CredentialSchema>;
export type Job = z.infer<typeof JobSchema>;
export type Run = z.infer<typeof RunSchema>;
export type Approval = z.infer<typeof ApprovalSchema>;
export type Action = z.infer<typeof ActionSchema>;
export type TaskPlan = z.infer<typeof TaskPlanSchema>;
export type CreateJobRequest = z.infer<typeof CreateJobRequestSchema>;
export type CreateCredentialRequest = z.infer<typeof CreateCredentialRequestSchema>;
export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type LoginResponse = z.infer<typeof LoginResponseSchema>;
export type ApprovalRequest = z.infer<typeof ApprovalRequestSchema>;
export type WebSocketEvent = z.infer<typeof WebSocketEventSchema>;
