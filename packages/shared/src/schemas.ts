import { z } from 'zod';

// User schemas
export const UserRoleSchema = z.enum(['Owner', 'Admin', 'Operator', 'Viewer']);
export const ConnectorTypeSchema = z.enum([
  'SNOWFLAKE',
  'DATABRICKS_SQL',
  'DATABRICKS_JOBS',
  'POSTGRES',
  'MYSQL',
  'MONGODB',
  'SUPABASE',
  'AIRFLOW',
  'DEBEZIUM',
  'AIRBYTE'
]);

export const JobTypeSchema = z.enum([
  'MIGRATION_EXPAND_CONTRACT',
  'BACKFILL_CHUNKED',
  'PIPELINE_CREATE_OR_EDIT',
  'DQ_CHECKS',
  'DEBUG_FIX',
  'CDC_INGEST'
]);

export const JobStatusSchema = z.enum([
  'Pending',
  'Planning',
  'WaitingApproval',
  'Running',
  'Completed',
  'Failed',
  'Cancelled'
]);

export const RunStatusSchema = z.enum([
  'Pending',
  'Running',
  'Completed',
  'Failed',
  'Cancelled'
]);

export const ApprovalStatusSchema = z.enum([
  'Pending',
  'Approved',
  'Rejected',
  'Expired'
]);

export const ApprovalTypeSchema = z.enum([
  'SafeMode',
  'Policy',
  'Manual'
]);

export const EventTypeSchema = z.enum([
  'JobCreated',
  'JobStarted',
  'JobCompleted',
  'JobFailed',
  'ApprovalRequired',
  'ApprovalGranted',
  'ApprovalRejected',
  'AnomalyDetected',
  'QuotaExceeded'
]);

// Core schemas
export const TaskPlanSchema = z.object({
  summary: z.string(),
  actions: z.array(z.object({
    id: z.string(),
    type: JobTypeSchema,
    description: z.string(),
    config: z.record(z.any()),
    dependencies: z.array(z.string()).optional(),
    retry_policy: z.object({
      max_attempts: z.number(),
      backoff_multiplier: z.number(),
      max_delay: z.number()
    }).optional()
  })),
  risk_level: z.enum(['low', 'medium', 'high']),
  requires_approval: z.boolean(),
  proposed_actions: z.array(z.object({
    id: z.string(),
    type: z.string(),
    description: z.string(),
    sql: z.string().optional(),
    ddl: z.string().optional(),
    dag: z.string().optional(),
    impact_estimate: z.object({
      rows_affected: z.number().optional(),
      tables_affected: z.array(z.string()).optional(),
      downtime: z.number().optional()
    })
  })),
  estimated_duration: z.number().optional(),
  estimated_cost: z.number().optional(),
  dependencies: z.array(z.string()).optional()
});

export const CreateJobSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  type: JobTypeSchema,
  prompt: z.string().min(1),
  projectId: z.string(),
  safeMode: z.boolean().default(true)
});

export const CreateCredentialSchema = z.object({
  name: z.string().min(1).max(255),
  type: ConnectorTypeSchema,
  vaultRef: z.string().min(1),
  config: z.record(z.any()).optional(),
  projectId: z.string().optional()
});

export const CreateProjectSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional()
});

export const CreateTenantSchema = z.object({
  name: z.string().min(1).max(255),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/)
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export const ApprovalSchema = z.object({
  approvalId: z.string(),
  action: z.enum(['approve', 'reject']),
  reason: z.string().optional()
});

export const PolicySchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  rules: z.array(z.object({
    action: z.string(),
    resource: z.string(),
    conditions: z.record(z.any()),
    requires_approval: z.boolean(),
    approvers: z.array(z.string()).optional()
  })),
  conditions: z.record(z.any()).optional()
});

export const QuotaSchema = z.object({
  key: z.string(),
  limit: z.number().positive(),
  window: z.enum(['hour', 'day', 'month'])
});

export const NotificationRuleSchema = z.object({
  event_type: EventTypeSchema,
  channels: z.array(z.string()),
  conditions: z.record(z.any()).optional()
});

export const MemorySearchSchema = z.object({
  query: z.string().min(1),
  projectId: z.string().optional(),
  kind: z.enum(['schema', 'run', 'error', 'fix', 'dq_rule']).optional(),
  limit: z.number().positive().default(10)
});

// WebSocket message schemas
export const WebSocketMessageSchema = z.object({
  type: EventTypeSchema,
  data: z.any(),
  timestamp: z.string(),
  tenant_id: z.string()
});

// API response schemas
export const ApiResponseSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  error: z.string().optional(),
  message: z.string().optional()
});

export const PaginatedResponseSchema = ApiResponseSchema.extend({
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    pages: z.number()
  })
});

// Type exports
export type TaskPlan = z.infer<typeof TaskPlanSchema>;
export type CreateJob = z.infer<typeof CreateJobSchema>;
export type CreateCredential = z.infer<typeof CreateCredentialSchema>;
export type CreateProject = z.infer<typeof CreateProjectSchema>;
export type CreateTenant = z.infer<typeof CreateTenantSchema>;
export type Login = z.infer<typeof LoginSchema>;
export type Approval = z.infer<typeof ApprovalSchema>;
export type Policy = z.infer<typeof PolicySchema>;
export type Quota = z.infer<typeof QuotaSchema>;
export type NotificationRule = z.infer<typeof NotificationRuleSchema>;
export type MemorySearch = z.infer<typeof MemorySearchSchema>;
export type WebSocketMessage = z.infer<typeof WebSocketMessageSchema>;
export type ApiResponse<T = any> = z.infer<typeof ApiResponseSchema> & { data?: T };
export type PaginatedResponse<T> = z.infer<typeof PaginatedResponseSchema> & { data?: T[] };
