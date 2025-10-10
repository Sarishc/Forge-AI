"""
Tool registry for managing available tools.
"""

import logging
from typing import Dict, List, Optional, Any
from abc import ABC, abstractmethod

from ..utils.logger import get_logger

logger = get_logger(__name__)


class Tool(ABC):
    """Abstract base class for tools."""
    
    def __init__(self, name: str, description: str, parameters: Dict[str, Any]):
        self.name = name
        self.description = description
        self.parameters = parameters
    
    @abstractmethod
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Execute the tool with given parameters."""
        pass


class ToolRegistry:
    """Registry for managing available tools."""
    
    def __init__(self):
        """Initialize the tool registry."""
        self._tools: Dict[str, Tool] = {}
        self._register_default_tools()
    
    def register_tool(self, tool: Tool) -> None:
        """Register a tool in the registry."""
        self._tools[tool.name] = tool
        logger.info(f"Registered tool: {tool.name}")
    
    def get_tool(self, name: str) -> Optional[Tool]:
        """Get a tool by name."""
        return self._tools.get(name)
    
    def list_tools(self) -> List[Tool]:
        """List all registered tools."""
        return list(self._tools.values())
    
    def _register_default_tools(self) -> None:
        """Register default tools."""
        # SQL tools
        self.register_tool(SQLGenerateTool())
        self.register_tool(SQLDiffTool())
        
        # Migration tools
        self.register_tool(MigrationExpandContractTool())
        
        # Backfill tools
        self.register_tool(BackfillPlanChunkedTool())
        
        # DQ tools
        self.register_tool(DQExpectationsTool())
        
        # Airflow tools
        self.register_tool(AirflowDeployDAGTool())
        
        # Databricks tools
        self.register_tool(DatabricksJobsRunTool())
        
        # CDC tools
        self.register_tool(CDCConfigureDebeziumTool())
        self.register_tool(CDCConfigureAirbyteTool())
        
        # Lineage tools
        self.register_tool(LineageEmitOpenLineageTool())
        
        # Anomaly detection tools
        self.register_tool(AnomalyDetectTool())
        
        # Utility tools
        self.register_tool(RetryWithJitterTool())
        self.register_tool(CircuitBreakerTool())
        
        # Memory tools
        self.register_tool(MemoryUpsertTool())
        self.register_tool(MemorySearchTool())
        
        logger.info(f"Registered {len(self._tools)} default tools")
    
    async def health_check(self) -> Dict[str, Any]:
        """Perform health check."""
        return {
            "status": "healthy",
            "tools_count": len(self._tools),
            "tools": list(self._tools.keys())
        }


# Default tool implementations

class SQLGenerateTool(Tool):
    """Tool for generating SQL queries."""
    
    def __init__(self):
        super().__init__(
            name="sql.generate",
            description="Generate SQL queries from natural language descriptions",
            parameters={
                "description": {"type": "string", "description": "Natural language description of the query"},
                "schema": {"type": "object", "description": "Database schema information"},
                "context": {"type": "object", "description": "Additional context"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Generate SQL query."""
        description = params.get("description", "")
        schema = params.get("schema", {})
        context = params.get("context", {})
        
        # In a real implementation, this would use an LLM to generate SQL
        # For demo purposes, return a simple query
        return {
            "sql": f"SELECT * FROM {context.get('table', 'users')} WHERE {context.get('condition', '1=1')}",
            "description": description,
            "schema": schema
        }


class SQLDiffTool(Tool):
    """Tool for generating SQL diffs."""
    
    def __init__(self):
        super().__init__(
            name="sql.diff",
            description="Generate SQL diff between two schemas or queries",
            parameters={
                "source": {"type": "string", "description": "Source SQL or schema"},
                "target": {"type": "string", "description": "Target SQL or schema"},
                "type": {"type": "string", "description": "Diff type (schema, query, data)"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Generate SQL diff."""
        source = params.get("source", "")
        target = params.get("target", "")
        diff_type = params.get("type", "schema")
        
        # In a real implementation, this would generate actual diffs
        return {
            "diff": f"-- {diff_type} diff between source and target",
            "changes": ["Sample change 1", "Sample change 2"],
            "type": diff_type
        }


class MigrationExpandContractTool(Tool):
    """Tool for expand/contract migrations."""
    
    def __init__(self):
        super().__init__(
            name="migration.expand_contract",
            description="Generate expand/contract migration pattern",
            parameters={
                "target_schema": {"type": "string", "description": "Target schema name"},
                "changes": {"type": "object", "description": "Schema changes to apply"},
                "rollback": {"type": "boolean", "description": "Generate rollback scripts"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Generate expand/contract migration."""
        target_schema = params.get("target_schema", "public")
        changes = params.get("changes", {})
        rollback = params.get("rollback", False)
        
        return {
            "expand_ddl": f"ALTER TABLE {target_schema} ADD COLUMN new_column VARCHAR(255);",
            "contract_ddl": f"ALTER TABLE {target_schema} DROP COLUMN old_column;",
            "rollback_ddl": f"ALTER TABLE {target_schema} DROP COLUMN new_column;" if rollback else None,
            "changes": changes
        }


class BackfillPlanChunkedTool(Tool):
    """Tool for planning chunked backfills."""
    
    def __init__(self):
        super().__init__(
            name="backfill.plan_chunked",
            description="Plan chunked backfill operations",
            parameters={
                "target_table": {"type": "string", "description": "Target table name"},
                "source": {"type": "string", "description": "Source table or query"},
                "chunk_size": {"type": "integer", "description": "Chunk size for processing"},
                "parallelism": {"type": "integer", "description": "Number of parallel workers"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Plan chunked backfill."""
        target_table = params.get("target_table", "target")
        source = params.get("source", "source")
        chunk_size = params.get("chunk_size", 10000)
        parallelism = params.get("parallelism", 4)
        
        return {
            "chunks": [
                {
                    "id": f"chunk_{i}",
                    "start_id": i * chunk_size,
                    "end_id": (i + 1) * chunk_size,
                    "sql": f"INSERT INTO {target_table} SELECT * FROM {source} WHERE id BETWEEN {i * chunk_size} AND {(i + 1) * chunk_size}"
                }
                for i in range(10)  # Generate 10 chunks for demo
            ],
            "chunk_size": chunk_size,
            "parallelism": parallelism,
            "total_chunks": 10
        }


class DQExpectationsTool(Tool):
    """Tool for data quality expectations."""
    
    def __init__(self):
        super().__init__(
            name="dq.expectations",
            description="Generate data quality expectations and checks",
            parameters={
                "table": {"type": "string", "description": "Table name to check"},
                "expectations": {"type": "array", "description": "List of expectations"},
                "context": {"type": "object", "description": "Additional context"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Generate DQ expectations."""
        table = params.get("table", "users")
        expectations = params.get("expectations", ["not_null", "unique"])
        
        return {
            "expectations": [
                {
                    "name": f"{table}_{exp}",
                    "type": exp,
                    "sql": f"SELECT COUNT(*) FROM {table} WHERE {exp}_column IS NULL" if exp == "not_null" else f"SELECT COUNT(*) FROM (SELECT DISTINCT {exp}_column FROM {table})"
                }
                for exp in expectations
            ],
            "table": table
        }


class AirflowDeployDAGTool(Tool):
    """Tool for deploying Airflow DAGs."""
    
    def __init__(self):
        super().__init__(
            name="airflow.deploy_dag",
            description="Deploy Airflow DAG to the scheduler",
            parameters={
                "dag_id": {"type": "string", "description": "DAG identifier"},
                "dag_content": {"type": "string", "description": "DAG Python code"},
                "repo_ref": {"type": "string", "description": "Repository reference"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Deploy Airflow DAG."""
        dag_id = params.get("dag_id", "sample_dag")
        dag_content = params.get("dag_content", "from airflow import DAG")
        
        return {
            "dag_id": dag_id,
            "deployed": True,
            "file_path": f"/opt/airflow/dags/{dag_id}.py",
            "content": dag_content
        }


class DatabricksJobsRunTool(Tool):
    """Tool for running Databricks jobs."""
    
    def __init__(self):
        super().__init__(
            name="databricks.jobs.run",
            description="Run Databricks job",
            parameters={
                "job_id": {"type": "string", "description": "Databricks job ID"},
                "parameters": {"type": "object", "description": "Job parameters"},
                "timeout": {"type": "integer", "description": "Job timeout in seconds"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Run Databricks job."""
        job_id = params.get("job_id", "sample_job")
        parameters = params.get("parameters", {})
        timeout = params.get("timeout", 3600)
        
        return {
            "job_id": job_id,
            "run_id": f"run_{job_id}_{tenant_id}",
            "status": "running",
            "parameters": parameters,
            "timeout": timeout
        }


class CDCConfigureDebeziumTool(Tool):
    """Tool for configuring Debezium CDC."""
    
    def __init__(self):
        super().__init__(
            name="cdc.configure_debezium",
            description="Configure Debezium CDC connector",
            parameters={
                "source_config": {"type": "object", "description": "Source database configuration"},
                "target_config": {"type": "object", "description": "Target configuration"},
                "tables": {"type": "array", "description": "Tables to capture"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Configure Debezium CDC."""
        source_config = params.get("source_config", {})
        target_config = params.get("target_config", {})
        tables = params.get("tables", [])
        
        return {
            "connector_name": f"debezium_{tenant_id}",
            "status": "configured",
            "source_config": source_config,
            "target_config": target_config,
            "tables": tables
        }


class CDCConfigureAirbyteTool(Tool):
    """Tool for configuring Airbyte CDC."""
    
    def __init__(self):
        super().__init__(
            name="cdc.configure_airbyte",
            description="Configure Airbyte CDC connector",
            parameters={
                "source_config": {"type": "object", "description": "Source configuration"},
                "destination_config": {"type": "object", "description": "Destination configuration"},
                "sync_mode": {"type": "string", "description": "Sync mode (full_refresh, incremental)"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Configure Airbyte CDC."""
        source_config = params.get("source_config", {})
        destination_config = params.get("destination_config", {})
        sync_mode = params.get("sync_mode", "full_refresh")
        
        return {
            "connection_id": f"airbyte_{tenant_id}",
            "status": "configured",
            "source_config": source_config,
            "destination_config": destination_config,
            "sync_mode": sync_mode
        }


class LineageEmitOpenLineageTool(Tool):
    """Tool for emitting OpenLineage events."""
    
    def __init__(self):
        super().__init__(
            name="lineage.emit_openlineage",
            description="Emit OpenLineage event for data lineage",
            parameters={
                "event_type": {"type": "string", "description": "Event type"},
                "job": {"type": "object", "description": "Job information"},
                "inputs": {"type": "array", "description": "Input datasets"},
                "outputs": {"type": "array", "description": "Output datasets"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Emit OpenLineage event."""
        event_type = params.get("event_type", "COMPLETE")
        job = params.get("job", {})
        inputs = params.get("inputs", [])
        outputs = params.get("outputs", [])
        
        return {
            "event_id": f"event_{tenant_id}_{event_type}",
            "event_type": event_type,
            "job": job,
            "inputs": inputs,
            "outputs": outputs,
            "emitted": True
        }


class AnomalyDetectTool(Tool):
    """Tool for anomaly detection."""
    
    def __init__(self):
        super().__init__(
            name="anomaly.detect",
            description="Detect anomalies in data or metrics",
            parameters={
                "data": {"type": "array", "description": "Data points to analyze"},
                "method": {"type": "string", "description": "Detection method (isolation_forest, prophet)"},
                "threshold": {"type": "number", "description": "Anomaly threshold"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Detect anomalies."""
        data = params.get("data", [])
        method = params.get("method", "isolation_forest")
        threshold = params.get("threshold", 0.1)
        
        # In a real implementation, this would use actual anomaly detection algorithms
        anomalies = [i for i, value in enumerate(data) if value > threshold * 2]
        
        return {
            "anomalies": anomalies,
            "method": method,
            "threshold": threshold,
            "anomaly_count": len(anomalies)
        }


class RetryWithJitterTool(Tool):
    """Tool for retry with jitter."""
    
    def __init__(self):
        super().__init__(
            name="retry.with_jitter",
            description="Retry operation with exponential backoff and jitter",
            parameters={
                "operation": {"type": "string", "description": "Operation to retry"},
                "max_attempts": {"type": "integer", "description": "Maximum retry attempts"},
                "base_delay": {"type": "number", "description": "Base delay in seconds"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Retry operation with jitter."""
        operation = params.get("operation", "sample_operation")
        max_attempts = params.get("max_attempts", 3)
        base_delay = params.get("base_delay", 1.0)
        
        return {
            "operation": operation,
            "max_attempts": max_attempts,
            "base_delay": base_delay,
            "retry_strategy": "exponential_backoff_with_jitter"
        }


class CircuitBreakerTool(Tool):
    """Tool for circuit breaker pattern."""
    
    def __init__(self):
        super().__init__(
            name="circuit_breaker",
            description="Circuit breaker for fault tolerance",
            parameters={
                "service": {"type": "string", "description": "Service name"},
                "failure_threshold": {"type": "integer", "description": "Failure threshold"},
                "timeout": {"type": "integer", "description": "Circuit breaker timeout"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Configure circuit breaker."""
        service = params.get("service", "sample_service")
        failure_threshold = params.get("failure_threshold", 5)
        timeout = params.get("timeout", 60)
        
        return {
            "service": service,
            "failure_threshold": failure_threshold,
            "timeout": timeout,
            "state": "closed"
        }


class MemoryUpsertTool(Tool):
    """Tool for upserting memory items."""
    
    def __init__(self):
        super().__init__(
            name="memory.upsert",
            description="Upsert memory item",
            parameters={
                "content": {"type": "string", "description": "Memory content"},
                "kind": {"type": "string", "description": "Memory kind"},
                "metadata": {"type": "object", "description": "Memory metadata"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Upsert memory item."""
        content = params.get("content", "")
        kind = params.get("kind", "general")
        metadata = params.get("metadata", {})
        
        return {
            "memory_id": f"memory_{tenant_id}_{kind}",
            "content": content,
            "kind": kind,
            "metadata": metadata,
            "upserted": True
        }


class MemorySearchTool(Tool):
    """Tool for searching memory."""
    
    def __init__(self):
        super().__init__(
            name="memory.search",
            description="Search memory items",
            parameters={
                "query": {"type": "string", "description": "Search query"},
                "kind": {"type": "string", "description": "Memory kind filter"},
                "limit": {"type": "integer", "description": "Maximum results"}
            }
        )
    
    async def execute(self, params: Dict[str, Any], tenant_id: str, project_id: Optional[str] = None) -> Any:
        """Search memory items."""
        query = params.get("query", "")
        kind = params.get("kind")
        limit = params.get("limit", 10)
        
        return {
            "query": query,
            "kind": kind,
            "limit": limit,
            "results": [
                {
                    "id": f"result_{i}",
                    "content": f"Sample result {i} for query: {query}",
                    "kind": kind or "general",
                    "score": 0.9 - (i * 0.1)
                }
                for i in range(min(limit, 5))
            ]
        }
