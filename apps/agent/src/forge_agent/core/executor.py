"""
Task executor for running validated task plans.
"""

import asyncio
import logging
from typing import Dict, List, Optional, Any
from datetime import datetime
import uuid

from ..models.schemas import TaskPlan, TaskExecution, ExecutionResult, JobType
from ..tools.registry import ToolRegistry
from ..connectors.registry import ConnectorRegistry
from ..utils.logger import get_logger

logger = get_logger(__name__)


class Executor:
    """
    Executor component that runs validated task plans.
    """
    
    def __init__(self):
        """Initialize the executor."""
        self._active_executions: Dict[str, asyncio.Task] = {}
        self._cancelled_executions: set = set()
    
    async def execute_plan(
        self,
        task_plan: TaskPlan,
        tool_registry: ToolRegistry,
        connector_registry: ConnectorRegistry,
        tenant_id: str = "default",
        project_id: Optional[str] = None
    ) -> List[ExecutionResult]:
        """
        Execute a validated task plan.
        
        Args:
            task_plan: Task plan to execute
            tool_registry: Available tools
            connector_registry: Available connectors
            tenant_id: Tenant identifier for scoping
            project_id: Project identifier for scoping
            
        Returns:
            List of execution results
        """
        execution_id = str(uuid.uuid4())
        logger.info(f"Starting execution {execution_id} with {len(task_plan.actions)} actions")
        
        # Create execution task
        execution_task = asyncio.create_task(
            self._execute_actions(
                execution_id=execution_id,
                task_plan=task_plan,
                tool_registry=tool_registry,
                connector_registry=connector_registry,
                tenant_id=tenant_id,
                project_id=project_id
            )
        )
        
        self._active_executions[execution_id] = execution_task
        
        try:
            results = await execution_task
            logger.info(f"Execution {execution_id} completed successfully")
            return results
        except asyncio.CancelledError:
            logger.info(f"Execution {execution_id} was cancelled")
            raise
        except Exception as e:
            logger.error(f"Execution {execution_id} failed: {str(e)}")
            raise
        finally:
            if execution_id in self._active_executions:
                del self._active_executions[execution_id]
    
    async def _execute_actions(
        self,
        execution_id: str,
        task_plan: TaskPlan,
        tool_registry: ToolRegistry,
        connector_registry: ConnectorRegistry,
        tenant_id: str,
        project_id: Optional[str]
    ) -> List[ExecutionResult]:
        """Execute actions in dependency order."""
        results = []
        completed_actions = set()
        
        # Build dependency graph
        dependency_graph = self._build_dependency_graph(task_plan.actions)
        
        while len(completed_actions) < len(task_plan.actions):
            # Check if execution was cancelled
            if execution_id in self._cancelled_executions:
                raise asyncio.CancelledError("Execution was cancelled")
            
            # Find actions ready to execute
            ready_actions = self._find_ready_actions(
                task_plan.actions, completed_actions, dependency_graph
            )
            
            if not ready_actions:
                # Check for circular dependencies or missing actions
                remaining_actions = set(action.id for action in task_plan.actions) - completed_actions
                logger.error(f"No actions ready to execute. Remaining: {remaining_actions}")
                raise RuntimeError("Execution stuck - possible circular dependency")
            
            # Execute ready actions in parallel
            execution_tasks = [
                self._execute_single_action(
                    action=action,
                    execution_id=execution_id,
                    tool_registry=tool_registry,
                    connector_registry=connector_registry,
                    tenant_id=tenant_id,
                    project_id=project_id
                )
                for action in ready_actions
            ]
            
            # Wait for all ready actions to complete
            batch_results = await asyncio.gather(*execution_tasks, return_exceptions=True)
            
            # Process results
            for i, result in enumerate(batch_results):
                if isinstance(result, Exception):
                    logger.error(f"Action {ready_actions[i].id} failed: {str(result)}")
                    results.append(ExecutionResult(
                        action_id=ready_actions[i].id,
                        status="failed",
                        error=str(result)
                    ))
                else:
                    results.append(result)
                
                completed_actions.add(ready_actions[i].id)
            
            # Check if any action failed and we should stop
            failed_actions = [r for r in batch_results if isinstance(r, ExecutionResult) and r.status == "failed"]
            if failed_actions and not self._should_continue_on_failure(task_plan):
                logger.error("Critical action failed, stopping execution")
                break
        
        return results
    
    async def _execute_single_action(
        self,
        action,
        execution_id: str,
        tool_registry: ToolRegistry,
        connector_registry: ConnectorRegistry,
        tenant_id: str,
        project_id: Optional[str]
    ) -> ExecutionResult:
        """Execute a single action."""
        start_time = datetime.utcnow()
        logger.info(f"Executing action {action.id}: {action.description}")
        
        try:
            # Check if execution was cancelled
            if execution_id in self._cancelled_executions:
                return ExecutionResult(
                    action_id=action.id,
                    status="skipped",
                    logs=[f"Action skipped due to execution cancellation"]
                )
            
            # Execute based on action type
            if action.type == JobType.MIGRATION_EXPAND_CONTRACT:
                result = await self._execute_migration(action, connector_registry, tenant_id, project_id)
            elif action.type == JobType.BACKFILL_CHUNKED:
                result = await self._execute_backfill(action, connector_registry, tenant_id, project_id)
            elif action.type == JobType.PIPELINE_CREATE_OR_EDIT:
                result = await self._execute_pipeline(action, connector_registry, tenant_id, project_id)
            elif action.type == JobType.DQ_CHECKS:
                result = await self._execute_dq_checks(action, tool_registry, connector_registry, tenant_id, project_id)
            elif action.type == JobType.DEBUG_FIX:
                result = await self._execute_debug_fix(action, tool_registry, connector_registry, tenant_id, project_id)
            elif action.type == JobType.CDC_INGEST:
                result = await self._execute_cdc_ingest(action, connector_registry, tenant_id, project_id)
            else:
                raise ValueError(f"Unknown action type: {action.type}")
            
            duration = int((datetime.utcnow() - start_time).total_seconds() * 1000)
            
            return ExecutionResult(
                action_id=action.id,
                status="success",
                output=result,
                duration=duration,
                logs=[f"Action {action.id} completed successfully in {duration}ms"]
            )
            
        except Exception as e:
            duration = int((datetime.utcnow() - start_time).total_seconds() * 1000)
            logger.error(f"Action {action.id} failed: {str(e)}")
            
            return ExecutionResult(
                action_id=action.id,
                status="failed",
                error=str(e),
                duration=duration,
                logs=[f"Action {action.id} failed after {duration}ms: {str(e)}"]
            )
    
    async def _execute_migration(self, action, connector_registry: ConnectorRegistry, tenant_id: str, project_id: Optional[str]) -> Dict[str, Any]:
        """Execute migration action."""
        # Get appropriate connector
        connector = connector_registry.get_connector("postgres")  # Default for demo
        
        # Extract configuration
        target_schema = action.config.get("target_schema")
        changes = action.config.get("changes", {})
        
        # Generate DDL
        ddl_statements = self._generate_migration_ddl(target_schema, changes)
        
        # Execute migration
        results = []
        for ddl in ddl_statements:
            result = await connector.execute_ddl(ddl, tenant_id, project_id)
            results.append(result)
        
        return {
            "ddl_executed": len(ddl_statements),
            "results": results,
            "target_schema": target_schema
        }
    
    async def _execute_backfill(self, action, connector_registry: ConnectorRegistry, tenant_id: str, project_id: Optional[str]) -> Dict[str, Any]:
        """Execute backfill action."""
        # Get appropriate connector
        connector = connector_registry.get_connector("postgres")  # Default for demo
        
        # Extract configuration
        target_table = action.config.get("target_table")
        source = action.config.get("source")
        chunk_size = action.config.get("chunk_size", 10000)
        
        # Execute chunked backfill
        total_rows = 0
        chunks_processed = 0
        
        # Simulate chunked processing
        while chunks_processed < 10:  # Simulate processing 10 chunks
            # Generate backfill SQL
            sql = f"""
                INSERT INTO {target_table} 
                SELECT * FROM {source} 
                WHERE id BETWEEN {chunks_processed * chunk_size} AND {(chunks_processed + 1) * chunk_size}
            """
            
            # Execute chunk
            result = await connector.execute_query(sql, tenant_id, project_id)
            total_rows += result.get("rows_affected", chunk_size)
            chunks_processed += 1
            
            # Add delay between chunks to simulate processing
            await asyncio.sleep(0.1)
        
        return {
            "total_rows_processed": total_rows,
            "chunks_processed": chunks_processed,
            "target_table": target_table
        }
    
    async def _execute_pipeline(self, action, connector_registry: ConnectorRegistry, tenant_id: str, project_id: Optional[str]) -> Dict[str, Any]:
        """Execute pipeline creation/editing action."""
        # Get Airflow connector
        connector = connector_registry.get_connector("airflow")
        
        # Extract configuration
        pipeline_spec = action.config.get("pipeline_spec")
        
        # Deploy pipeline
        result = await connector.deploy_pipeline(pipeline_spec, tenant_id, project_id)
        
        return {
            "pipeline_deployed": True,
            "pipeline_id": result.get("pipeline_id"),
            "dag_id": result.get("dag_id")
        }
    
    async def _execute_dq_checks(self, action, tool_registry: ToolRegistry, connector_registry: ConnectorRegistry, tenant_id: str, project_id: Optional[str]) -> Dict[str, Any]:
        """Execute data quality checks."""
        # Get DQ tool
        dq_tool = tool_registry.get_tool("dq.expectations")
        
        # Extract configuration
        checks = action.config.get("checks", [])
        
        # Execute checks
        results = []
        for check in checks:
            result = await dq_tool.execute(check, tenant_id, project_id)
            results.append(result)
        
        return {
            "checks_executed": len(results),
            "results": results
        }
    
    async def _execute_debug_fix(self, action, tool_registry: ToolRegistry, connector_registry: ConnectorRegistry, tenant_id: str, project_id: Optional[str]) -> Dict[str, Any]:
        """Execute debug and fix action."""
        # Get debug tool
        debug_tool = tool_registry.get_tool("debug.analyze")
        
        # Extract configuration
        issue_description = action.config.get("issue_description")
        
        # Analyze issue
        analysis = await debug_tool.execute({"description": issue_description}, tenant_id, project_id)
        
        # Generate fix if possible
        fix_suggestions = []
        if analysis.get("fixable"):
            fix_tool = tool_registry.get_tool("debug.fix")
            fix = await fix_tool.execute(analysis, tenant_id, project_id)
            fix_suggestions.append(fix)
        
        return {
            "analysis": analysis,
            "fix_suggestions": fix_suggestions,
            "fixable": analysis.get("fixable", False)
        }
    
    async def _execute_cdc_ingest(self, action, connector_registry: ConnectorRegistry, tenant_id: str, project_id: Optional[str]) -> Dict[str, Any]:
        """Execute CDC ingestion action."""
        # Get CDC connector
        connector = connector_registry.get_connector("debezium")
        
        # Extract configuration
        source_config = action.config.get("source_config")
        target_config = action.config.get("target_config")
        
        # Configure CDC
        result = await connector.configure_cdc(source_config, target_config, tenant_id, project_id)
        
        return {
            "cdc_configured": True,
            "connector_id": result.get("connector_id"),
            "status": "running"
        }
    
    def _build_dependency_graph(self, actions: List) -> Dict[str, List[str]]:
        """Build dependency graph from actions."""
        graph = {}
        for action in actions:
            graph[action.id] = action.dependencies or []
        return graph
    
    def _find_ready_actions(self, actions: List, completed: set, dependency_graph: Dict[str, List[str]]) -> List:
        """Find actions ready to execute (all dependencies completed)."""
        ready = []
        for action in actions:
            if action.id in completed:
                continue
            
            dependencies_completed = all(
                dep_id in completed for dep_id in dependency_graph.get(action.id, [])
            )
            
            if dependencies_completed:
                ready.append(action)
        
        return ready
    
    def _should_continue_on_failure(self, task_plan: TaskPlan) -> bool:
        """Determine if execution should continue after failure."""
        # For now, stop on first failure
        # In the future, this could be configurable per action or plan
        return False
    
    def _generate_migration_ddl(self, target_schema: str, changes: Dict[str, Any]) -> List[str]:
        """Generate DDL statements for migration."""
        ddl_statements = []
        
        # Example DDL generation based on changes
        if "add_column" in changes:
            column_name = changes["add_column"]["name"]
            column_type = changes["add_column"]["type"]
            ddl_statements.append(f"ALTER TABLE {target_schema} ADD COLUMN {column_name} {column_type}")
        
        if "drop_column" in changes:
            column_name = changes["drop_column"]["name"]
            ddl_statements.append(f"ALTER TABLE {target_schema} DROP COLUMN {column_name}")
        
        if "add_index" in changes:
            index_name = changes["add_index"]["name"]
            columns = changes["add_index"]["columns"]
            ddl_statements.append(f"CREATE INDEX {index_name} ON {target_schema} ({', '.join(columns)})")
        
        return ddl_statements
    
    async def cancel_execution(self, execution_id: str) -> bool:
        """Cancel an active execution."""
        if execution_id in self._active_executions:
            self._cancelled_executions.add(execution_id)
            execution_task = self._active_executions[execution_id]
            execution_task.cancel()
            
            try:
                await execution_task
            except asyncio.CancelledError:
                pass
            
            return True
        
        return False
    
    async def health_check(self) -> Dict[str, Any]:
        """Perform health check."""
        return {
            "status": "healthy",
            "active_executions": len(self._active_executions),
            "cancelled_executions": len(self._cancelled_executions)
        }
