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


# MAIA Pipeline Models

class Connector(BaseModel):
    """Pipeline connector configuration."""
    id: str = Field(..., description="Connector identifier")
    type: str = Field(..., description="Connector type (SNOWFLAKE, POSTGRES, etc.)")
    role: Literal["source", "destination"] = Field(..., description="Connector role")
    config: Dict[str, Any] = Field(default_factory=dict, description="Connector configuration")


class Transformation(BaseModel):
    """SQL or code transformation."""
    type: Literal["sql", "python", "scala"] = Field(..., description="Transformation type")
    query: Optional[str] = Field(default=None, description="SQL query")
    code: Optional[str] = Field(default=None, description="Python/Scala code")
    description: Optional[str] = Field(default=None, description="Transformation description")


class PipelineStep(BaseModel):
    """Individual step in a pipeline."""
    id: str = Field(..., description="Step identifier")
    type: Literal["extract", "load", "transform", "join", "aggregate", "filter", "validate", "notify"] = Field(..., description="Step type")
    name: str = Field(..., description="Step name")
    connector_id: Optional[str] = Field(default=None, description="Connector ID if extract/load step")
    transformation: Optional[Transformation] = Field(default=None, description="Transformation if transform step")
    config: Dict[str, Any] = Field(default_factory=dict, description="Step configuration")
    dependencies: Optional[List[str]] = Field(default=None, description="Dependent step IDs")


class Schedule(BaseModel):
    """Pipeline schedule configuration."""
    type: Literal["cron", "interval", "event"] = Field(..., description="Schedule type")
    expression: str = Field(..., description="Cron expression, interval, or event trigger")
    timezone: str = Field(default="UTC", description="Schedule timezone")
    description: Optional[str] = Field(default=None, description="Schedule description")


class DataQualityCheck(BaseModel):
    """Data quality check configuration."""
    id: str = Field(..., description="Check identifier")
    name: str = Field(..., description="Check name")
    type: Literal["volume", "freshness", "uniqueness", "completeness", "custom"] = Field(..., description="Check type")
    rule: str = Field(..., description="Check rule (SQL or expression)")
    severity: Literal["info", "warning", "error"] = Field(default="warning", description="Check severity")


class Pipeline(BaseModel):
    """Complete ELT pipeline definition."""
    name: str = Field(..., description="Pipeline name")
    description: Optional[str] = Field(default=None, description="Pipeline description")
    connectors: List[Connector] = Field(..., description="Pipeline connectors")
    steps: List[PipelineStep] = Field(..., description="Pipeline steps")
    schedule: Optional[Schedule] = Field(default=None, description="Pipeline schedule")
    dq_checks: List[DataQualityCheck] = Field(default_factory=list, description="Data quality checks")
    risk_level: RiskLevel = Field(default=RiskLevel.LOW, description="Pipeline risk level")
    requires_approval: bool = Field(default=False, description="Whether pipeline requires approval")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Pipeline metadata")
    
    @validator('steps')
    def validate_steps(cls, v):
        """Validate pipeline steps."""
        if not v:
            raise ValueError("Pipeline must have at least one step")
        
        # Check for circular dependencies
        step_ids = {step.id for step in v}
        for step in v:
            if step.dependencies:
                for dep in step.dependencies:
                    if dep not in step_ids:
                        raise ValueError(f"Step dependency '{dep}' not found")
        
        return v


# Environment Management Models

class Environment(BaseModel):
    """Deployment environment configuration."""
    name: Literal["dev", "staging", "prod"] = Field(..., description="Environment name")
    config: Dict[str, Any] = Field(default_factory=dict, description="Environment-specific configuration")
    promotion_policy: Optional[Dict[str, Any]] = Field(default=None, description="Promotion policy")


class PipelineVersion(BaseModel):
    """Pipeline version information."""
    version: str = Field(..., description="Semantic version (e.g., 1.0.0)")
    pipeline: Pipeline = Field(..., description="Pipeline definition")
    changelog: Optional[str] = Field(default=None, description="Version changelog")
    environment: Environment = Field(..., description="Deployment environment")
    created_at: datetime = Field(default_factory=datetime.utcnow, description="Creation timestamp")
    created_by: str = Field(..., description="User who created version")


# Conversational Insights Models

class ChatMessage(BaseModel):
    """Chat message for conversational interface."""
    role: Literal["user", "assistant", "system"] = Field(..., description="Message role")
    content: str = Field(..., description="Message content")
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="Message timestamp")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Message metadata")


class QueryResult(BaseModel):
    """Result of a conversational query."""
    query: str = Field(..., description="Original query")
    answer: str = Field(..., description="Generated answer")
    data: Optional[Any] = Field(default=None, description="Retrieved data")
    sources: List[str] = Field(default_factory=list, description="Data sources used")
    confidence: float = Field(default=0.0, ge=0.0, le=1.0, description="Answer confidence score")


# Documentation Models

class DocumentationSection(BaseModel):
    """Documentation section."""
    title: str = Field(..., description="Section title")
    content: str = Field(..., description="Section content (Markdown)")
    subsections: List["DocumentationSection"] = Field(default_factory=list, description="Subsections")


class PipelineDocumentation(BaseModel):
    """Auto-generated pipeline documentation."""
    pipeline_name: str = Field(..., description="Pipeline name")
    overview: str = Field(..., description="Pipeline overview")
    data_flow: str = Field(..., description="Data flow description")
    sections: List[DocumentationSection] = Field(default_factory=list, description="Documentation sections")
    generated_at: datetime = Field(default_factory=datetime.utcnow, description="Generation timestamp")
    

# Allow forward references
DocumentationSection.model_rebuild()
