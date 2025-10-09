// API Constants
export const API_VERSION = 'v1';
export const API_BASE_URL = `/api/${API_VERSION}`;

// JWT Constants
export const JWT_ACCESS_EXPIRY = '15m';
export const JWT_REFRESH_EXPIRY = '7d';

// Role Permissions
export const ROLE_PERMISSIONS = {
  OWNER: [
    'tenant:read',
    'tenant:write',
    'user:read',
    'user:write',
    'project:read',
    'project:write',
    'credential:read',
    'credential:write',
    'job:read',
    'job:write',
    'run:read',
    'run:write',
    'approval:read',
    'approval:write',
    'policy:read',
    'policy:write',
    'audit:read',
  ],
  ADMIN: [
    'tenant:read',
    'user:read',
    'user:write',
    'project:read',
    'project:write',
    'credential:read',
    'credential:write',
    'job:read',
    'job:write',
    'run:read',
    'run:write',
    'approval:read',
    'approval:write',
    'policy:read',
    'policy:write',
    'audit:read',
  ],
  OPERATOR: [
    'project:read',
    'credential:read',
    'job:read',
    'job:write',
    'run:read',
    'run:write',
    'approval:read',
    'audit:read',
  ],
  VIEWER: [
    'project:read',
    'credential:read',
    'job:read',
    'run:read',
    'approval:read',
    'audit:read',
  ],
} as const;

// Event Types
export const EVENT_TYPES = {
  JOB_CREATED: 'job.created',
  JOB_UPDATED: 'job.updated',
  JOB_DELETED: 'job.deleted',
  RUN_STARTED: 'run.started',
  RUN_PAUSED: 'run.paused',
  RUN_RESUMED: 'run.resumed',
  RUN_COMPLETED: 'run.completed',
  RUN_FAILED: 'run.failed',
  APPROVAL_REQUIRED: 'approval.required',
  APPROVAL_APPROVED: 'approval.approved',
  APPROVAL_REJECTED: 'approval.rejected',
  CREDENTIAL_CREATED: 'credential.created',
  CREDENTIAL_UPDATED: 'credential.updated',
  CREDENTIAL_DELETED: 'credential.deleted',
} as const;

// Connector Types
export const CONNECTOR_TYPES = {
  SNOWFLAKE: 'snowflake',
  DATABRICKS_SQL: 'databricks_sql',
  DATABRICKS_JOBS: 'databricks_jobs',
  POSTGRES: 'postgres',
  MYSQL: 'mysql',
  MONGO: 'mongo',
  SUPABASE: 'supabase',
  AIRFLOW: 'airflow',
} as const;

// Job Types
export const JOB_TYPES = {
  PIPELINE_CREATE: 'pipeline_create',
  PIPELINE_EDIT: 'pipeline_edit',
  MIGRATION: 'migration',
  BACKFILL: 'backfill',
  DQ_CHECK: 'dq_check',
  DEBUG: 'debug',
  ADHOC: 'adhoc',
} as const;

// Risk Levels
export const RISK_LEVELS = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
} as const;

// Default Policies
export const DEFAULT_SAFE_MODE_POLICY = {
  ddl: 'require',
  terminal: 'forbid',
  backfillRowThreshold: 100000,
  externalConnections: 'require',
} as const;

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
} as const;
