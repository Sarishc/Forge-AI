"""
Main FORGE AI Agent service
"""

import asyncio
import os
from typing import Dict, Any
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from dotenv import load_dotenv

from .models import JobRequest, TaskPlan, ExecutionContext, ExecutionResult
from .planner import TaskPlanner
from .tools import ToolRegistry
from .executor import TaskExecutor

# Load environment variables
load_dotenv()

app = FastAPI(
    title="FORGE AI Agent",
    description="LLM-powered data engineering automation agent",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize components
tool_registry = ToolRegistry()
planner = TaskPlanner(
    openai_api_key=os.getenv("OPENAI_API_KEY", ""),
    tool_registry=tool_registry
)
executor = TaskExecutor(tool_registry)


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "forge-agent",
        "version": "1.0.0"
    }


@app.post("/plan")
async def create_plan(request: JobRequest) -> TaskPlan:
    """
    Create a task plan from a natural language prompt
    """
    try:
        # Build context
        context = {
            "connectors": [],  # TODO: Get from database
            "safe_mode": request.safe_mode,
            "env": "DEV",  # TODO: Get from project
            "tenant_id": request.tenant_id,
            "project_id": request.project_id
        }
        
        # Generate plan
        plan = await planner.plan_task(request.prompt, context)
        
        return plan
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create plan: {str(e)}")


@app.post("/execute")
async def execute_plan(
    context: ExecutionContext,
    background_tasks: BackgroundTasks
) -> Dict[str, str]:
    """
    Execute a task plan
    """
    try:
        # Start execution in background
        background_tasks.add_task(
            executor.execute_plan,
            context
        )
        
        return {
            "message": "Execution started",
            "run_id": context.run_id
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to start execution: {str(e)}")


@app.get("/connectors")
async def list_connectors():
    """List available connectors"""
    return {
        "connectors": [
            {
                "type": "postgres",
                "name": "PostgreSQL",
                "capabilities": ["read", "write", "schema", "migration"]
            },
            {
                "type": "mysql",
                "name": "MySQL",
                "capabilities": ["read", "write", "schema", "migration"]
            },
            {
                "type": "mongo",
                "name": "MongoDB",
                "capabilities": ["read", "write", "schema"]
            },
            {
                "type": "snowflake",
                "name": "Snowflake",
                "capabilities": ["read", "write", "schema", "migration"]
            },
            {
                "type": "databricks_sql",
                "name": "Databricks SQL",
                "capabilities": ["read", "write", "schema"]
            },
            {
                "type": "databricks_jobs",
                "name": "Databricks Jobs",
                "capabilities": ["pipeline"]
            },
            {
                "type": "airflow",
                "name": "Apache Airflow",
                "capabilities": ["pipeline", "dag"]
            },
            {
                "type": "supabase",
                "name": "Supabase",
                "capabilities": ["read", "write", "schema"]
            }
        ]
    }


@app.post("/connectors/test")
async def test_connector(
    connector_type: str,
    config: Dict[str, Any]
) -> Dict[str, Any]:
    """Test a connector configuration"""
    try:
        result = await tool_registry.test_connection(connector_type, config)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Connection test failed: {str(e)}")


@app.get("/connectors/{connector_type}/schema")
async def get_schema(
    connector_type: str,
    database: str = None,
    table: str = None
) -> Dict[str, Any]:
    """Get schema information from a connector"""
    try:
        # TODO: Get actual config from database
        config = {}
        result = await tool_registry.get_schema(connector_type, config, database, table)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to get schema: {str(e)}")


@app.post("/connectors/{connector_type}/query")
async def execute_query(
    connector_type: str,
    query: str,
    config: Dict[str, Any] = {}
) -> Dict[str, Any]:
    """Execute a query on a connector"""
    try:
        result = await tool_registry.execute_query(connector_type, config, query)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Query execution failed: {str(e)}")


if __name__ == "__main__":
    uvicorn.run(
        "forge_agent.main:app",
        host="0.0.0.0",
        port=int(os.getenv("AGENT_PORT", "8001")),
        reload=True
    )
