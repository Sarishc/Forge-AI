"""
Main FORGE Agent implementation with planner-verifier-executor loop.
"""

import asyncio
import logging
from typing import Dict, List, Optional, Any
from datetime import datetime

from .planner import Planner
from .verifier import Verifier
from .executor import Executor
from ..models.schemas import TaskPlan, TaskExecution, ExecutionResult, MemoryItem
from ..tools.registry import ToolRegistry
from ..connectors.registry import ConnectorRegistry
from ..utils.memory import MemoryManager
from ..utils.logger import get_logger

logger = get_logger(__name__)


class ForgeAgent:
    """
    Main FORGE agent that orchestrates the planner-verifier-executor loop.
    """
    
    def __init__(
        self,
        planner: Optional[Planner] = None,
        verifier: Optional[Verifier] = None,
        executor: Optional[Executor] = None,
        tool_registry: Optional[ToolRegistry] = None,
        connector_registry: Optional[ConnectorRegistry] = None,
        memory_manager: Optional[MemoryManager] = None
    ):
        """Initialize the FORGE agent with components."""
        self.planner = planner or Planner()
        self.verifier = verifier or Verifier()
        self.executor = executor or Executor()
        self.tool_registry = tool_registry or ToolRegistry()
        self.connector_registry = connector_registry or ConnectorRegistry()
        self.memory_manager = memory_manager or MemoryManager()
        
        # Active executions
        self._active_executions: Dict[str, TaskExecution] = {}
        
        logger.info("FORGE Agent initialized")
    
    async def process_prompt(
        self,
        prompt: str,
        context: Optional[Dict[str, Any]] = None,
        tenant_id: str = "default",
        project_id: Optional[str] = None
    ) -> TaskPlan:
        """
        Process a natural language prompt and generate a task plan.
        
        Args:
            prompt: Natural language description of the task
            context: Additional context (schemas, previous runs, etc.)
            tenant_id: Tenant identifier for scoping
            project_id: Project identifier for scoping
            
        Returns:
            Generated task plan
        """
        logger.info(f"Processing prompt for tenant {tenant_id}: {prompt[:100]}...")
        
        # Search memory for relevant context
        memory_context = await self._search_memory(prompt, tenant_id, project_id)
        
        # Combine contexts
        full_context = {
            "prompt": prompt,
            "tenant_id": tenant_id,
            "project_id": project_id,
            "memory": memory_context,
            **(context or {})
        }
        
        # Generate task plan using planner
        task_plan = await self.planner.generate_plan(
            prompt=prompt,
            context=full_context,
            tool_registry=self.tool_registry,
            connector_registry=self.connector_registry
        )
        
        # Verify the plan
        verification_result = await self.verifier.verify_plan(
            task_plan=task_plan,
            context=full_context,
            tool_registry=self.tool_registry,
            connector_registry=self.connector_registry
        )
        
        if not verification_result.is_valid:
            logger.warning(f"Plan verification failed: {verification_result.errors}")
            # Generate a revised plan based on verification feedback
            task_plan = await self.planner.revise_plan(
                original_plan=task_plan,
                feedback=verification_result.feedback,
                context=full_context
            )
        
        # Store plan in memory for future reference
        await self._store_plan_in_memory(task_plan, tenant_id, project_id)
        
        logger.info(f"Generated task plan with {len(task_plan.actions)} actions")
        return task_plan
    
    async def execute_plan(
        self,
        task_plan: TaskPlan,
        execution_id: Optional[str] = None,
        tenant_id: str = "default",
        project_id: Optional[str] = None
    ) -> TaskExecution:
        """
        Execute a task plan with the executor.
        
        Args:
            task_plan: Task plan to execute
            execution_id: Optional execution identifier
            tenant_id: Tenant identifier for scoping
            project_id: Project identifier for scoping
            
        Returns:
            Task execution result
        """
        if not execution_id:
            execution_id = f"exec_{datetime.utcnow().timestamp()}"
        
        logger.info(f"Starting execution {execution_id} with {len(task_plan.actions)} actions")
        
        # Create task execution
        execution = TaskExecution(
            task_plan=task_plan,
            status="running",
            started_at=datetime.utcnow()
        )
        
        self._active_executions[execution_id] = execution
        
        try:
            # Execute the plan
            results = await self.executor.execute_plan(
                task_plan=task_plan,
                tool_registry=self.tool_registry,
                connector_registry=self.connector_registry,
                tenant_id=tenant_id,
                project_id=project_id
            )
            
            execution.results = results
            execution.status = "completed"
            execution.completed_at = datetime.utcnow()
            
            # Store execution results in memory
            await self._store_execution_in_memory(execution, tenant_id, project_id)
            
            logger.info(f"Execution {execution_id} completed successfully")
            
        except Exception as e:
            logger.error(f"Execution {execution_id} failed: {str(e)}")
            execution.status = "failed"
            execution.error = str(e)
            execution.completed_at = datetime.utcnow()
            
            # Store error in memory for future reference
            await self._store_error_in_memory(str(e), task_plan, tenant_id, project_id)
            
        finally:
            # Clean up active execution
            if execution_id in self._active_executions:
                del self._active_executions[execution_id]
        
        return execution
    
    async def cancel_execution(self, execution_id: str) -> bool:
        """
        Cancel an active execution.
        
        Args:
            execution_id: Execution identifier to cancel
            
        Returns:
            Whether cancellation was successful
        """
        if execution_id not in self._active_executions:
            logger.warning(f"Execution {execution_id} not found")
            return False
        
        execution = self._active_executions[execution_id]
        execution.status = "cancelled"
        execution.completed_at = datetime.utcnow()
        
        # Cancel executor tasks
        await self.executor.cancel_execution(execution_id)
        
        logger.info(f"Execution {execution_id} cancelled")
        return True
    
    async def get_execution_status(self, execution_id: str) -> Optional[TaskExecution]:
        """
        Get the status of an execution.
        
        Args:
            execution_id: Execution identifier
            
        Returns:
            Task execution or None if not found
        """
        return self._active_executions.get(execution_id)
    
    async def _search_memory(
        self,
        query: str,
        tenant_id: str,
        project_id: Optional[str] = None
    ) -> List[MemoryItem]:
        """Search memory for relevant context."""
        try:
            return await self.memory_manager.search(
                query=query,
                tenant_id=tenant_id,
                project_id=project_id,
                limit=10
            )
        except Exception as e:
            logger.warning(f"Memory search failed: {str(e)}")
            return []
    
    async def _store_plan_in_memory(
        self,
        task_plan: TaskPlan,
        tenant_id: str,
        project_id: Optional[str] = None
    ):
        """Store task plan in memory for future reference."""
        try:
            memory_item = MemoryItem(
                id=f"plan_{datetime.utcnow().timestamp()}",
                kind="run",
                content=task_plan.summary,
                metadata={
                    "action_count": len(task_plan.actions),
                    "risk_level": task_plan.risk_level,
                    "requires_approval": task_plan.requires_approval,
                    "actions": [action.dict() for action in task_plan.actions]
                }
            )
            
            await self.memory_manager.store(memory_item, tenant_id, project_id)
        except Exception as e:
            logger.warning(f"Failed to store plan in memory: {str(e)}")
    
    async def _store_execution_in_memory(
        self,
        execution: TaskExecution,
        tenant_id: str,
        project_id: Optional[str] = None
    ):
        """Store execution results in memory."""
        try:
            memory_item = MemoryItem(
                id=f"exec_{datetime.utcnow().timestamp()}",
                kind="run",
                content=f"Execution completed with status {execution.status}",
                metadata={
                    "status": execution.status,
                    "duration": (execution.completed_at - execution.started_at).total_seconds() if execution.completed_at and execution.started_at else None,
                    "action_count": len(execution.results),
                    "success_count": len([r for r in execution.results if r.status == "success"]),
                    "failure_count": len([r for r in execution.results if r.status == "failed"])
                }
            )
            
            await self.memory_manager.store(memory_item, tenant_id, project_id)
        except Exception as e:
            logger.warning(f"Failed to store execution in memory: {str(e)}")
    
    async def _store_error_in_memory(
        self,
        error: str,
        task_plan: TaskPlan,
        tenant_id: str,
        project_id: Optional[str] = None
    ):
        """Store error information in memory for future reference."""
        try:
            memory_item = MemoryItem(
                id=f"error_{datetime.utcnow().timestamp()}",
                kind="error",
                content=error,
                metadata={
                    "task_summary": task_plan.summary,
                    "action_count": len(task_plan.actions),
                    "risk_level": task_plan.risk_level
                }
            )
            
            await self.memory_manager.store(memory_item, tenant_id, project_id)
        except Exception as e:
            logger.warning(f"Failed to store error in memory: {str(e)}")
    
    async def health_check(self) -> Dict[str, Any]:
        """Perform health check on all components."""
        health = {
            "status": "healthy",
            "timestamp": datetime.utcnow().isoformat(),
            "components": {}
        }
        
        # Check planner
        try:
            await self.planner.health_check()
            health["components"]["planner"] = "healthy"
        except Exception as e:
            health["components"]["planner"] = f"unhealthy: {str(e)}"
            health["status"] = "unhealthy"
        
        # Check verifier
        try:
            await self.verifier.health_check()
            health["components"]["verifier"] = "healthy"
        except Exception as e:
            health["components"]["verifier"] = f"unhealthy: {str(e)}"
            health["status"] = "unhealthy"
        
        # Check executor
        try:
            await self.executor.health_check()
            health["components"]["executor"] = "healthy"
        except Exception as e:
            health["components"]["executor"] = f"unhealthy: {str(e)}"
            health["status"] = "unhealthy"
        
        # Check tool registry
        try:
            await self.tool_registry.health_check()
            health["components"]["tool_registry"] = "healthy"
        except Exception as e:
            health["components"]["tool_registry"] = f"unhealthy: {str(e)}"
            health["status"] = "unhealthy"
        
        # Check connector registry
        try:
            await self.connector_registry.health_check()
            health["components"]["connector_registry"] = "healthy"
        except Exception as e:
            health["components"]["connector_registry"] = f"unhealthy: {str(e)}"
            health["status"] = "unhealthy"
        
        # Check memory manager
        try:
            await self.memory_manager.health_check()
            health["components"]["memory_manager"] = "healthy"
        except Exception as e:
            health["components"]["memory_manager"] = f"unhealthy: {str(e)}"
            health["status"] = "unhealthy"
        
        health["active_executions"] = len(self._active_executions)
        
        return health
