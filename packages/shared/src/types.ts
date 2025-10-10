export type UserRole = 'Owner' | 'Admin' | 'Operator' | 'Viewer';
export type ConnectorType = 
  | 'SNOWFLAKE'
  | 'DATABRICKS_SQL'
  | 'DATABRICKS_JOBS'
  | 'POSTGRES'
  | 'MYSQL'
  | 'MONGODB'
  | 'SUPABASE'
  | 'AIRFLOW'
  | 'DEBEZIUM'
  | 'AIRBYTE';

export type JobType = 
  | 'MIGRATION_EXPAND_CONTRACT'
  | 'BACKFILL_CHUNKED'
  | 'PIPELINE_CREATE_OR_EDIT'
  | 'DQ_CHECKS'
  | 'DEBUG_FIX'
  | 'CDC_INGEST';

export type JobStatus = 
  | 'Pending'
  | 'Planning'
  | 'WaitingApproval'
  | 'Running'
  | 'Completed'
  | 'Failed'
  | 'Cancelled';

export type RunStatus = 
  | 'Pending'
  | 'Running'
  | 'Completed'
  | 'Failed'
  | 'Cancelled';

export type ApprovalStatus = 
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Expired';

export type ApprovalType = 
  | 'SafeMode'
  | 'Policy'
  | 'Manual';

export type EventType = 
  | 'JobCreated'
  | 'JobStarted'
  | 'JobCompleted'
  | 'JobFailed'
  | 'ApprovalRequired'
  | 'ApprovalGranted'
  | 'ApprovalRejected'
  | 'AnomalyDetected'
  | 'QuotaExceeded';

export interface TaskPlan {
  summary: string;
  actions: Action[];
  risk_level: 'low' | 'medium' | 'high';
  requires_approval: boolean;
  proposed_actions: ProposedAction[];
  estimated_duration?: number;
  estimated_cost?: number;
  dependencies?: string[];
}

export interface Action {
  id: string;
  type: JobType;
  description: string;
  config: Record<string, any>;
  dependencies?: string[];
  retry_policy?: RetryPolicy;
}

export interface ProposedAction {
  id: string;
  type: string;
  description: string;
  sql?: string;
  ddl?: string;
  dag?: string;
  impact_estimate: {
    rows_affected?: number;
    tables_affected?: string[];
    downtime?: number;
  };
}

export interface RetryPolicy {
  max_attempts: number;
  backoff_multiplier: number;
  max_delay: number;
}

export interface MemoryItem {
  id: string;
  kind: 'schema' | 'run' | 'error' | 'fix' | 'dq_rule';
  content: string;
  metadata: Record<string, any>;
  embedding?: number[];
}

export interface LineageEvent {
  eventType: string;
  eventTime: string;
  run: {
    runId: string;
    facets: Record<string, any>;
  };
  job: {
    namespace: string;
    name: string;
    facets: Record<string, any>;
  };
  inputs?: Array<{
    namespace: string;
    name: string;
    facets: Record<string, any>;
  }>;
  outputs?: Array<{
    namespace: string;
    name: string;
    facets: Record<string, any>;
  }>;
}

export interface Quota {
  key: string;
  limit: number;
  window: 'hour' | 'day' | 'month';
  current_usage?: number;
}

export interface NotificationRule {
  event_type: EventType;
  channels: string[];
  conditions?: Record<string, any>;
}

export interface Policy {
  name: string;
  description: string;
  rules: PolicyRule[];
  conditions: Record<string, any>;
}

export interface PolicyRule {
  action: string;
  resource: string;
  conditions: Record<string, any>;
  requires_approval: boolean;
  approvers?: string[];
}

export interface WebSocketMessage {
  type: EventType;
  data: any;
  timestamp: string;
  tenant_id: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}
