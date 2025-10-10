export const FORGE_EVENTS = {
  // Job events
  JOB_CREATED: 'job.created',
  JOB_STARTED: 'job.started',
  JOB_COMPLETED: 'job.completed',
  JOB_FAILED: 'job.failed',
  JOB_CANCELLED: 'job.cancelled',
  
  // Run events
  RUN_STARTED: 'run.started',
  RUN_PROGRESS: 'run.progress',
  RUN_COMPLETED: 'run.completed',
  RUN_FAILED: 'run.failed',
  
  // Approval events
  APPROVAL_REQUIRED: 'approval.required',
  APPROVAL_GRANTED: 'approval.granted',
  APPROVAL_REJECTED: 'approval.rejected',
  APPROVAL_EXPIRED: 'approval.expired',
  
  // System events
  ANOMALY_DETECTED: 'anomaly.detected',
  QUOTA_EXCEEDED: 'quota.exceeded',
  POLICY_VIOLATION: 'policy.violation',
  
  // Lineage events
  LINEAGE_UPDATED: 'lineage.updated',
  DATASET_CREATED: 'dataset.created',
  DATASET_MODIFIED: 'dataset.modified',
  
  // User events
  USER_LOGIN: 'user.login',
  USER_LOGOUT: 'user.logout',
  USER_PERMISSION_DENIED: 'user.permission_denied',
  
  // Audit events
  AUDIT_LOG: 'audit.log'
} as const;

export type ForgeEvent = typeof FORGE_EVENTS[keyof typeof FORGE_EVENTS];

export interface BaseEvent {
  id: string;
  type: ForgeEvent;
  timestamp: string;
  tenantId: string;
  userId?: string;
  metadata?: Record<string, any>;
}

export interface JobEvent extends BaseEvent {
  type: 'job.created' | 'job.started' | 'job.completed' | 'job.failed' | 'job.cancelled';
  jobId: string;
  jobName: string;
  jobType: string;
}

export interface RunEvent extends BaseEvent {
  type: 'run.started' | 'run.progress' | 'run.completed' | 'run.failed';
  runId: string;
  jobId: string;
  progress?: number;
  logs?: string[];
}

export interface ApprovalEvent extends BaseEvent {
  type: 'approval.required' | 'approval.granted' | 'approval.rejected' | 'approval.expired';
  approvalId: string;
  runId: string;
  approvalType: string;
  reason?: string;
}

export interface AnomalyEvent extends BaseEvent {
  type: 'anomaly.detected';
  anomalyType: 'volume' | 'freshness' | 'latency' | 'quality';
  severity: 'low' | 'medium' | 'high' | 'critical';
  metrics: Record<string, number>;
  threshold: Record<string, number>;
}

export interface QuotaEvent extends BaseEvent {
  type: 'quota.exceeded';
  quotaType: string;
  limit: number;
  current: number;
  window: string;
}

export interface LineageEvent extends BaseEvent {
  type: 'lineage.updated' | 'dataset.created' | 'dataset.modified';
  datasetId: string;
  datasetName: string;
  changes?: Record<string, any>;
}

export interface UserEvent extends BaseEvent {
  type: 'user.login' | 'user.logout' | 'user.permission_denied';
  userEmail: string;
  userRole: string;
  resource?: string;
  action?: string;
}

export interface AuditEvent extends BaseEvent {
  type: 'audit.log';
  action: string;
  resource: string;
  resourceId?: string;
  details: Record<string, any>;
}

export type ForgeEventData = 
  | JobEvent
  | RunEvent
  | ApprovalEvent
  | AnomalyEvent
  | QuotaEvent
  | LineageEvent
  | UserEvent
  | AuditEvent;
