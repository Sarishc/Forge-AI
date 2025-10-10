"""
Memory management utilities for the FORGE agent.
"""

import asyncio
import logging
from typing import List, Optional, Dict, Any
import numpy as np
import asyncpg

from ..models.schemas import MemoryItem
from .logger import get_logger

logger = get_logger(__name__)


class MemoryManager:
    """Manages vector memory storage and retrieval."""
    
    def __init__(self, database_url: str = "postgresql://postgres:postgres@localhost:5432/forge_ai"):
        """Initialize the memory manager."""
        self.database_url = database_url
        self._pool: Optional[asyncpg.Pool] = None
    
    async def initialize(self) -> None:
        """Initialize database connection pool."""
        try:
            self._pool = await asyncpg.create_pool(
                self.database_url,
                min_size=1,
                max_size=10
            )
            logger.info("Memory manager initialized")
        except Exception as e:
            logger.error(f"Failed to initialize memory manager: {str(e)}")
            raise
    
    async def close(self) -> None:
        """Close database connection pool."""
        if self._pool:
            await self._pool.close()
            logger.info("Memory manager closed")
    
    async def store(
        self,
        memory_item: MemoryItem,
        tenant_id: str,
        project_id: Optional[str] = None
    ) -> str:
        """
        Store a memory item in the vector database.
        
        Args:
            memory_item: Memory item to store
            tenant_id: Tenant identifier
            project_id: Optional project identifier
            
        Returns:
            Stored item ID
        """
        if not self._pool:
            await self.initialize()
        
        async with self._pool.acquire() as conn:
            # Generate embedding if not provided
            if not memory_item.embedding:
                embedding = await self._generate_embedding(memory_item.content)
            else:
                embedding = memory_item.embedding
            
            # Store in database
            await conn.execute("""
                INSERT INTO memory (id, kind, content, metadata, embedding, tenant_id, project_id, created_at)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            """, 
                memory_item.id,
                memory_item.kind,
                memory_item.content,
                memory_item.metadata,
                embedding.tolist() if isinstance(embedding, np.ndarray) else embedding,
                tenant_id,
                project_id,
                memory_item.created_at
            )
            
            logger.info(f"Stored memory item {memory_item.id}")
            return memory_item.id
    
    async def search(
        self,
        query: str,
        tenant_id: str,
        project_id: Optional[str] = None,
        kind: Optional[str] = None,
        limit: int = 10
    ) -> List[MemoryItem]:
        """
        Search for similar memory items.
        
        Args:
            query: Search query
            tenant_id: Tenant identifier
            project_id: Optional project identifier
            kind: Optional memory item kind filter
            limit: Maximum number of results
            
        Returns:
            List of similar memory items
        """
        if not self._pool:
            await self.initialize()
        
        # Generate query embedding
        query_embedding = await self._generate_embedding(query)
        
        async with self._pool.acquire() as conn:
            # Build query
            where_conditions = ["tenant_id = $1"]
            params = [tenant_id]
            param_count = 1
            
            if project_id:
                param_count += 1
                where_conditions.append(f"project_id = ${param_count}")
                params.append(project_id)
            
            if kind:
                param_count += 1
                where_conditions.append(f"kind = ${param_count}")
                params.append(kind)
            
            where_clause = " AND ".join(where_conditions)
            
            # Execute similarity search
            rows = await conn.fetch(f"""
                SELECT id, kind, content, metadata, created_at
                FROM memory
                WHERE {where_clause}
                ORDER BY embedding <-> ${param_count + 1}
                LIMIT ${param_count + 2}
            """, *params, query_embedding.tolist() if isinstance(query_embedding, np.ndarray) else query_embedding, limit)
            
            # Convert to MemoryItem objects
            results = []
            for row in rows:
                memory_item = MemoryItem(
                    id=row['id'],
                    kind=row['kind'],
                    content=row['content'],
                    metadata=row['metadata'],
                    created_at=row['created_at']
                )
                results.append(memory_item)
            
            logger.info(f"Found {len(results)} similar memory items")
            return results
    
    async def get_by_id(self, item_id: str, tenant_id: str) -> Optional[MemoryItem]:
        """Get a memory item by ID."""
        if not self._pool:
            await self.initialize()
        
        async with self._pool.acquire() as conn:
            row = await conn.fetchrow("""
                SELECT id, kind, content, metadata, created_at
                FROM memory
                WHERE id = $1 AND tenant_id = $2
            """, item_id, tenant_id)
            
            if row:
                return MemoryItem(
                    id=row['id'],
                    kind=row['kind'],
                    content=row['content'],
                    metadata=row['metadata'],
                    created_at=row['created_at']
                )
            
            return None
    
    async def delete(self, item_id: str, tenant_id: str) -> bool:
        """Delete a memory item by ID."""
        if not self._pool:
            await self.initialize()
        
        async with self._pool.acquire() as conn:
            result = await conn.execute("""
                DELETE FROM memory
                WHERE id = $1 AND tenant_id = $2
            """, item_id, tenant_id)
            
            deleted = int(result.split()[-1]) > 0
            if deleted:
                logger.info(f"Deleted memory item {item_id}")
            
            return deleted
    
    async def _generate_embedding(self, text: str) -> List[float]:
        """Generate embedding for text."""
        # In a real implementation, this would use OpenAI's embedding API
        # For demo purposes, we'll generate a random embedding
        import random
        random.seed(hash(text) % 2**32)
        return [random.uniform(-1, 1) for _ in range(1536)]
    
    async def health_check(self) -> Dict[str, Any]:
        """Perform health check."""
        try:
            if not self._pool:
                await self.initialize()
            
            async with self._pool.acquire() as conn:
                await conn.execute("SELECT 1")
            
            return {"status": "healthy"}
        except Exception as e:
            return {"status": "unhealthy", "error": str(e)}
