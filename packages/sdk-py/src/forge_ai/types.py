"""
Type definitions for FORGE Python SDK
"""

from typing import List, Optional, Dict, Any
from pydantic import BaseModel
from datetime import datetime


class Job(BaseModel):
    id: str
    projectId: str
    type: str  # PIPELINE_CREATE, PIPELINE_EDIT, MIGRATION, BACKFILL, DQ_CHECK, DEBUG, ADHOC
    title: str
    prompt: str
    createdBy: str
    status: str  # PENDING, RUNNING, COMPLETED, FAILED, CANCELLED
    createdAt: str
    updatedAt: str


class Run(BaseModel):
    id: str
    jobId: str
    status: str  # PENDING, RUNNING, PAUSED, COMPLETED, FAILED, CANCELLED
    startedAt: Optional[str] = None
    endedAt: Optional[str] = None
    planJson: Optional[Dict[str, Any]] = None
    diffText: Optional[str] = None
    logsRef: Optional[str] = None
    artifactsRef: Optional[str] = None
    safeMode: bool = True
    riskLevel: str  # LOW, MEDIUM, HIGH
    createdAt: str
    updatedAt: str


class Project(BaseModel):
    id: str
    tenantId: str
    name: str
    env: str  # DEV, STAGING, PROD
    createdAt: str
    updatedAt: str


class Credential(BaseModel):
    id: str
    tenantId: str
    type: str  # SNOWFLAKE, DATABRICKS_SQL, DATABRICKS_JOBS, POSTGRES, MYSQL, MONGO, SUPABASE, AIRFLOW
    name: str
    vaultRef: str
    scopes: List[str] = []
    createdBy: str
    createdAt: str
    updatedAt: str


class CreateJobRequest(BaseModel):
    projectId: str
    type: str  # PIPELINE_CREATE, PIPELINE_EDIT, MIGRATION, BACKFILL, DQ_CHECK, DEBUG, ADHOC
    prompt: str
    safeMode: bool = True


class CreateCredentialRequest(BaseModel):
    type: str  # SNOWFLAKE, DATABRICKS_SQL, DATABRICKS_JOBS, POSTGRES, MYSQL, MONGO, SUPABASE, AIRFLOW
    name: str
    vaultRef: str
    scopes: List[str] = []


class ForgeEvent(BaseModel):
    type: str
    payload: Dict[str, Any]
    timestamp: str
