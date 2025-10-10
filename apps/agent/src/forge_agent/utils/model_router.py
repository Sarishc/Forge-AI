"""
Adaptive Model Router for context-aware LLM selection.

Routes requests to appropriate models based on task complexity:
- Light models (GPT-3.5) for SQL generation, simple transformations
- Heavy models (GPT-4) for planning, debugging, complex reasoning
"""

import asyncio
import logging
from typing import Dict, List, Optional, Any, Literal
from enum import Enum

from .logger import get_logger

logger = get_logger(__name__)


class ModelTier(str, Enum):
    """Model performance tiers."""
    LIGHT = "light"  # Fast, cost-effective (GPT-3.5, Claude Haiku)
    MEDIUM = "medium"  # Balanced (GPT-3.5-16k, Claude Sonnet)
    HEAVY = "heavy"  # Most capable (GPT-4, Claude Opus)


class TaskComplexity(str, Enum):
    """Task complexity levels."""
    SIMPLE = "simple"  # SQL generation, formatting, simple queries
    MODERATE = "moderate"  # Transformation design, schema analysis
    COMPLEX = "complex"  # Planning, debugging, multi-step reasoning


class AdaptiveModelRouter:
    """
    Routes LLM requests to appropriate models based on task requirements.
    
    Features:
    - Automatic complexity assessment
    - Cost optimization
    - Fallback handling
    - Context length management
    - Performance tracking
    """
    
    def __init__(
        self,
        light_model: str = "gpt-3.5-turbo",
        medium_model: str = "gpt-3.5-turbo-16k",
        heavy_model: str = "gpt-4",
        default_tier: ModelTier = ModelTier.MEDIUM
    ):
        """
        Initialize model router.
        
        Args:
            light_model: Light-weight model identifier
            medium_model: Medium-tier model identifier
            heavy_model: Heavy-duty model identifier
            default_tier: Default tier when complexity unknown
        """
        self.models = {
            ModelTier.LIGHT: light_model,
            ModelTier.MEDIUM: medium_model,
            ModelTier.HEAVY: heavy_model
        }
        self.default_tier = default_tier
        
        # Model capabilities
        self.context_limits = {
            ModelTier.LIGHT: 4096,
            ModelTier.MEDIUM: 16384,
            ModelTier.HEAVY: 8192
        }
        
        # Cost per 1K tokens (approximate)
        self.costs = {
            ModelTier.LIGHT: 0.002,
            ModelTier.MEDIUM: 0.003,
            ModelTier.HEAVY: 0.03
        }
        
        # Performance tracking
        self.usage_stats = {tier: {"count": 0, "tokens": 0, "cost": 0.0} for tier in ModelTier}
        
        logger.info(f"Model router initialized: light={light_model}, heavy={heavy_model}")
    
    def route_request(
        self,
        task_type: str,
        context_size: Optional[int] = None,
        prefer_accuracy: bool = False,
        prefer_speed: bool = False
    ) -> str:
        """
        Route request to appropriate model.
        
        Args:
            task_type: Type of task (sql_generation, planning, debugging, etc.)
            context_size: Estimated context size in tokens
            prefer_accuracy: Prefer accuracy over cost/speed
            prefer_speed: Prefer speed over accuracy
            
        Returns:
            Model identifier to use
        """
        # Assess task complexity
        complexity = self._assess_task_complexity(task_type)
        
        # Determine required tier
        if prefer_accuracy:
            tier = ModelTier.HEAVY
        elif prefer_speed:
            tier = ModelTier.LIGHT
        else:
            tier = self._complexity_to_tier(complexity)
        
        # Check context size constraints
        if context_size:
            tier = self._ensure_context_capacity(tier, context_size)
        
        model = self.models[tier]
        
        logger.debug(f"Routing {task_type} (complexity={complexity}) to {model} (tier={tier})")
        
        return model
    
    def _assess_task_complexity(self, task_type: str) -> TaskComplexity:
        """Assess complexity of task type."""
        simple_tasks = [
            "sql_generation",
            "sql_formatting",
            "simple_query",
            "data_validation",
            "schema_extraction"
        ]
        
        moderate_tasks = [
            "transformation_design",
            "optimization",
            "schema_analysis",
            "dq_rule_generation",
            "documentation"
        ]
        
        complex_tasks = [
            "planning",
            "debugging",
            "root_cause_analysis",
            "multi_step_reasoning",
            "architecture_design",
            "error_recovery"
        ]
        
        task_lower = task_type.lower()
        
        if any(t in task_lower for t in simple_tasks):
            return TaskComplexity.SIMPLE
        elif any(t in task_lower for t in moderate_tasks):
            return TaskComplexity.MODERATE
        else:
            return TaskComplexity.COMPLEX
    
    def _complexity_to_tier(self, complexity: TaskComplexity) -> ModelTier:
        """Map complexity to model tier."""
        mapping = {
            TaskComplexity.SIMPLE: ModelTier.LIGHT,
            TaskComplexity.MODERATE: ModelTier.MEDIUM,
            TaskComplexity.COMPLEX: ModelTier.HEAVY
        }
        return mapping.get(complexity, self.default_tier)
    
    def _ensure_context_capacity(self, tier: ModelTier, context_size: int) -> ModelTier:
        """Ensure model has sufficient context capacity."""
        # If context exceeds limit, upgrade to higher tier
        while tier != ModelTier.HEAVY and context_size > self.context_limits[tier]:
            if tier == ModelTier.LIGHT:
                tier = ModelTier.MEDIUM
            elif tier == ModelTier.MEDIUM:
                tier = ModelTier.HEAVY
            else:
                break
        
        return tier
    
    def track_usage(self, tier: ModelTier, tokens_used: int):
        """Track model usage for cost/performance analysis."""
        self.usage_stats[tier]["count"] += 1
        self.usage_stats[tier]["tokens"] += tokens_used
        self.usage_stats[tier]["cost"] += (tokens_used / 1000) * self.costs[tier]
    
    def get_usage_stats(self) -> Dict[str, Any]:
        """Get usage statistics."""
        return {
            "by_tier": self.usage_stats,
            "total_cost": sum(stats["cost"] for stats in self.usage_stats.values()),
            "total_tokens": sum(stats["tokens"] for stats in self.usage_stats.values()),
            "total_requests": sum(stats["count"] for stats in self.usage_stats.values())
        }
    
    def recommend_optimization(self) -> List[str]:
        """Recommend optimizations based on usage patterns."""
        recommendations = []
        stats = self.get_usage_stats()
        
        heavy_usage = self.usage_stats[ModelTier.HEAVY]
        total_requests = stats["total_requests"]
        
        if total_requests > 0:
            heavy_ratio = heavy_usage["count"] / total_requests
            
            if heavy_ratio > 0.5:
                recommendations.append(
                    f"High heavy model usage ({heavy_ratio:.1%}). "
                    "Consider caching results or simplifying prompts."
                )
            
            if heavy_usage["cost"] > 10.0:  # $10 threshold
                recommendations.append(
                    f"Heavy model cost is ${heavy_usage['cost']:.2f}. "
                    "Review if tasks can use lighter models."
                )
        
        return recommendations


class EnhancedMemoryManager:
    """
    Enhanced memory manager with context-aware retrieval.
    
    Features:
    - Semantic search with relevance scoring
    - Temporal decay (recent memories weighted higher)
    - Context-based filtering
    - Memory consolidation
    - Automatic pruning
    """
    
    def __init__(
        self,
        max_memories: int = 10000,
        relevance_threshold: float = 0.7,
        temporal_decay_factor: float = 0.95
    ):
        """
        Initialize enhanced memory manager.
        
        Args:
            max_memories: Maximum number of memories to store
            relevance_threshold: Minimum relevance score for retrieval
            temporal_decay_factor: Factor for temporal decay (0-1)
        """
        self.max_memories = max_memories
        self.relevance_threshold = relevance_threshold
        self.temporal_decay_factor = temporal_decay_factor
        
        logger.info("Enhanced memory manager initialized")
    
    async def search_with_context(
        self,
        query: str,
        context: Dict[str, Any],
        limit: int = 10
    ) -> List[Dict[str, Any]]:
        """
        Search memories with context awareness.
        
        Args:
            query: Search query
            context: Additional context (tenant, project, task type, etc.)
            limit: Maximum number of results
            
        Returns:
            List of relevant memories with scores
        """
        # This would integrate with vector database
        # For now, return placeholder
        return []
    
    async def consolidate_memories(
        self,
        tenant_id: str,
        project_id: Optional[str] = None
    ) -> int:
        """
        Consolidate similar memories to reduce storage.
        
        Args:
            tenant_id: Tenant identifier
            project_id: Optional project identifier
            
        Returns:
            Number of memories consolidated
        """
        # Identify similar memories and merge them
        # This would use clustering/similarity algorithms
        return 0
    
    async def prune_old_memories(
        self,
        days_threshold: int = 90
    ) -> int:
        """
        Prune old, low-relevance memories.
        
        Args:
            days_threshold: Age threshold in days
            
        Returns:
            Number of memories pruned
        """
        # Remove old memories that haven't been accessed
        return 0
    
    def calculate_relevance_score(
        self,
        semantic_similarity: float,
        temporal_factor: float,
        context_match: float
    ) -> float:
        """
        Calculate composite relevance score.
        
        Args:
            semantic_similarity: Semantic similarity score (0-1)
            temporal_factor: Temporal decay factor (0-1)
            context_match: Context matching score (0-1)
            
        Returns:
            Combined relevance score
        """
        # Weighted combination
        weights = {
            "semantic": 0.5,
            "temporal": 0.2,
            "context": 0.3
        }
        
        score = (
            weights["semantic"] * semantic_similarity +
            weights["temporal"] * temporal_factor +
            weights["context"] * context_match
        )
        
        return score

