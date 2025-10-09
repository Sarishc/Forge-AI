"""
Tool registry for FORGE AI Agent
"""

import asyncio
from typing import Dict, Any, List, Optional
from .models import MigrationAction, BackfillAction, PipelineAction, DQCheckAction


class ToolRegistry:
    """Registry of available tools for the AI agent"""
    
    def __init__(self):
        self.connectors = {}
    
    async def sql_generate(self, schema: str, intent: str, dialect: str = "postgres") -> Dict[str, Any]:
        """Generate SQL for a given schema and intent"""
        # This would integrate with an LLM to generate SQL
        # For demo purposes, return a mock response
        
        if "create table" in intent.lower():
            table_name = intent.split()[-1] if len(intent.split()) > 2 else "users"
            sql = f"""
CREATE TABLE {table_name} (
    id SERIAL PRIMARY KEY,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
"""
        elif "add index" in intent.lower():
            table_name = intent.split()[-1] if len(intent.split()) > 2 else "users"
            column = "email"  # Default column
            sql = f"CREATE INDEX idx_{table_name}_{column} ON {table_name} ({column});"
        else:
            sql = f"-- Generated SQL for: {intent}\nSELECT 1;"
        
        return {
            "sql": sql,
            "dialect": dialect,
            "explanation": f"Generated {dialect} SQL for: {intent}"
        }
    
    async def sql_diff(self, current_schema: str, target_schema: str, dialect: str = "postgres") -> Dict[str, Any]:
        """Generate SQL diff between current and target schema"""
        # Mock diff generation
        diff = f"""
-- Schema diff from {current_schema} to {target_schema}
-- ADD: New columns and indexes
-- MODIFY: Changed column types
-- DROP: Removed columns and indexes
"""
        
        return {
            "sql_diff": diff,
            "migration_up": diff,
            "migration_down": f"-- Rollback: {diff}",
            "dialect": dialect
        }
    
    async def migration_plan(self, change_description: str, current_schema: str, target_schema: str) -> Dict[str, Any]:
        """Plan a migration with expand/contract pattern"""
        
        # Generate migration steps
        ddl_up = f"""
-- Migration: {change_description}
-- Step 1: Add new columns (expand)
ALTER TABLE users ADD COLUMN email VARCHAR(255);
ALTER TABLE users ADD COLUMN phone VARCHAR(20);

-- Step 2: Add indexes
CREATE INDEX idx_users_email ON users(email);
"""
        
        ddl_down = f"""
-- Rollback migration: {change_description}
DROP INDEX IF EXISTS idx_users_email;
ALTER TABLE users DROP COLUMN IF EXISTS email;
ALTER TABLE users DROP COLUMN IF EXISTS phone;
"""
        
        validations = [
            "SELECT COUNT(*) FROM users WHERE email IS NULL;",
            "SELECT COUNT(*) FROM users WHERE phone IS NULL;"
        ]
        
        return {
            "ddl_up": ddl_up,
            "ddl_down": ddl_down,
            "validations": validations,
            "switch_reads_after": True,
            "change_description": change_description
        }
    
    async def backfill_plan(self, source_query: str, target_table: str, chunk_size: int = 10000, idempotency_keys: List[str] = None) -> Dict[str, Any]:
        """Plan a chunked backfill operation"""
        
        if idempotency_keys is None:
            idempotency_keys = ["id"]
        
        select = f"SELECT * FROM ({source_query}) source"
        transform = "SELECT *, NOW() as updated_at FROM source"
        upsert = f"""
INSERT INTO {target_table} 
SELECT * FROM transformed_data
ON CONFLICT ({', '.join(idempotency_keys)}) 
DO UPDATE SET 
    updated_at = EXCLUDED.updated_at
"""
        
        return {
            "select": select,
            "transform": transform,
            "upsert": upsert,
            "chunk_size": chunk_size,
            "parallelism": 4,
            "idempotency_keys": idempotency_keys,
            "dlq": f"{target_table}_dlq"
        }
    
    async def dq_expectations(self, table_schema: str, expectations: List[str]) -> Dict[str, Any]:
        """Generate data quality expectations"""
        
        checks = []
        for expectation in expectations:
            if "not_null" in expectation:
                checks.append(f"SELECT COUNT(*) FROM {table_schema} WHERE column_name IS NULL;")
            elif "unique" in expectation:
                checks.append(f"SELECT COUNT(*) FROM {table_schema} GROUP BY column_name HAVING COUNT(*) > 1;")
            elif "range" in expectation:
                checks.append(f"SELECT COUNT(*) FROM {table_schema} WHERE column_name NOT BETWEEN min_value AND max_value;")
        
        return {
            "expectations": [
                {
                    "type": expectation,
                    "description": f"Check {expectation} for {table_schema}",
                    "sql": check
                }
                for expectation, check in zip(expectations, checks)
            ],
            "checks": checks
        }
    
    async def pipeline_create(self, pipeline_type: str, description: str, tasks: List[str]) -> Dict[str, Any]:
        """Create a pipeline specification"""
        
        if pipeline_type == "airflow_dag":
            dag_content = self._generate_airflow_dag(description, tasks)
            return {
                "type": "airflow_dag",
                "spec": {
                    "dag_id": f"forge_{description.lower().replace(' ', '_')}",
                    "description": description,
                    "tasks": tasks,
                    "schedule": "@daily"
                },
                "airflow_dag_content": dag_content
            }
        elif pipeline_type == "databricks_job":
            return {
                "type": "databricks_job",
                "spec": {
                    "name": description,
                    "tasks": [
                        {
                            "task_key": f"task_{i}",
                            "description": task,
                            "notebook_task": {
                                "notebook_path": f"/notebooks/{task.lower().replace(' ', '_')}"
                            }
                        }
                        for i, task in enumerate(tasks)
                    ]
                }
            }
        
        return {"error": f"Unknown pipeline type: {pipeline_type}"}
    
    def _generate_airflow_dag(self, description: str, tasks: List[str]) -> str:
        """Generate Airflow DAG Python code"""
        dag_id = f"forge_{description.lower().replace(' ', '_')}"
        
        dag_code = f'''from datetime import datetime, timedelta
from airflow import DAG
from airflow.operators.python_operator import PythonOperator

default_args = {{
    'owner': 'forge',
    'depends_on_past': False,
    'start_date': datetime(2024, 1, 1),
    'email_on_failure': False,
    'email_on_retry': False,
    'retries': 1,
    'retry_delay': timedelta(minutes=5),
}}

dag = DAG(
    '{dag_id}',
    default_args=default_args,
    description='{description}',
    schedule_interval='@daily',
    catchup=False,
)

'''
        
        for i, task in enumerate(tasks):
            task_id = f"task_{i}"
            dag_code += f'''
def {task_id}_function():
    """{task}"""
    print("Executing: {task}")
    # TODO: Implement actual task logic
    pass

{task_id} = PythonOperator(
    task_id='{task_id}',
    python_callable={task_id}_function,
    dag=dag,
)
'''
        
        # Add dependencies
        if len(tasks) > 1:
            dag_code += "\n# Task dependencies\n"
            for i in range(len(tasks) - 1):
                dag_code += f"task_{i} >> task_{i + 1}\n"
        
        return dag_code
    
    async def test_connection(self, connector_type: str, config: Dict[str, Any]) -> Dict[str, Any]:
        """Test connection to a data source"""
        # Mock connection test
        await asyncio.sleep(0.1)  # Simulate network delay
        
        return {
            "success": True,
            "message": f"Successfully connected to {connector_type}",
            "version": "1.0.0",
            "capabilities": ["read", "write", "schema"]
        }
    
    async def get_schema(self, connector_type: str, config: Dict[str, Any], database: str = None, table: str = None) -> Dict[str, Any]:
        """Get schema information from a data source"""
        # Mock schema response
        return {
            "database": database or "default",
            "tables": [
                {
                    "name": "users",
                    "columns": [
                        {"name": "id", "type": "INTEGER", "nullable": False},
                        {"name": "name", "type": "VARCHAR(255)", "nullable": True},
                        {"name": "email", "type": "VARCHAR(255)", "nullable": True},
                        {"name": "created_at", "type": "TIMESTAMP", "nullable": False}
                    ]
                }
            ]
        }
    
    async def execute_query(self, connector_type: str, config: Dict[str, Any], query: str) -> Dict[str, Any]:
        """Execute a query on a data source"""
        # Mock query execution
        await asyncio.sleep(0.5)  # Simulate query execution
        
        return {
            "success": True,
            "rows_affected": 100,
            "columns": ["id", "name", "email"],
            "data": [
                [1, "John Doe", "john@example.com"],
                [2, "Jane Smith", "jane@example.com"]
            ],
            "execution_time_ms": 500
        }
