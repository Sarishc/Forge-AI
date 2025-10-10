"""
Main FORGE agent service.
"""

import asyncio
import logging
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from .core.agent import ForgeAgent
from .core.planner import Planner
from .core.verifier import Verifier
from .core.executor import Executor
from .tools.registry import ToolRegistry
from .connectors.registry import ConnectorRegistry
from .utils.memory import MemoryManager
from .utils.logger import setup_logging, get_logger
from .models.schemas import TaskPlan, TaskExecution

# Setup logging
setup_logging()
logger = get_logger(__name__)

# Initialize components
tool_registry = ToolRegistry()
connector_registry = ConnectorRegistry()
memory_manager = MemoryManager()
planner = Planner()
verifier = Verifier()
executor = Executor()

# Initialize agent
agent = ForgeAgent(
    planner=planner,
    verifier=verifier,
    executor=executor,
    tool_registry=tool_registry,
    connector_registry=connector_registry,
    memory_manager=memory_manager
)

# FastAPI app
app = FastAPI(
    title="FORGE Agent API",
    description="AI Data Engineer Agent Service",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    """Initialize components on startup."""
    try:
        await memory_manager.initialize()
        logger.info("FORGE Agent service started successfully")
    except Exception as e:
        logger.error(f"Failed to start FORGE Agent service: {str(e)}")
        raise


@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown."""
    try:
        await memory_manager.close()
        logger.info("FORGE Agent service shutdown completed")
    except Exception as e:
        logger.error(f"Error during shutdown: {str(e)}")


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    try:
        health = await agent.health_check()
        return health
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/plan")
async def create_plan(
    prompt: str,
    context: dict = None,
    tenant_id: str = "default",
    project_id: str = None
):
    """Create a task plan from a natural language prompt."""
    try:
        task_plan = await agent.process_prompt(
            prompt=prompt,
            context=context,
            tenant_id=tenant_id,
            project_id=project_id
        )
        
        return {
            "success": True,
            "data": task_plan.dict()
        }
    except Exception as e:
        logger.error(f"Plan creation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/execute")
async def execute_plan(
    task_plan: TaskPlan,
    execution_id: str = None,
    tenant_id: str = "default",
    project_id: str = None
):
    """Execute a task plan."""
    try:
        execution = await agent.execute_plan(
            task_plan=task_plan,
            execution_id=execution_id,
            tenant_id=tenant_id,
            project_id=project_id
        )
        
        return {
            "success": True,
            "data": execution.dict()
        }
    except Exception as e:
        logger.error(f"Plan execution failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/executions/{execution_id}")
async def get_execution_status(execution_id: str):
    """Get execution status."""
    try:
        execution = await agent.get_execution_status(execution_id)
        if not execution:
            raise HTTPException(status_code=404, detail="Execution not found")
        
        return {
            "success": True,
            "data": execution.dict()
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get execution status: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/executions/{execution_id}/cancel")
async def cancel_execution(execution_id: str):
    """Cancel an execution."""
    try:
        success = await agent.cancel_execution(execution_id)
        if not success:
            raise HTTPException(status_code=404, detail="Execution not found")
        
        return {
            "success": True,
            "message": "Execution cancelled"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to cancel execution: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/tools")
async def list_tools():
    """List available tools."""
    try:
        tools = tool_registry.list_tools()
        return {
            "success": True,
            "data": [
                {
                    "name": tool.name,
                    "description": tool.description,
                    "parameters": tool.parameters
                }
                for tool in tools
            ]
        }
    except Exception as e:
        logger.error(f"Failed to list tools: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/connectors")
async def list_connectors():
    """List available connectors."""
    try:
        connectors = connector_registry.list_connectors()
        return {
            "success": True,
            "data": [
                {
                    "type": connector.type,
                    "name": connector.name,
                    "capabilities": connector.capabilities
                }
                for connector in connectors
            ]
        }
    except Exception as e:
        logger.error(f"Failed to list connectors: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    uvicorn.run(
        "forge_agent.main:app",
        host="0.0.0.0",
        port=8001,
        reload=True,
        log_level="info"
    )
