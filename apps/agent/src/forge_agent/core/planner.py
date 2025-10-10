"""
Task planner for generating execution plans from natural language prompts.
"""

import asyncio
import json
import logging
from typing import Dict, List, Optional, Any
from datetime import datetime

from ..models.schemas import TaskPlan, Action, ProposedAction, JobType, RiskLevel
from ..tools.registry import ToolRegistry
from ..connectors.registry import ConnectorRegistry
from ..utils.llm import LLMClient
from ..utils.logger import get_logger

logger = get_logger(__name__)


class Planner:
    """
    Planner component that generates task plans from natural language prompts.
    """
    
    def __init__(self, llm_client: Optional[LLMClient] = None):
        """Initialize the planner with LLM client."""
        self.llm_client = llm_client or LLMClient()
        self._planning_templates = self._load_planning_templates()
    
    async def generate_plan(
        self,
        prompt: str,
        context: Dict[str, Any],
        tool_registry: ToolRegistry,
        connector_registry: ConnectorRegistry
    ) -> TaskPlan:
        """
        Generate a task plan from a natural language prompt.
        
        Args:
            prompt: Natural language description of the task
            context: Additional context including memory, schemas, etc.
            tool_registry: Available tools
            connector_registry: Available connectors
            
        Returns:
            Generated task plan
        """
        logger.info(f"Generating plan for prompt: {prompt[:100]}...")
        
        # Prepare planning context
        planning_context = self._prepare_planning_context(
            prompt=prompt,
            context=context,
            tool_registry=tool_registry,
            connector_registry=connector_registry
        )
        
        # Generate plan using LLM
        plan_json = await self._generate_plan_with_llm(planning_context)
        
        # Parse and validate plan
        task_plan = self._parse_plan(plan_json)
        
        # Enhance plan with additional metadata
        task_plan = await self._enhance_plan(task_plan, context)
        
        logger.info(f"Generated plan with {len(task_plan.actions)} actions, risk level: {task_plan.risk_level}")
        return task_plan
    
    async def revise_plan(
        self,
        original_plan: TaskPlan,
        feedback: str,
        context: Dict[str, Any]
    ) -> TaskPlan:
        """
        Revise a plan based on verification feedback.
        
        Args:
            original_plan: Original task plan
            feedback: Verification feedback
            context: Planning context
            
        Returns:
            Revised task plan
        """
        logger.info(f"Revising plan based on feedback: {feedback[:100]}...")
        
        revision_prompt = self._create_revision_prompt(original_plan, feedback, context)
        
        # Generate revised plan
        revised_plan_json = await self._generate_plan_with_llm({
            "prompt": revision_prompt,
            "context": context
        })
        
        # Parse revised plan
        revised_plan = self._parse_plan(revised_plan_json)
        
        logger.info(f"Plan revised with {len(revised_plan.actions)} actions")
        return revised_plan
    
    def _prepare_planning_context(
        self,
        prompt: str,
        context: Dict[str, Any],
        tool_registry: ToolRegistry,
        connector_registry: ConnectorRegistry
    ) -> Dict[str, Any]:
        """Prepare context for planning."""
        return {
            "prompt": prompt,
            "tenant_id": context.get("tenant_id"),
            "project_id": context.get("project_id"),
            "memory": [
                {
                    "kind": item.kind,
                    "content": item.content,
                    "metadata": item.metadata
                }
                for item in context.get("memory", [])
            ],
            "available_tools": [
                {
                    "name": tool.name,
                    "description": tool.description,
                    "parameters": tool.parameters
                }
                for tool in tool_registry.list_tools()
            ],
            "available_connectors": [
                {
                    "type": connector.type,
                    "name": connector.name,
                    "capabilities": connector.capabilities
                }
                for connector in connector_registry.list_connectors()
            ],
            "schemas": context.get("schemas", {}),
            "previous_runs": context.get("previous_runs", [])
        }
    
    async def _generate_plan_with_llm(self, context: Dict[str, Any]) -> Dict[str, Any]:
        """Generate plan using LLM."""
        system_prompt = self._create_system_prompt()
        user_prompt = self._create_user_prompt(context)
        
        response = await self.llm_client.generate_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model=context.get("model", "gpt-4")
        )
        
        try:
            return json.loads(response)
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse LLM response as JSON: {e}")
            # Fallback to template-based planning
            return self._generate_fallback_plan(context)
    
    def _create_system_prompt(self) -> str:
        """Create system prompt for planning."""
        return """You are a data engineering AI assistant that creates detailed execution plans from natural language prompts.

Your task is to analyze the user's request and create a structured plan with specific actions that can be executed by data engineering tools and connectors.

PLAN STRUCTURE:
- summary: High-level description of what the plan accomplishes
- actions: List of specific actions to execute
- risk_level: Overall risk level (low/medium/high)
- requires_approval: Whether the plan requires human approval
- proposed_actions: Actions that need approval with impact estimates
- estimated_duration: Estimated execution time in seconds
- estimated_cost: Estimated cost (if applicable)

ACTION TYPES:
- MIGRATION_EXPAND_CONTRACT: Schema migrations with expand/contract pattern
- BACKFILL_CHUNKED: Idempotent data backfills in chunks
- PIPELINE_CREATE_OR_EDIT: Create or modify data pipelines
- DQ_CHECKS: Data quality validation checks
- DEBUG_FIX: Debug and fix data issues
- CDC_INGEST: Change data capture ingestion

Each action must have:
- id: Unique identifier
- type: Action type from above
- description: Clear description of what the action does
- config: Configuration parameters for the action
- dependencies: List of action IDs this action depends on (optional)

For actions that modify data or schema, include proposed_actions with:
- id: Unique identifier
- type: Action type
- description: What will be executed
- sql/ddl/dag: The actual code to execute
- impact_estimate: Estimated impact (rows affected, tables affected, downtime)

Return your response as valid JSON matching this structure."""
    
    def _create_user_prompt(self, context: Dict[str, Any]) -> str:
        """Create user prompt for planning."""
        prompt = f"Create a data engineering execution plan for: {context['prompt']}\n\n"
        
        if context.get("memory"):
            prompt += "RELEVANT MEMORY:\n"
            for item in context["memory"][:5]:  # Limit to top 5 memory items
                prompt += f"- {item['kind']}: {item['content']}\n"
            prompt += "\n"
        
        if context.get("available_tools"):
            prompt += "AVAILABLE TOOLS:\n"
            for tool in context["available_tools"]:
                prompt += f"- {tool['name']}: {tool['description']}\n"
            prompt += "\n"
        
        if context.get("available_connectors"):
            prompt += "AVAILABLE CONNECTORS:\n"
            for connector in context["available_connectors"]:
                prompt += f"- {connector['type']}: {connector['name']}\n"
            prompt += "\n"
        
        if context.get("schemas"):
            prompt += "CURRENT SCHEMAS:\n"
            for schema_name, schema_info in list(context["schemas"].items())[:3]:
                prompt += f"- {schema_name}: {schema_info}\n"
            prompt += "\n"
        
        prompt += "Generate a detailed execution plan in JSON format."
        
        return prompt
    
    def _create_revision_prompt(
        self,
        original_plan: TaskPlan,
        feedback: str,
        context: Dict[str, Any]
    ) -> str:
        """Create revision prompt based on verification feedback."""
        return f"""The following execution plan was generated but failed verification:

ORIGINAL PLAN:
{original_plan.json(indent=2)}

VERIFICATION FEEDBACK:
{feedback}

Please revise the plan to address the verification issues while maintaining the original intent: {context.get('prompt', '')}

Generate a revised execution plan in JSON format."""
    
    def _parse_plan(self, plan_json: Dict[str, Any]) -> TaskPlan:
        """Parse and validate plan JSON."""
        try:
            # Validate required fields
            required_fields = ["summary", "actions", "risk_level"]
            for field in required_fields:
                if field not in plan_json:
                    raise ValueError(f"Missing required field: {field}")
            
            # Parse actions
            actions = []
            for action_data in plan_json["actions"]:
                action = Action(
                    id=action_data["id"],
                    type=JobType(action_data["type"]),
                    description=action_data["description"],
                    config=action_data.get("config", {}),
                    dependencies=action_data.get("dependencies")
                )
                actions.append(action)
            
            # Parse proposed actions if present
            proposed_actions = []
            for proposed_data in plan_json.get("proposed_actions", []):
                proposed_action = ProposedAction(
                    id=proposed_data["id"],
                    type=proposed_data["type"],
                    description=proposed_data["description"],
                    sql=proposed_data.get("sql"),
                    ddl=proposed_data.get("ddl"),
                    dag=proposed_data.get("dag"),
                    impact_estimate=proposed_data["impact_estimate"]
                )
                proposed_actions.append(proposed_action)
            
            # Create task plan
            task_plan = TaskPlan(
                summary=plan_json["summary"],
                actions=actions,
                risk_level=RiskLevel(plan_json["risk_level"]),
                requires_approval=plan_json.get("requires_approval", False),
                proposed_actions=proposed_actions,
                estimated_duration=plan_json.get("estimated_duration"),
                estimated_cost=plan_json.get("estimated_cost"),
                dependencies=plan_json.get("dependencies")
            )
            
            return task_plan
            
        except Exception as e:
            logger.error(f"Failed to parse plan: {e}")
            raise ValueError(f"Invalid plan format: {e}")
    
    async def _enhance_plan(self, task_plan: TaskPlan, context: Dict[str, Any]) -> TaskPlan:
        """Enhance plan with additional metadata and validation."""
        # Determine if approval is required based on risk level and action types
        if task_plan.risk_level in [RiskLevel.HIGH, RiskLevel.MEDIUM]:
            task_plan.requires_approval = True
        
        # Add high-risk actions to proposed_actions if not already present
        for action in task_plan.actions:
            if action.type in [JobType.MIGRATION_EXPAND_CONTRACT, JobType.BACKFILL_CHUNKED]:
                # Check if already in proposed_actions
                if not any(pa.id == action.id for pa in task_plan.proposed_actions):
                    proposed_action = ProposedAction(
                        id=f"proposed_{action.id}",
                        type=action.type.value,
                        description=action.description,
                        impact_estimate={
                            "rows_affected": None,
                            "tables_affected": [],
                            "downtime": None
                        }
                    )
                    task_plan.proposed_actions.append(proposed_action)
        
        return task_plan
    
    def _generate_fallback_plan(self, context: Dict[str, Any]) -> Dict[str, Any]:
        """Generate a fallback plan when LLM fails."""
        prompt = context["prompt"].lower()
        
        # Simple keyword-based planning
        if "migration" in prompt or "schema" in prompt:
            return {
                "summary": "Schema migration task",
                "actions": [
                    {
                        "id": "migration_1",
                        "type": "MIGRATION_EXPAND_CONTRACT",
                        "description": "Execute schema migration",
                        "config": {}
                    }
                ],
                "risk_level": "high",
                "requires_approval": True,
                "proposed_actions": [],
                "estimated_duration": 300
            }
        
        elif "backfill" in prompt or "data" in prompt:
            return {
                "summary": "Data backfill task",
                "actions": [
                    {
                        "id": "backfill_1",
                        "type": "BACKFILL_CHUNKED",
                        "description": "Execute data backfill",
                        "config": {}
                    }
                ],
                "risk_level": "medium",
                "requires_approval": True,
                "proposed_actions": [],
                "estimated_duration": 600
            }
        
        else:
            return {
                "summary": "General data engineering task",
                "actions": [
                    {
                        "id": "task_1",
                        "type": "DEBUG_FIX",
                        "description": "Execute data engineering task",
                        "config": {}
                    }
                ],
                "risk_level": "low",
                "requires_approval": False,
                "proposed_actions": [],
                "estimated_duration": 120
            }
    
    def _load_planning_templates(self) -> Dict[str, Any]:
        """Load planning templates for different task types."""
        return {
            "migration": {
                "summary_template": "Migrate {target} schema to add/remove {changes}",
                "actions": [
                    {
                        "type": "MIGRATION_EXPAND_CONTRACT",
                        "config_template": {
                            "target_schema": "{target}",
                            "changes": "{changes}",
                            "expand_contract": True
                        }
                    }
                ]
            },
            "backfill": {
                "summary_template": "Backfill {table} with data from {source}",
                "actions": [
                    {
                        "type": "BACKFILL_CHUNKED",
                        "config_template": {
                            "target_table": "{table}",
                            "source": "{source}",
                            "chunk_size": 10000
                        }
                    }
                ]
            }
        }
    
    async def health_check(self) -> Dict[str, Any]:
        """Perform health check."""
        try:
            # Test LLM connectivity
            await self.llm_client.health_check()
            return {"status": "healthy", "llm": "connected"}
        except Exception as e:
            return {"status": "unhealthy", "error": str(e)}
