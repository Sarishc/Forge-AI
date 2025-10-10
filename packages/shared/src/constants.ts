export const FORGE_CONSTANTS = {
  // API endpoints
  API_PREFIX: '/v1',
  WS_PREFIX: '/v1/ws',
  
  // Authentication
  JWT_COOKIE_NAME: 'forge-token',
  REFRESH_COOKIE_NAME: 'forge-refresh',
  
  // Pagination
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  
  // Rate limiting
  RATE_LIMIT_WINDOW: 15 * 60 * 1000, // 15 minutes
  RATE_LIMIT_MAX: 100,
  
  // Job limits
  MAX_JOB_DURATION: 24 * 60 * 60 * 1000, // 24 hours
  MAX_CONCURRENT_JOBS: 10,
  
  // Memory/Vector store
  VECTOR_DIMENSION: 1536,
  MEMORY_SEARCH_LIMIT: 50,
  
  // Quotas
  DEFAULT_QUOTAS: {
    concurrency: 5,
    tokens_per_hour: 10000,
    cost_per_day: 100
  },
  
  // Retry policies
  DEFAULT_RETRY_POLICY: {
    max_attempts: 3,
    backoff_multiplier: 2,
    max_delay: 60000
  },
  
  // File uploads
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_FILE_TYPES: ['.sql', '.py', '.yaml', '.json', '.csv'],
  
  // WebSocket
  WS_HEARTBEAT_INTERVAL: 30000, // 30 seconds
  WS_CONNECTION_TIMEOUT: 60000, // 1 minute
  
  // Lineage
  LINEAGE_RETENTION_DAYS: 90,
  
  // Audit
  AUDIT_RETENTION_DAYS: 365,
  
  // Notifications
  NOTIFICATION_BATCH_SIZE: 100,
  NOTIFICATION_RETRY_ATTEMPTS: 3
} as const;

export const CONNECTOR_TYPES = [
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
] as const;

export const JOB_TYPES = [
  'MIGRATION_EXPAND_CONTRACT',
  'BACKFILL_CHUNKED',
  'PIPELINE_CREATE_OR_EDIT',
  'DQ_CHECKS',
  'DEBUG_FIX',
  'CDC_INGEST'
] as const;

export const USER_ROLES = [
  'Owner',
  'Admin',
  'Operator',
  'Viewer'
] as const;

export const RISK_LEVELS = [
  'low',
  'medium',
  'high'
] as const;

export const APPROVAL_TYPES = [
  'SafeMode',
  'Policy',
  'Manual'
] as const;

export const NOTIFICATION_CHANNELS = [
  'slack',
  'email',
  'webhook'
] as const;

export const QUOTA_WINDOWS = [
  'hour',
  'day',
  'month'
] as const;
