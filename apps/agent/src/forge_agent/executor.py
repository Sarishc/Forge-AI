"""
Task executor for FORGE AI Agent
"""

import asyncio
import json
import logging
from typing import Dict, Any, List
from .models import ExecutionContext, ExecutionResult, RunUpdate, RunStatus
from .connectors import ConnectorFactory

logger = logging.getLogger(__name__)


class TaskExecutor:
    """Executes task plans with proper error handling and logging"""
    
    def __init__(self, tool_registry):
        self.tool_registry = tool_registry
        self.connector_factory = ConnectorFactory()
        self.running_tasks = {}
    
    async def execute_plan(self, context: ExecutionContext):
        """
        Execute a complete task plan
        """
        run_id = context.run_id
        self.running_tasks[run_id] = True
        
        try:
            logger.info(f"Starting execution for run {run_id}")
            
            # Update status to running
            await self._update_run_status(context, RunStatus.RUNNING, "Execution started")
            
            # TODO: Get the actual plan from the database
            # For now, we'll simulate execution
            plan = await self._get_plan_from_context(context)
            
            if not plan:
                raise Exception("No plan found for execution")
            
            # Execute each action in the plan
            for i, action in enumerate(plan.actions):
                if not self.running_tasks.get(run_id, False):
                    logger.info(f"Execution cancelled for run {run_id}")
                    break
                
                logger.info(f"Executing action {i+1}/{len(plan.actions)}: {action.type}")
                
                try:
                    result = await self._execute_action(action, context)
                    
                    if not result.success:
                        raise Exception(f"Action failed: {result.message}")
                    
                    # Log progress
                    progress = (i + 1) / len(plan.actions) * 100
                    await self._update_run_status(
                        context, 
                        RunStatus.RUNNING, 
                        f"Completed action {i+1}/{len(plan.actions)}",
                        progress=progress,
                        logs=result.logs
                    )
                    
                except Exception as e:
                    logger.error(f"Action execution failed: {str(e)}")
                    await self._update_run_status(
                        context,
                        RunStatus.FAILED,
                        f"Action {i+1} failed: {str(e)}",
                        logs=[f"ERROR: {str(e)}"]
                    )
                    return
            
            # Mark as completed
            await self._update_run_status(
                context,
                RunStatus.COMPLETED,
                "Execution completed successfully"
            )
            
            logger.info(f"Execution completed for run {run_id}")
            
        except Exception as e:
            logger.error(f"Execution failed for run {run_id}: {str(e)}")
            await self._update_run_status(
                context,
                RunStatus.FAILED,
                f"Execution failed: {str(e)}"
            )
        finally:
            self.running_tasks.pop(run_id, None)
    
    async def _execute_action(self, action, context: ExecutionContext) -> ExecutionResult:
        """
        Execute a single action
        """
        start_time = asyncio.get_event_loop().time()
        logs = []
        
        try:
            if action.type.value == "MIGRATION_EXPAND_CONTRACT":
                result = await self._execute_migration(action, context)
            elif action.type.value == "BACKFILL_CHUNKED":
                result = await self._execute_backfill(action, context)
            elif action.type.value == "PIPELINE_CREATE_OR_EDIT":
                result = await self._execute_pipeline(action, context)
            elif action.type.value == "DQ_CHECKS":
                result = await self._execute_dq_checks(action, context)
            elif action.type.value == "DEBUG_FIX":
                result = await self._execute_debug_fix(action, context)
            else:
                raise Exception(f"Unknown action type: {action.type}")
            
            duration = asyncio.get_event_loop().time() - start_time
            
            return ExecutionResult(
                success=True,
                message="Action executed successfully",
                logs=logs + result.get("logs", []),
                artifacts=result.get("artifacts", {}),
                duration_seconds=duration
            )
            
        except Exception as e:
            duration = asyncio.get_event_loop().time() - start_time
            return ExecutionResult(
                success=False,
                message=f"Action failed: {str(e)}",
                logs=logs + [f"ERROR: {str(e)}"],
                error=str(e),
                duration_seconds=duration
            )
    
    async def _execute_migration(self, action, context: ExecutionContext) -> Dict[str, Any]:
        """Execute a migration action"""
        logs = ["Starting migration execution"]
        
        # Get the appropriate connector
        connector = await self._get_connector_for_action(action, context)
        
        if not connector:
            raise Exception("No suitable connector found for migration")
        
        # Execute DDL
        if hasattr(action.config, 'ddl_up'):
            logs.append("Executing DDL UP")
            await connector.execute_ddl(action.config.ddl_up)
        
        # Run validations
        if hasattr(action.config, 'validations'):
            logs.append("Running validations")
            for validation in action.config.validations:
                result = await connector.execute_query(validation)
                logs.append(f"Validation result: {result}")
        
        # Switch reads if configured
        if hasattr(action.config, 'switch_reads_after') and action.config.switch_reads_after:
            logs.append("Switching reads to new schema")
            # TODO: Implement read switching logic
        
        return {
            "logs": logs,
            "artifacts": {
                "ddl_up": action.config.ddl_up,
                "ddl_down": action.config.ddl_down,
                "validations": action.config.validations
            }
        }
    
    async def _execute_backfill(self, action, context: ExecutionContext) -> Dict[str, Any]:
        """Execute a backfill action"""
        logs = ["Starting backfill execution"]
        
        # Get the appropriate connector
        connector = await self._get_connector_for_action(action, context)
        
        if not connector:
            raise Exception("No suitable connector found for backfill")
        
        chunk_size = action.config.chunk_size
        parallelism = action.config.parallelism
        
        logs.append(f"Backfilling with chunk size {chunk_size} and parallelism {parallelism}")
        
        # TODO: Implement actual chunked backfill logic
        # For now, simulate the process
        total_rows = 100000  # Mock total
        chunks = (total_rows + chunk_size - 1) // chunk_size
        
        for i in range(chunks):
            logs.append(f"Processing chunk {i+1}/{chunks}")
            await asyncio.sleep(0.1)  # Simulate processing
        
        return {
            "logs": logs,
            "artifacts": {
                "total_rows": total_rows,
                "chunks_processed": chunks,
                "chunk_size": chunk_size
            }
        }
    
    async def _execute_pipeline(self, action, context: ExecutionContext) -> Dict[str, Any]:
        """Execute a pipeline creation action"""
        logs = ["Starting pipeline creation"]
        
        if action.config.type == "airflow_dag":
            # Deploy Airflow DAG
            dag_content = action.config.airflow_dag_content
            dag_path = f"/airflow-dags/forge_{context.job_id}.py"
            
            logs.append(f"Writing DAG to {dag_path}")
            # TODO: Write to actual Airflow DAGs folder
            
        elif action.config.type == "databricks_job":
            # Create Databricks job
            job_spec = action.config.spec
            logs.append(f"Creating Databricks job: {job_spec.get('name', 'Unnamed')}")
            # TODO: Call Databricks API
        
        return {
            "logs": logs,
            "artifacts": {
                "pipeline_type": action.config.type,
                "spec": action.config.spec
            }
        }
    
    async def _execute_dq_checks(self, action, context: ExecutionContext) -> Dict[str, Any]:
        """Execute data quality checks"""
        logs = ["Starting data quality checks"]
        
        # Get the appropriate connector
        connector = await self._get_connector_for_action(action, context)
        
        if not connector:
            raise Exception("No suitable connector found for DQ checks")
        
        # Run each check
        for expectation in action.config.expectations:
            logs.append(f"Running check: {expectation['type']}")
            result = await connector.execute_query(expectation['sql'])
            logs.append(f"Check result: {result}")
        
        return {
            "logs": logs,
            "artifacts": {
                "checks_run": len(action.config.expectations),
                "expectations": action.config.expectations
            }
        }
    
    async def _execute_debug_fix(self, action, context: ExecutionContext) -> Dict[str, Any]:
        """Execute debug and fix action"""
        logs = ["Starting debug and fix"]
        
        logs.append(f"Analysis: {action.config.log_analysis}")
        logs.append(f"Proposed fix: {action.config.proposed_fix}")
        
        # Execute fix actions
        for fix_action in action.config.fix_actions:
            logs.append(f"Executing fix: {fix_action}")
            # TODO: Implement actual fix logic
        
        return {
            "logs": logs,
            "artifacts": {
                "analysis": action.config.log_analysis,
                "fixes_applied": action.config.fix_actions
            }
        }
    
    async def _get_connector_for_action(self, action, context: ExecutionContext):
        """Get the appropriate connector for an action"""
        # For now, return a mock connector
        # TODO: Implement proper connector selection based on context
        return None
    
    async def _get_plan_from_context(self, context: ExecutionContext):
        """Get the plan from the execution context"""
        # TODO: Retrieve the actual plan from the database
        # For now, return None to trigger the fallback
        return None
    
    async def _update_run_status(
        self, 
        context: ExecutionContext, 
        status: RunStatus, 
        message: str,
        progress: float = None,
        logs: List[str] = None
    ):
        """Update run status via API call"""
        # TODO: Call the API to update run status
        logger.info(f"Run {context.run_id}: {status.value} - {message}")
        
        if logs:
            for log in logs:
                logger.info(f"Run {context.run_id}: {log}")


class ConnectorFactory:
    """Factory for creating connector instances"""
    
    def create_connector(self, connector_type: str, config: Dict[str, Any]):
        """Create a connector instance"""
        # TODO: Implement actual connector creation
        return None
