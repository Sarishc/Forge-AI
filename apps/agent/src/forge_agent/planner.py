"""
LLM-powered task planner for FORGE AI Agent
"""

import json
from typing import List, Dict, Any, Optional
from openai import AsyncOpenAI
from .models import TaskPlan, Action, ActionType, RiskLevel, RenderedAction
from .tools import ToolRegistry


class TaskPlanner:
    """LLM-powered task planner that converts natural language to executable plans"""
    
    def __init__(self, openai_api_key: str, tool_registry: ToolRegistry):
        self.client = AsyncOpenAI(api_key=openai_api_key)
        self.tool_registry = tool_registry
        
    async def plan_task(self, prompt: str, context: Dict[str, Any]) -> TaskPlan:
        """
        Convert natural language prompt to a structured task plan
        """
        system_prompt = self._build_system_prompt(context)
        
        response = await self.client.chat.completions.create(
            model="gpt-4",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt}
            ],
            tools=self._get_tool_definitions(),
            tool_choice="auto",
            temperature=0.1,
        )
        
        # Process the response and tool calls
        plan = await self._process_llm_response(response, prompt, context)
        return plan
    
    def _build_system_prompt(self, context: Dict[str, Any]) -> str:
        """Build the system prompt with context"""
        return f"""
You are FORGE, an AI Data Engineer that helps users automate data engineering tasks.

CONTEXT:
- Available connectors: {context.get('connectors', [])}
- Safe mode enabled: {context.get('safe_mode', True)}
- Project environment: {context.get('env', 'DEV')}

CAPABILITIES:
- Schema migrations (expand/contract patterns)
- Idempotent backfills with chunking
- Pipeline creation (Airflow DAGs, Databricks Jobs)
- Data quality checks
- Debugging and self-healing
- Safe mode approvals for destructive operations

SAFE MODE RULES:
- DDL operations (CREATE, ALTER, DROP) require approval
- Large DML operations (>100k rows) require approval
- Terminal/OS commands are forbidden
- External connections require approval

PLANNING APPROACH:
1. Analyze the user's request
2. Break it down into atomic actions
3. Assess risk level and approval requirements
4. Generate detailed SQL/code diffs
5. Provide data impact estimates

Always prioritize safety and provide clear explanations for all proposed actions.
"""
    
    def _get_tool_definitions(self) -> List[Dict[str, Any]]:
        """Get OpenAI tool definitions for the available tools"""
        return [
            {
                "type": "function",
                "function": {
                    "name": "sql_generate",
                    "description": "Generate SQL for a given schema and intent",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "schema": {"type": "string", "description": "Database schema description"},
                            "intent": {"type": "string", "description": "What the SQL should accomplish"},
                            "dialect": {"type": "string", "description": "SQL dialect (postgres, mysql, snowflake)"}
                        },
                        "required": ["schema", "intent"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "sql_diff",
                    "description": "Generate SQL diff between current and target schema",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "current_schema": {"type": "string", "description": "Current database schema"},
                            "target_schema": {"type": "string", "description": "Target database schema"},
                            "dialect": {"type": "string", "description": "SQL dialect"}
                        },
                        "required": ["current_schema", "target_schema"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "migration_plan",
                    "description": "Plan a migration with expand/contract pattern",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "change_description": {"type": "string", "description": "Description of the schema change"},
                            "current_schema": {"type": "string", "description": "Current schema"},
                            "target_schema": {"type": "string", "description": "Target schema"}
                        },
                        "required": ["change_description", "current_schema", "target_schema"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "backfill_plan",
                    "description": "Plan a chunked backfill operation",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "source_query": {"type": "string", "description": "Query to select source data"},
                            "target_table": {"type": "string", "description": "Target table for backfill"},
                            "chunk_size": {"type": "integer", "description": "Rows per chunk", "default": 10000},
                            "idempotency_keys": {"type": "array", "items": {"type": "string"}, "description": "Keys for idempotency"}
                        },
                        "required": ["source_query", "target_table"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "dq_expectations",
                    "description": "Generate data quality expectations",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "table_schema": {"type": "string", "description": "Table schema to check"},
                            "expectations": {"type": "array", "items": {"type": "string"}, "description": "List of expectations (not_null, unique, range, etc.)"}
                        },
                        "required": ["table_schema", "expectations"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "pipeline_create",
                    "description": "Create a pipeline specification",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "pipeline_type": {"type": "string", "enum": ["airflow_dag", "databricks_job"], "description": "Type of pipeline"},
                            "description": {"type": "string", "description": "Pipeline description"},
                            "tasks": {"type": "array", "items": {"type": "string"}, "description": "List of tasks"}
                        },
                        "required": ["pipeline_type", "description", "tasks"]
                    }
                }
            }
        ]
    
    async def _process_llm_response(self, response, prompt: str, context: Dict[str, Any]) -> TaskPlan:
        """Process the LLM response and tool calls to create a TaskPlan"""
        message = response.choices[0].message
        
        # Execute tool calls
        actions = []
        rendered_actions = []
        
        if message.tool_calls:
            for tool_call in message.tool_calls:
                tool_name = tool_call.function.name
                tool_args = json.loads(tool_call.function.arguments)
                
                # Call the appropriate tool
                result = await self._call_tool(tool_name, tool_args, context)
                
                # Convert tool result to action
                action = self._tool_result_to_action(tool_name, tool_args, result)
                if action:
                    actions.append(action)
                
                # Create rendered action for approval
                rendered_action = self._create_rendered_action(tool_name, tool_args, result)
                if rendered_action:
                    rendered_actions.append(rendered_action)
        
        # Determine overall risk level and approval requirements
        risk_level = self._assess_risk_level(actions)
        requires_approval = self._requires_approval(actions, context)
        
        # Generate summary
        summary = self._generate_summary(prompt, actions)
        
        return TaskPlan(
            summary=summary,
            actions=actions,
            risk_level=risk_level,
            requires_approval=requires_approval,
            proposed_actions=rendered_actions,
            estimated_duration=self._estimate_duration(actions),
            dependencies=self._identify_dependencies(actions)
        )
    
    async def _call_tool(self, tool_name: str, args: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
        """Call a specific tool and return the result"""
        try:
            if tool_name == "sql_generate":
                return await self.tool_registry.sql_generate(args["schema"], args["intent"], args.get("dialect", "postgres"))
            elif tool_name == "sql_diff":
                return await self.tool_registry.sql_diff(args["current_schema"], args["target_schema"], args.get("dialect", "postgres"))
            elif tool_name == "migration_plan":
                return await self.tool_registry.migration_plan(args["change_description"], args["current_schema"], args["target_schema"])
            elif tool_name == "backfill_plan":
                return await self.tool_registry.backfill_plan(args["source_query"], args["target_table"], args.get("chunk_size", 10000), args.get("idempotency_keys", []))
            elif tool_name == "dq_expectations":
                return await self.tool_registry.dq_expectations(args["table_schema"], args["expectations"])
            elif tool_name == "pipeline_create":
                return await self.tool_registry.pipeline_create(args["pipeline_type"], args["description"], args["tasks"])
            else:
                return {"error": f"Unknown tool: {tool_name}"}
        except Exception as e:
            return {"error": str(e)}
    
    def _tool_result_to_action(self, tool_name: str, args: Dict[str, Any], result: Dict[str, Any]) -> Optional[Action]:
        """Convert tool result to an Action"""
        if "error" in result:
            return None
        
        # This would be expanded based on the specific tool results
        # For now, return a basic action structure
        if tool_name in ["migration_plan", "sql_diff"]:
            return Action(
                type=ActionType.MIGRATION_EXPAND_CONTRACT,
                config=result,
                requires_approval=True
            )
        elif tool_name == "backfill_plan":
            return Action(
                type=ActionType.BACKFILL_CHUNKED,
                config=result,
                requires_approval=True
            )
        elif tool_name == "pipeline_create":
            return Action(
                type=ActionType.PIPELINE_CREATE_OR_EDIT,
                config=result,
                requires_approval=False
            )
        elif tool_name == "dq_expectations":
            return Action(
                type=ActionType.DQ_CHECKS,
                config=result,
                requires_approval=False
            )
        
        return None
    
    def _create_rendered_action(self, tool_name: str, args: Dict[str, Any], result: Dict[str, Any]) -> Optional[RenderedAction]:
        """Create a rendered action for approval UI"""
        if "error" in result:
            return None
        
        # Generate human-readable title and description
        title = self._generate_action_title(tool_name, args)
        description = self._generate_action_description(tool_name, args, result)
        risk_summary = self._assess_action_risk(tool_name, args, result)
        data_impact = self._assess_data_impact(tool_name, args, result)
        
        return RenderedAction(
            action_type=ActionType.MIGRATION_EXPAND_CONTRACT,  # This would be determined by tool_name
            title=title,
            description=description,
            sql_diff=result.get("sql_diff"),
            code_diff=result.get("code_diff"),
            risk_summary=risk_summary,
            data_impact=data_impact
        )
    
    def _generate_action_title(self, tool_name: str, args: Dict[str, Any]) -> str:
        """Generate a human-readable title for the action"""
        titles = {
            "sql_generate": "Generate SQL Query",
            "sql_diff": "Schema Migration",
            "migration_plan": "Database Migration",
            "backfill_plan": "Data Backfill",
            "dq_expectations": "Data Quality Checks",
            "pipeline_create": "Pipeline Creation"
        }
        return titles.get(tool_name, "Data Operation")
    
    def _generate_action_description(self, tool_name: str, args: Dict[str, Any], result: Dict[str, Any]) -> str:
        """Generate a detailed description for the action"""
        if tool_name == "migration_plan":
            return f"Migrate database schema: {args.get('change_description', 'Unknown change')}"
        elif tool_name == "backfill_plan":
            return f"Backfill data from query to table: {args.get('target_table', 'Unknown table')}"
        elif tool_name == "pipeline_create":
            return f"Create {args.get('pipeline_type', 'pipeline')}: {args.get('description', 'Unknown pipeline')}"
        else:
            return f"Execute {tool_name} operation"
    
    def _assess_action_risk(self, tool_name: str, args: Dict[str, Any], result: Dict[str, Any]) -> str:
        """Assess the risk level of a specific action"""
        if tool_name in ["migration_plan", "sql_diff"]:
            return "MEDIUM - Schema changes can affect application compatibility"
        elif tool_name == "backfill_plan":
            chunk_size = args.get("chunk_size", 10000)
            if chunk_size > 100000:
                return "HIGH - Large data volume operation"
            return "MEDIUM - Data backfill operation"
        elif tool_name == "pipeline_create":
            return "LOW - Pipeline creation is non-destructive"
        else:
            return "LOW - Read-only or low-risk operation"
    
    def _assess_data_impact(self, tool_name: str, args: Dict[str, Any], result: Dict[str, Any]) -> Optional[str]:
        """Assess the data impact of the action"""
        if tool_name == "backfill_plan":
            chunk_size = args.get("chunk_size", 10000)
            return f"Will process data in chunks of {chunk_size} rows"
        elif tool_name in ["migration_plan", "sql_diff"]:
            return "Schema changes may require application updates"
        return None
    
    def _assess_risk_level(self, actions: List[Action]) -> RiskLevel:
        """Assess overall risk level of the plan"""
        if not actions:
            return RiskLevel.LOW
        
        high_risk_actions = [
            action for action in actions 
            if action.requires_approval and action.type in [
                ActionType.MIGRATION_EXPAND_CONTRACT,
                ActionType.BACKFILL_CHUNKED
            ]
        ]
        
        if len(high_risk_actions) > 2:
            return RiskLevel.HIGH
        elif len(high_risk_actions) > 0:
            return RiskLevel.MEDIUM
        else:
            return RiskLevel.LOW
    
    def _requires_approval(self, actions: List[Action], context: Dict[str, Any]) -> bool:
        """Determine if the plan requires approval"""
        if not context.get("safe_mode", True):
            return False
        
        return any(action.requires_approval for action in actions)
    
    def _generate_summary(self, prompt: str, actions: List[Action]) -> str:
        """Generate a high-level summary of the task plan"""
        action_types = [action.type.value for action in actions]
        unique_types = list(set(action_types))
        
        if not unique_types:
            return f"Execute user request: {prompt[:100]}..."
        
        if len(unique_types) == 1:
            return f"Execute {unique_types[0].replace('_', ' ').lower()} operation"
        else:
            return f"Execute multi-step operation: {', '.join(unique_types[:2]).replace('_', ' ').lower()}{'...' if len(unique_types) > 2 else ''}"
    
    def _estimate_duration(self, actions: List[Action]) -> Optional[str]:
        """Estimate execution duration"""
        if not actions:
            return None
        
        # Simple estimation based on action types
        total_minutes = 0
        for action in actions:
            if action.type == ActionType.BACKFILL_CHUNKED:
                total_minutes += 30  # 30 minutes for backfill
            elif action.type == ActionType.MIGRATION_EXPAND_CONTRACT:
                total_minutes += 15  # 15 minutes for migration
            else:
                total_minutes += 5   # 5 minutes for other actions
        
        if total_minutes < 60:
            return f"{total_minutes} minutes"
        else:
            hours = total_minutes // 60
            minutes = total_minutes % 60
            return f"{hours}h {minutes}m" if minutes > 0 else f"{hours}h"
    
    def _identify_dependencies(self, actions: List[Action]) -> List[str]:
        """Identify external dependencies"""
        dependencies = []
        
        for action in actions:
            if action.type == ActionType.PIPELINE_CREATE_OR_EDIT:
                dependencies.append("Airflow/Databricks")
            elif action.type == ActionType.MIGRATION_EXPAND_CONTRACT:
                dependencies.append("Database")
        
        return list(set(dependencies))
