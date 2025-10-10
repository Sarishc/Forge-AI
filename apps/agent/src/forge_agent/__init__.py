"""
FORGE AI Agent - LLM-powered data engineering automation

This package provides the core AI agent functionality for the FORGE platform,
including the planner-verifier-executor loop, tool registry, and connector system.
"""

__version__ = "1.0.0"
__author__ = "FORGE Team"

from .core.agent import ForgeAgent
from .core.planner import Planner
from .core.verifier import Verifier
from .core.executor import Executor
from .models.schemas import TaskPlan, Action, ProposedAction, MemoryItem
from .tools.registry import ToolRegistry
from .connectors.registry import ConnectorRegistry

__all__ = [
    "ForgeAgent",
    "Planner",
    "Verifier", 
    "Executor",
    "TaskPlan",
    "Action",
    "ProposedAction",
    "MemoryItem",
    "ToolRegistry",
    "ConnectorRegistry"
]
