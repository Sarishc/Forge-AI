"""
Connector implementations for FORGE AI Agent
"""

import asyncio
import logging
from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional, AsyncGenerator
import asyncpg
import pymongo
import redis
from sqlalchemy import create_engine, text
from sqlalchemy.ext.asyncio import create_async_engine

logger = logging.getLogger(__name__)


class Connector(ABC):
    """Base connector interface"""
    
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.connection = None
    
    @abstractmethod
    async def test_connection(self) -> Dict[str, Any]:
        """Test the connection to the data source"""
        pass
    
    @abstractmethod
    async def get_schema(self, database: str = None, table: str = None) -> Dict[str, Any]:
        """Get schema information"""
        pass
    
    @abstractmethod
    async def execute_query(self, query: str) -> Dict[str, Any]:
        """Execute a query"""
        pass
    
    @abstractmethod
    async def execute_ddl(self, ddl: str) -> Dict[str, Any]:
        """Execute DDL statements"""
        pass
    
    @abstractmethod
    async def stream_logs(self, run_id: str) -> AsyncGenerator[str, None]:
        """Stream logs for a run"""
        pass


class PostgresConnector(Connector):
    """PostgreSQL connector"""
    
    async def test_connection(self) -> Dict[str, Any]:
        """Test PostgreSQL connection"""
        try:
            connection = await asyncpg.connect(
                host=self.config.get('host', 'localhost'),
                port=self.config.get('port', 5432),
                user=self.config.get('user'),
                password=self.config.get('password'),
                database=self.config.get('database', 'postgres')
            )
            
            version = await connection.fetchval('SELECT version()')
            await connection.close()
            
            return {
                "success": True,
                "message": "Connected to PostgreSQL",
                "version": version,
                "capabilities": ["read", "write", "schema", "migration"]
            }
        except Exception as e:
            return {
                "success": False,
                "message": f"Failed to connect to PostgreSQL: {str(e)}"
            }
    
    async def get_schema(self, database: str = None, table: str = None) -> Dict[str, Any]:
        """Get PostgreSQL schema"""
        try:
            connection = await asyncpg.connect(
                host=self.config.get('host', 'localhost'),
                port=self.config.get('port', 5432),
                user=self.config.get('user'),
                password=self.config.get('password'),
                database=self.config.get('database', 'postgres')
            )
            
            if table:
                # Get specific table schema
                query = """
                SELECT 
                    column_name, 
                    data_type, 
                    is_nullable,
                    column_default
                FROM information_schema.columns 
                WHERE table_name = $1
                ORDER BY ordinal_position
                """
                columns = await connection.fetch(query, table)
                
                schema = {
                    "database": database or self.config.get('database', 'postgres'),
                    "table": table,
                    "columns": [
                        {
                            "name": col['column_name'],
                            "type": col['data_type'],
                            "nullable": col['is_nullable'] == 'YES',
                            "default": col['column_default']
                        }
                        for col in columns
                    ]
                }
            else:
                # Get all tables
                query = """
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public'
                ORDER BY table_name
                """
                tables = await connection.fetch(query)
                
                schema = {
                    "database": database or self.config.get('database', 'postgres'),
                    "tables": [{"name": table['table_name']} for table in tables]
                }
            
            await connection.close()
            return schema
            
        except Exception as e:
            logger.error(f"Failed to get PostgreSQL schema: {str(e)}")
            return {"error": str(e)}
    
    async def execute_query(self, query: str) -> Dict[str, Any]:
        """Execute a PostgreSQL query"""
        try:
            connection = await asyncpg.connect(
                host=self.config.get('host', 'localhost'),
                port=self.config.get('port', 5432),
                user=self.config.get('user'),
                password=self.config.get('password'),
                database=self.config.get('database', 'postgres')
            )
            
            # Check if it's a SELECT query
            if query.strip().upper().startswith('SELECT'):
                rows = await connection.fetch(query)
                columns = list(rows[0].keys()) if rows else []
                data = [list(row) for row in rows]
                
                result = {
                    "success": True,
                    "rows_affected": len(rows),
                    "columns": columns,
                    "data": data
                }
            else:
                # For non-SELECT queries
                result = await connection.execute(query)
                result = {
                    "success": True,
                    "rows_affected": int(result.split()[-1]) if result.split()[-1].isdigit() else 0,
                    "message": result
                }
            
            await connection.close()
            return result
            
        except Exception as e:
            logger.error(f"Failed to execute PostgreSQL query: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }
    
    async def execute_ddl(self, ddl: str) -> Dict[str, Any]:
        """Execute DDL statements"""
        try:
            connection = await asyncpg.connect(
                host=self.config.get('host', 'localhost'),
                port=self.config.get('port', 5432),
                user=self.config.get('user'),
                password=self.config.get('password'),
                database=self.config.get('database', 'postgres')
            )
            
            # Execute DDL
            result = await connection.execute(ddl)
            
            await connection.close()
            
            return {
                "success": True,
                "message": result or "DDL executed successfully"
            }
            
        except Exception as e:
            logger.error(f"Failed to execute PostgreSQL DDL: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }
    
    async def stream_logs(self, run_id: str) -> AsyncGenerator[str, None]:
        """Stream logs for a run"""
        # Mock log streaming
        for i in range(10):
            yield f"PostgreSQL log {i+1} for run {run_id}"
            await asyncio.sleep(1)


class MongoConnector(Connector):
    """MongoDB connector"""
    
    async def test_connection(self) -> Dict[str, Any]:
        """Test MongoDB connection"""
        try:
            client = pymongo.MongoClient(
                host=self.config.get('host', 'localhost'),
                port=self.config.get('port', 27017),
                username=self.config.get('username'),
                password=self.config.get('password')
            )
            
            # Test connection
            client.admin.command('ping')
            version = client.server_info()['version']
            client.close()
            
            return {
                "success": True,
                "message": "Connected to MongoDB",
                "version": version,
                "capabilities": ["read", "write", "schema"]
            }
        except Exception as e:
            return {
                "success": False,
                "message": f"Failed to connect to MongoDB: {str(e)}"
            }
    
    async def get_schema(self, database: str = None, table: str = None) -> Dict[str, Any]:
        """Get MongoDB schema"""
        try:
            client = pymongo.MongoClient(
                host=self.config.get('host', 'localhost'),
                port=self.config.get('port', 27017),
                username=self.config.get('username'),
                password=self.config.get('password')
            )
            
            db_name = database or self.config.get('database', 'test')
            db = client[db_name]
            
            if table:
                # Get collection schema (sample document)
                collection = db[table]
                sample = collection.find_one()
                
                schema = {
                    "database": db_name,
                    "collection": table,
                    "sample_document": sample,
                    "count": collection.count_documents({})
                }
            else:
                # Get all collections
                collections = db.list_collection_names()
                
                schema = {
                    "database": db_name,
                    "collections": [
                        {
                            "name": name,
                            "count": db[name].count_documents({})
                        }
                        for name in collections
                    ]
                }
            
            client.close()
            return schema
            
        except Exception as e:
            logger.error(f"Failed to get MongoDB schema: {str(e)}")
            return {"error": str(e)}
    
    async def execute_query(self, query: str) -> Dict[str, Any]:
        """Execute a MongoDB query (aggregation pipeline)"""
        try:
            client = pymongo.MongoClient(
                host=self.config.get('host', 'localhost'),
                port=self.config.get('port', 27017),
                username=self.config.get('username'),
                password=self.config.get('password')
            )
            
            db_name = self.config.get('database', 'test')
            db = client[db_name]
            
            # Parse query as aggregation pipeline
            import json
            pipeline = json.loads(query)
            
            # Execute aggregation
            collection = db[pipeline[0]['$collection']]
            results = list(collection.aggregate(pipeline[1:]))
            
            client.close()
            
            return {
                "success": True,
                "rows_affected": len(results),
                "data": results
            }
            
        except Exception as e:
            logger.error(f"Failed to execute MongoDB query: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }
    
    async def execute_ddl(self, ddl: str) -> Dict[str, Any]:
        """Execute DDL statements (MongoDB operations)"""
        try:
            # MongoDB doesn't have traditional DDL, so we'll simulate
            return {
                "success": True,
                "message": "MongoDB operation completed (simulated)"
            }
            
        except Exception as e:
            logger.error(f"Failed to execute MongoDB DDL: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }
    
    async def stream_logs(self, run_id: str) -> AsyncGenerator[str, None]:
        """Stream logs for a run"""
        # Mock log streaming
        for i in range(10):
            yield f"MongoDB log {i+1} for run {run_id}"
            await asyncio.sleep(1)


class RedisConnector(Connector):
    """Redis connector for caching and queues"""
    
    async def test_connection(self) -> Dict[str, Any]:
        """Test Redis connection"""
        try:
            client = redis.Redis(
                host=self.config.get('host', 'localhost'),
                port=self.config.get('port', 6379),
                password=self.config.get('password'),
                db=self.config.get('database', 0)
            )
            
            # Test connection
            client.ping()
            info = client.info()
            
            return {
                "success": True,
                "message": "Connected to Redis",
                "version": info.get('redis_version'),
                "capabilities": ["cache", "queue", "pubsub"]
            }
        except Exception as e:
            return {
                "success": False,
                "message": f"Failed to connect to Redis: {str(e)}"
            }
    
    async def get_schema(self, database: str = None, table: str = None) -> Dict[str, Any]:
        """Get Redis schema (keys)"""
        try:
            client = redis.Redis(
                host=self.config.get('host', 'localhost'),
                port=self.config.get('port', 6379),
                password=self.config.get('password'),
                db=self.config.get('database', 0)
            )
            
            # Get all keys
            keys = client.keys('*')
            
            return {
                "database": database or f"db{self.config.get('database', 0)}",
                "keys": [{"name": key.decode() if isinstance(key, bytes) else key} for key in keys[:100]]  # Limit to 100 keys
            }
            
        except Exception as e:
            logger.error(f"Failed to get Redis schema: {str(e)}")
            return {"error": str(e)}
    
    async def execute_query(self, query: str) -> Dict[str, Any]:
        """Execute a Redis command"""
        try:
            client = redis.Redis(
                host=self.config.get('host', 'localhost'),
                port=self.config.get('port', 6379),
                password=self.config.get('password'),
                db=self.config.get('database', 0)
            )
            
            # Parse and execute Redis command
            parts = query.split()
            command = parts[0].upper()
            args = parts[1:] if len(parts) > 1 else []
            
            result = client.execute_command(command, *args)
            
            return {
                "success": True,
                "command": command,
                "result": str(result) if result else "OK"
            }
            
        except Exception as e:
            logger.error(f"Failed to execute Redis command: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }
    
    async def execute_ddl(self, ddl: str) -> Dict[str, Any]:
        """Execute DDL statements (Redis operations)"""
        return await self.execute_query(ddl)
    
    async def stream_logs(self, run_id: str) -> AsyncGenerator[str, None]:
        """Stream logs for a run"""
        # Mock log streaming
        for i in range(10):
            yield f"Redis log {i+1} for run {run_id}"
            await asyncio.sleep(1)


# Mock connectors for demo purposes
class SnowflakeConnector(Connector):
    """Mock Snowflake connector"""
    
    async def test_connection(self) -> Dict[str, Any]:
        return {
            "success": True,
            "message": "Connected to Snowflake (mock)",
            "version": "7.0.0",
            "capabilities": ["read", "write", "schema", "migration"]
        }
    
    async def get_schema(self, database: str = None, table: str = None) -> Dict[str, Any]:
        return {
            "database": database or "DEMO_DB",
            "tables": [
                {
                    "name": "users",
                    "columns": [
                        {"name": "id", "type": "NUMBER", "nullable": False},
                        {"name": "name", "type": "VARCHAR", "nullable": True},
                        {"name": "email", "type": "VARCHAR", "nullable": True}
                    ]
                }
            ]
        }
    
    async def execute_query(self, query: str) -> Dict[str, Any]:
        return {
            "success": True,
            "rows_affected": 100,
            "columns": ["id", "name", "email"],
            "data": [[1, "John Doe", "john@example.com"]]
        }
    
    async def execute_ddl(self, ddl: str) -> Dict[str, Any]:
        return {"success": True, "message": "Snowflake DDL executed (mock)"}
    
    async def stream_logs(self, run_id: str) -> AsyncGenerator[str, None]:
        for i in range(5):
            yield f"Snowflake log {i+1} for run {run_id}"
            await asyncio.sleep(1)


class DatabricksConnector(Connector):
    """Mock Databricks connector"""
    
    async def test_connection(self) -> Dict[str, Any]:
        return {
            "success": True,
            "message": "Connected to Databricks (mock)",
            "version": "14.0.0",
            "capabilities": ["read", "write", "schema", "jobs"]
        }
    
    async def get_schema(self, database: str = None, table: str = None) -> Dict[str, Any]:
        return {
            "database": database or "default",
            "tables": [
                {
                    "name": "events",
                    "columns": [
                        {"name": "event_id", "type": "BIGINT", "nullable": False},
                        {"name": "timestamp", "type": "TIMESTAMP", "nullable": False},
                        {"name": "user_id", "type": "STRING", "nullable": True}
                    ]
                }
            ]
        }
    
    async def execute_query(self, query: str) -> Dict[str, Any]:
        return {
            "success": True,
            "rows_affected": 50,
            "columns": ["event_id", "timestamp", "user_id"],
            "data": [[1, "2024-01-01 10:00:00", "user123"]]
        }
    
    async def execute_ddl(self, ddl: str) -> Dict[str, Any]:
        return {"success": True, "message": "Databricks DDL executed (mock)"}
    
    async def stream_logs(self, run_id: str) -> AsyncGenerator[str, None]:
        for i in range(8):
            yield f"Databricks log {i+1} for run {run_id}"
            await asyncio.sleep(1)
