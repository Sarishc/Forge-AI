"""
Pydantic models for the FORGE agent system.
"""

from typing import Dict, List, Optional, Any, Literal, Union
from datetime import datetime
from enum import Enum
from pydantic import BaseModel, Field, validator


class JobType(str, Enum):
    """Types of jobs the agent can execute."""
    MIGRATION_EXPAND_CONTRACT = "MIGRATION_EXPAND_CONTRACT"
    BACKFILL_CHUNKED = "BACKFILL_CHUNKED"
    PIPELINE_CREATE_OR_EDIT = "PIPELINE_CREATE_OR_EDIT"
    DQ_CHECKS = "DQ_CHECKS"
    DEBUG_FIX = "DEBUG_FIX"
    CDC_INGEST = "CDC_INGEST"


class RiskLevel(str, Enum):
    """Risk levels for task plans."""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class ApprovalStatus(str, Enum):
    """Approval status for actions."""
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    EXPIRED = "expired"


class RetryPolicy(BaseModel):
    """Retry policy configuration."""
    max_attempts: int = Field(default=3, ge=1, le=10)
    backoff_multiplier: float = Field(default=2.0, ge=1.0, le=10.0)
    max_delay: int = Field(default=60000, ge=1000)  # milliseconds


class ImpactEstimate(BaseModel):
    """Impact estimation for proposed actions."""
    rows_affected: Optional[int] = Field(default=None, ge=0)
    tables_affected: Optional[List[str]] = Field(default_factory=list)
    downtime: Optional[int] = Field(default=None, ge=0)  # seconds


class Action(BaseModel):
    """Individual action within a task plan."""
    id: str = Field(..., description="Unique identifier for the action")
    type: JobType = Field(..., description="Type of action to execute")
    description: str = Field(..., description="Human-readable description")
    config: Dict[str, Any] = Field(default_factory=dict, description="Action configuration")
    dependencies: Optional[List[str]] = Field(default=None, description="Action dependencies")
    retry_policy: Optional[RetryPolicy] = Field(default=None, description="Retry configuration")
    
    @validator('config')
    def validate_config(cls, v):
        """Validate action configuration."""
        if not isinstance(v, dict):
            raise ValueError("Config must be a dictionary")
        return v


class ProposedAction(BaseModel):
    """Proposed action with impact estimates."""
    id: str = Field(..., description="Unique identifier")
    type: str = Field(..., description="Action type")
    description: str = Field(..., description="Action description")
    sql: Optional[str] = Field(default=None, description="SQL to execute")
    ddl: Optional[str] = Field(default=None, description="DDL to execute")
    dag: Optional[str] = Field(default=None, description="DAG definition")
    impact_estimate: ImpactEstimate = Field(..., description="Impact estimation")


class TaskPlan(BaseModel):
    """Complete task plan with actions and metadata."""
    summary: str = Field(..., description="High-level summary of the plan")
    actions: List[Action] = Field(..., description="List of actions to execute")
    risk_level: RiskLevel = Field(..., description="Overall risk level")
    requires_approval: bool = Field(default=False, description="Whether approval is required")
    proposed_actions: List[ProposedAction] = Field(default_factory=list, description="Proposed actions for approval")
    estimated_duration: Optional[int] = Field(default=None, ge=0, description="Estimated duration in seconds")
    estimated_cost: Optional[float] = Field(default=None, ge=0, description="Estimated cost")
    dependencies: Optional[List[str]] = Field(default=None, description="External dependencies")
    
    @validator('actions')
    def validate_actions(cls, v):
        """Validate actions list."""
        if not v:
            raise ValueError("Actions list cannot be empty")
        
        # Check for circular dependencies
        action_ids = {action.id for action in v}
        for action in v:
            if action.dependencies:
                for dep in action.dependencies:
                    if dep not in action_ids:
                        raise ValueError(f"Dependency '{dep}' not found in actions")
        
        return v


class MemoryItem(BaseModel):
    """Memory item for vector storage."""
    id: str = Field(..., description="Unique identifier")
    kind: Literal["schema", "run", "error", "fix", "dq_rule"] = Field(..., description="Memory item type")
    content: str = Field(..., description="Content text")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Metadata")
    embedding: Optional[List[float]] = Field(default=None, description="Vector embedding")
    created_at: datetime = Field(default_factory=datetime.utcnow, description="Creation timestamp")


class ExecutionResult(BaseModel):
    """Result of action execution."""
    action_id: str = Field(..., description="Action identifier")
    status: Literal["success", "failed", "skipped"] = Field(..., description="Execution status")
    output: Optional[Dict[str, Any]] = Field(default=None, description="Execution output")
    error: Optional[str] = Field(default=None, description="Error message if failed")
    duration: Optional[int] = Field(default=None, ge=0, description="Execution duration in milliseconds")
    logs: Optional[List[str]] = Field(default_factory=list, description="Execution logs")


class TaskExecution(BaseModel):
    """Complete task execution with results."""
    task_plan: TaskPlan = Field(..., description="Original task plan")
    results: List[ExecutionResult] = Field(default_factory=list, description="Execution results")
    status: Literal["pending", "running", "completed", "failed", "cancelled"] = Field(default="pending")
    started_at: Optional[datetime] = Field(default=None, description="Start timestamp")
    completed_at: Optional[datetime] = Field(default=None, description="Completion timestamp")
    error: Optional[str] = Field(default=None, description="Error message if failed")
    
    @validator('results')
    def validate_results(cls, v, values):
        """Validate execution results."""
        if 'task_plan' in values:
            action_ids = {action.id for action in values['task_plan'].actions}
            result_ids = {result.action_id for result in v}
            
            # All actions should have results
            if action_ids != result_ids:
                missing = action_ids - result_ids
                extra = result_ids - action_ids
                if missing:
                    raise ValueError(f"Missing results for actions: {missing}")
                if extra:
                    raise ValueError(f"Extra results for actions: {extra}")
        
        return v


class ApprovalRequest(BaseModel):
    """Approval request for high-risk actions."""
    id: str = Field(..., description="Request identifier")
    task_plan: TaskPlan = Field(..., description="Task plan requiring approval")
    requested_by: str = Field(..., description="User who requested approval")
    reason: Optional[str] = Field(default=None, description="Reason for approval")
    expires_at: Optional[datetime] = Field(default=None, description="Expiration timestamp")
    status: ApprovalStatus = Field(default=ApprovalStatus.PENDING, description="Approval status")


class AnomalyDetection(BaseModel):
    """Anomaly detection result."""
    type: Literal["volume", "freshness", "latency", "quality"] = Field(..., description="Anomaly type")
    severity: Literal["low", "medium", "high", "critical"] = Field(..., description="Severity level")
    metrics: Dict[str, float] = Field(..., description="Detected metrics")
    threshold: Dict[str, float] = Field(..., description="Threshold values")
    description: str = Field(..., description="Anomaly description")
    recommendations: List[str] = Field(default_factory=list, description="Fix recommendations")
    detected_at: datetime = Field(default_factory=datetime.utcnow, description="Detection timestamp")


class LineageEvent(BaseModel):
    """OpenLineage event for data lineage tracking."""
    event_type: str = Field(..., description="Event type")
    event_time: datetime = Field(default_factory=datetime.utcnow, description="Event timestamp")
    run: Dict[str, Any] = Field(..., description="Run information")
    job: Dict[str, Any] = Field(..., description="Job information")
    inputs: Optional[List[Dict[str, Any]]] = Field(default=None, description="Input datasets")
    outputs: Optional[List[Dict[str, Any]]] = Field(default=None, description="Output datasets")
    producer: str = Field(default="forge-agent", description="Event producer")


class ConnectorConfig(BaseModel):
    """Configuration for data connectors."""
    type: str = Field(..., description="Connector type")
    name: str = Field(..., description="Connector name")
    config: Dict[str, Any] = Field(default_factory=dict, description="Connector configuration")
    credentials: Optional[Dict[str, str]] = Field(default=None, description="Credential references")
    enabled: bool = Field(default=True, description="Whether connector is enabled")


class ToolCall(BaseModel):
    """Tool call specification."""
    name: str = Field(..., description="Tool name")
    parameters: Dict[str, Any] = Field(default_factory=dict, description="Tool parameters")
    call_id: str = Field(default_factory=lambda: str(datetime.utcnow().timestamp()), description="Call identifier")


class ToolResult(BaseModel):
    """Tool execution result."""
    call_id: str = Field(..., description="Call identifier")
    success: bool = Field(..., description="Whether tool call succeeded")
    result: Optional[Any] = Field(default=None, description="Tool result")
    error: Optional[str] = Field(default=None, description="Error message if failed")
    duration: Optional[int] = Field(default=None, ge=0, description="Execution duration in milliseconds")
