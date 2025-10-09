/**
 * TypeScript types for FORGE SDK
 */

export interface Job {
  id: string;
  projectId: string;
  type: 'PIPELINE_CREATE' | 'PIPELINE_EDIT' | 'MIGRATION' | 'BACKFILL' | 'DQ_CHECK' | 'DEBUG' | 'ADHOC';
  title: string;
  prompt: string;
  createdBy: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
}

export interface Run {
  id: string;
  jobId: string;
  status: 'PENDING' | 'RUNNING' | 'PAUSED' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  startedAt?: string;
  endedAt?: string;
  planJson?: any;
  diffText?: string;
  logsRef?: string;
  artifactsRef?: string;
  safeMode: boolean;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  tenantId: string;
  name: string;
  env: 'DEV' | 'STAGING' | 'PROD';
  createdAt: string;
  updatedAt: string;
}

export interface Credential {
  id: string;
  tenantId: string;
  type: 'SNOWFLAKE' | 'DATABRICKS_SQL' | 'DATABRICKS_JOBS' | 'POSTGRES' | 'MYSQL' | 'MONGO' | 'SUPABASE' | 'AIRFLOW';
  name: string;
  vaultRef: string;
  scopes: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateJobRequest {
  projectId: string;
  type: 'PIPELINE_CREATE' | 'PIPELINE_EDIT' | 'MIGRATION' | 'BACKFILL' | 'DQ_CHECK' | 'DEBUG' | 'ADHOC';
  prompt: string;
  safeMode?: boolean;
}

export interface CreateCredentialRequest {
  type: 'SNOWFLAKE' | 'DATABRICKS_SQL' | 'DATABRICKS_JOBS' | 'POSTGRES' | 'MYSQL' | 'MONGO' | 'SUPABASE' | 'AIRFLOW';
  name: string;
  vaultRef: string;
  scopes?: string[];
}

export interface JobOptions {
  timeout?: number;
  retries?: number;
  priority?: 'LOW' | 'NORMAL' | 'HIGH';
}

export interface ForgeEvent {
  type: string;
  payload: any;
  timestamp: string;
}

export type EventCallback = (event: ForgeEvent) => void;
