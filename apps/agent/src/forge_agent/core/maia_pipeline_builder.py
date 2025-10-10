"""
MAIA-style Natural Language ELT Pipeline Builder.

This module implements Matillion MAIA's natural language capabilities for pipeline generation,
including context-aware connector selection, transformation suggestions, and schedule parsing.
"""

import asyncio
import json
import re
from typing import Dict, List, Optional, Any, Tuple
from datetime import datetime
from enum import Enum

from ..models.schemas import (
    Pipeline, PipelineStep, Transformation, Connector, 
    Schedule, DataQualityCheck, RiskLevel
)
from ..utils.llm import LLMClient
from ..utils.logger import get_logger

logger = get_logger(__name__)


class StepType(str, Enum):
    """Pipeline step types"""
    EXTRACT = "extract"
    LOAD = "load"
    TRANSFORM = "transform"
    JOIN = "join"
    AGGREGATE = "aggregate"
    FILTER = "filter"
    VALIDATE = "validate"
    NOTIFY = "notify"


class MAIAPipelineBuilder:
    """
    MAIA-style pipeline builder that converts natural language to executable ELT pipelines.
    
    Capabilities:
    - Parse complex natural language pipeline descriptions
    - Extract connector requirements (Salesforce, Snowflake, S3, etc.)
    - Generate SQL transformations from descriptions
    - Create schedule definitions from natural language
    - Add data quality checks automatically
    - Optimize pipeline structure
    """
    
    def __init__(self, llm_client: Optional[LLMClient] = None):
        """Initialize MAIA pipeline builder."""
        self.llm_client = llm_client or LLMClient()
        self.connector_patterns = self._load_connector_patterns()
        self.schedule_patterns = self._load_schedule_patterns()
        self.transformation_templates = self._load_transformation_templates()
    
    async def build_pipeline_from_prompt(
        self,
        prompt: str,
        context: Optional[Dict[str, Any]] = None
    ) -> Pipeline:
        """
        Build a complete ELT pipeline from a natural language prompt.
        
        Args:
            prompt: Natural language description like:
                "Load Salesforce data into Snowflake, join with CRM users, and schedule daily at 6 AM"
            context: Additional context (schemas, existing pipelines, etc.)
            
        Returns:
            Complete pipeline with connectors, transformations, and schedule
        """
        logger.info(f"Building pipeline from prompt: {prompt[:100]}...")
        
        # Step 1: Analyze the prompt to extract components
        analysis = await self._analyze_prompt(prompt, context)
        
        # Step 2: Extract connector requirements
        connectors = await self._extract_connectors(analysis)
        
        # Step 3: Generate transformation steps
        steps = await self._generate_pipeline_steps(analysis, connectors, context)
        
        # Step 4: Parse schedule requirements
        schedule = await self._parse_schedule(analysis)
        
        # Step 5: Add data quality checks
        dq_checks = await self._generate_dq_checks(analysis, steps)
        
        # Step 6: Optimize pipeline structure
        steps = await self._optimize_pipeline(steps)
        
        # Step 7: Assess risk level
        risk_level = self._assess_risk(steps, connectors)
        
        # Create pipeline object
        pipeline = Pipeline(
            name=self._generate_pipeline_name(analysis),
            description=analysis.get("summary", prompt),
            connectors=connectors,
            steps=steps,
            schedule=schedule,
            dq_checks=dq_checks,
            risk_level=risk_level,
            requires_approval=risk_level in [RiskLevel.HIGH, RiskLevel.MEDIUM],
            metadata={
                "original_prompt": prompt,
                "analysis": analysis,
                "created_at": datetime.utcnow().isoformat()
            }
        )
        
        logger.info(f"Built pipeline '{pipeline.name}' with {len(steps)} steps")
        return pipeline
    
    async def suggest_transformation(
        self,
        step_description: str,
        input_schema: Optional[Dict[str, Any]] = None,
        output_requirements: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Generate SQL transformation from natural language description.
        
        Args:
            step_description: Description like "join with CRM users on user_id"
            input_schema: Schema of input data
            output_requirements: Required output schema/columns
            
        Returns:
            SQL query as string
        """
        logger.info(f"Generating SQL for: {step_description[:100]}...")
        
        system_prompt = """You are an expert SQL generator for data pipelines.
Generate clean, efficient SQL transformations based on natural language descriptions.

Guidelines:
- Use standard SQL (ANSI SQL-92) compatible with most databases
- Include proper table aliases
- Add comments for complex logic
- Use CTEs for readability when appropriate
- Include data quality checks in WHERE clauses
- Return only the SQL, no explanations
"""
        
        user_prompt = f"Generate SQL for: {step_description}\n\n"
        
        if input_schema:
            user_prompt += f"Input Schema:\n{json.dumps(input_schema, indent=2)}\n\n"
        
        if output_requirements:
            user_prompt += f"Output Requirements:\n{json.dumps(output_requirements, indent=2)}\n\n"
        
        sql = await self.llm_client.generate_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model="gpt-3.5-turbo"  # Use lighter model for SQL generation
        )
        
        # Clean up SQL
        sql = self._clean_sql(sql)
        
        return sql
    
    async def explain_transformation(
        self,
        sql: str,
        context: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Explain what a SQL transformation does in natural language.
        
        Args:
            sql: SQL query to explain
            context: Additional context
            
        Returns:
            Natural language explanation
        """
        system_prompt = """You are a SQL expert who explains queries in simple terms.
Break down complex SQL into clear, business-friendly explanations."""
        
        user_prompt = f"Explain this SQL query:\n\n```sql\n{sql}\n```"
        
        explanation = await self.llm_client.generate_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model="gpt-3.5-turbo"
        )
        
        return explanation
    
    async def fix_transformation(
        self,
        sql: str,
        error: str,
        context: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Fix a broken SQL transformation based on error message.
        
        Args:
            sql: Original SQL that failed
            error: Error message from database
            context: Additional context
            
        Returns:
            Fixed SQL query
        """
        logger.info(f"Fixing SQL error: {error[:100]}...")
        
        system_prompt = """You are an expert SQL debugger.
Fix SQL queries based on error messages while maintaining the original intent.
Return only the corrected SQL, no explanations."""
        
        user_prompt = f"""Original SQL:
```sql
{sql}
```

Error:
{error}

Fix the SQL to resolve this error."""
        
        fixed_sql = await self.llm_client.generate_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model="gpt-4"  # Use heavier model for debugging
        )
        
        return self._clean_sql(fixed_sql)
    
    async def optimize_transformation(
        self,
        sql: str,
        schema: Optional[Dict[str, Any]] = None
    ) -> Tuple[str, List[str]]:
        """
        Optimize SQL transformation for performance.
        
        Args:
            sql: SQL to optimize
            schema: Table schema with indexes
            
        Returns:
            Tuple of (optimized_sql, suggestions_list)
        """
        system_prompt = """You are a SQL performance optimization expert.
Analyze SQL and provide:
1. Optimized version of the query
2. List of optimization suggestions (indexes, filters, etc.)

Return as JSON: {"optimized_sql": "...", "suggestions": ["..."]}"""
        
        user_prompt = f"Optimize this SQL:\n\n```sql\n{sql}\n```"
        
        if schema:
            user_prompt += f"\n\nTable Schema:\n{json.dumps(schema, indent=2)}"
        
        response = await self.llm_client.generate_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model="gpt-4"
        )
        
        try:
            result = json.loads(response)
            optimized_sql = self._clean_sql(result.get("optimized_sql", sql))
            suggestions = result.get("suggestions", [])
            return optimized_sql, suggestions
        except json.JSONDecodeError:
            logger.warning("Failed to parse optimization response")
            return sql, []
    
    async def _analyze_prompt(
        self,
        prompt: str,
        context: Optional[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Analyze prompt to extract pipeline components."""
        system_prompt = """You are a data pipeline architect analyzing natural language requirements.

Extract the following from the prompt:
1. data_sources: List of source systems (Salesforce, S3, MySQL, etc.)
2. destinations: List of target systems (Snowflake, Databricks, PostgreSQL, etc.)
3. transformations: List of transformation steps described
4. schedule: Any scheduling requirements mentioned
5. quality_checks: Any data quality requirements
6. summary: Brief summary of pipeline purpose

Return as JSON."""
        
        user_prompt = f"Analyze this pipeline request:\n\n{prompt}"
        
        if context and context.get("memory"):
            user_prompt += "\n\nRelevant Context:\n"
            for item in context["memory"][:3]:
                user_prompt += f"- {item.content}\n"
        
        response = await self.llm_client.generate_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model="gpt-4"
        )
        
        try:
            return json.loads(response)
        except json.JSONDecodeError:
            # Fallback to pattern matching
            return self._pattern_based_analysis(prompt)
    
    async def _extract_connectors(self, analysis: Dict[str, Any]) -> List[Connector]:
        """Extract and configure required connectors."""
        connectors = []
        
        # Extract source connectors
        for source in analysis.get("data_sources", []):
            connector_type = self._match_connector_type(source)
            if connector_type:
                connectors.append(Connector(
                    id=f"source_{len(connectors)}",
                    type=connector_type,
                    role="source",
                    config=self._get_default_connector_config(connector_type)
                ))
        
        # Extract destination connectors
        for dest in analysis.get("destinations", []):
            connector_type = self._match_connector_type(dest)
            if connector_type:
                connectors.append(Connector(
                    id=f"dest_{len(connectors)}",
                    type=connector_type,
                    role="destination",
                    config=self._get_default_connector_config(connector_type)
                ))
        
        return connectors
    
    async def _generate_pipeline_steps(
        self,
        analysis: Dict[str, Any],
        connectors: List[Connector],
        context: Optional[Dict[str, Any]]
    ) -> List[PipelineStep]:
        """Generate pipeline steps from analysis."""
        steps = []
        step_counter = 0
        
        # Extract steps
        source_connectors = [c for c in connectors if c.role == "source"]
        dest_connectors = [c for c in connectors if c.role == "destination"]
        
        for source in source_connectors:
            steps.append(PipelineStep(
                id=f"step_{step_counter}",
                type=StepType.EXTRACT,
                name=f"Extract from {source.type}",
                connector_id=source.id,
                config={"full_refresh": False, "incremental_key": "updated_at"}
            ))
            step_counter += 1
        
        # Transformation steps
        for i, transform in enumerate(analysis.get("transformations", [])):
            sql = await self.suggest_transformation(transform, context)
            
            steps.append(PipelineStep(
                id=f"step_{step_counter}",
                type=StepType.TRANSFORM,
                name=f"Transform: {transform[:50]}",
                transformation=Transformation(
                    type="sql",
                    query=sql,
                    description=transform
                ),
                dependencies=[steps[-1].id] if steps else None
            ))
            step_counter += 1
        
        # Load steps
        for dest in dest_connectors:
            steps.append(PipelineStep(
                id=f"step_{step_counter}",
                type=StepType.LOAD,
                name=f"Load to {dest.type}",
                connector_id=dest.id,
                config={"mode": "upsert", "batch_size": 10000},
                dependencies=[steps[-1].id] if steps else None
            ))
            step_counter += 1
        
        return steps
    
    async def _parse_schedule(self, analysis: Dict[str, Any]) -> Optional[Schedule]:
        """Parse schedule from analysis."""
        schedule_text = analysis.get("schedule", "")
        
        if not schedule_text:
            return None
        
        # Try pattern matching first
        schedule_text_lower = schedule_text.lower()
        
        # Daily patterns
        if "daily" in schedule_text_lower:
            hour = self._extract_hour(schedule_text)
            return Schedule(
                type="cron",
                expression=f"0 {hour} * * *",
                timezone="UTC",
                description=f"Daily at {hour}:00"
            )
        
        # Hourly patterns
        if "hourly" in schedule_text_lower or "every hour" in schedule_text_lower:
            return Schedule(
                type="cron",
                expression="0 * * * *",
                timezone="UTC",
                description="Every hour"
            )
        
        # Every X hours
        hours_match = re.search(r"every (\d+) hours?", schedule_text_lower)
        if hours_match:
            hours = int(hours_match.group(1))
            return Schedule(
                type="interval",
                expression=f"PT{hours}H",
                timezone="UTC",
                description=f"Every {hours} hours"
            )
        
        # Event-based
        if "on new file" in schedule_text_lower or "when" in schedule_text_lower:
            return Schedule(
                type="event",
                expression="file.created",
                timezone="UTC",
                description="Triggered on new file"
            )
        
        return None
    
    async def _generate_dq_checks(
        self,
        analysis: Dict[str, Any],
        steps: List[PipelineStep]
    ) -> List[DataQualityCheck]:
        """Generate data quality checks."""
        dq_checks = []
        
        # Add basic checks for all pipelines
        dq_checks.append(DataQualityCheck(
            id="dq_row_count",
            name="Row Count Check",
            type="volume",
            rule="count(*) > 0",
            severity="error"
        ))
        
        dq_checks.append(DataQualityCheck(
            id="dq_freshness",
            name="Data Freshness Check",
            type="freshness",
            rule="max(updated_at) > now() - interval '1 day'",
            severity="warning"
        ))
        
        # Add specific checks based on quality requirements
        for qc in analysis.get("quality_checks", []):
            dq_checks.append(DataQualityCheck(
                id=f"dq_{len(dq_checks)}",
                name=qc,
                type="custom",
                rule=qc,
                severity="warning"
            ))
        
        return dq_checks
    
    async def _optimize_pipeline(self, steps: List[PipelineStep]) -> List[PipelineStep]:
        """Optimize pipeline structure."""
        # Group similar transformations
        # Add parallel execution where possible
        # Optimize dependencies
        
        # For now, return as-is
        # TODO: Implement optimization logic
        return steps
    
    def _assess_risk(self, steps: List[PipelineStep], connectors: List[Connector]) -> RiskLevel:
        """Assess pipeline risk level."""
        # High risk if writing to production databases
        prod_connectors = ["SNOWFLAKE", "DATABRICKS_SQL", "POSTGRES"]
        has_prod_dest = any(
            c.type in prod_connectors and c.role == "destination" 
            for c in connectors
        )
        
        if has_prod_dest:
            return RiskLevel.HIGH
        
        # Medium risk if complex transformations
        if len(steps) > 5:
            return RiskLevel.MEDIUM
        
        return RiskLevel.LOW
    
    def _generate_pipeline_name(self, analysis: Dict[str, Any]) -> str:
        """Generate pipeline name from analysis."""
        summary = analysis.get("summary", "Data Pipeline")
        # Clean and format name
        name = re.sub(r'[^a-zA-Z0-9\s_-]', '', summary)
        name = re.sub(r'\s+', '_', name).lower()
        return name[:50]  # Limit length
    
    def _match_connector_type(self, source_name: str) -> Optional[str]:
        """Match connector type from source name."""
        source_lower = source_name.lower()
        
        for connector_type, patterns in self.connector_patterns.items():
            if any(pattern in source_lower for pattern in patterns):
                return connector_type
        
        return None
    
    def _get_default_connector_config(self, connector_type: str) -> Dict[str, Any]:
        """Get default configuration for connector type."""
        defaults = {
            "SNOWFLAKE": {"warehouse": "COMPUTE_WH", "database": "ANALYTICS"},
            "POSTGRES": {"port": 5432, "ssl": True},
            "MYSQL": {"port": 3306, "ssl": True},
            "MONGODB": {"port": 27017},
            "SALESFORCE": {"api_version": "v58.0"},
            "S3": {"region": "us-east-1"},
            "AIRFLOW": {"version": "2.7.0"}
        }
        return defaults.get(connector_type, {})
    
    def _pattern_based_analysis(self, prompt: str) -> Dict[str, Any]:
        """Fallback pattern-based analysis."""
        prompt_lower = prompt.lower()
        
        analysis = {
            "data_sources": [],
            "destinations": [],
            "transformations": [],
            "schedule": None,
            "quality_checks": [],
            "summary": prompt[:100]
        }
        
        # Extract sources and destinations
        for connector_type, patterns in self.connector_patterns.items():
            if any(p in prompt_lower for p in patterns):
                if any(word in prompt_lower for word in ["from", "load", "extract"]):
                    analysis["data_sources"].append(connector_type)
                if any(word in prompt_lower for word in ["to", "into", "target"]):
                    analysis["destinations"].append(connector_type)
        
        # Extract transformations
        transform_keywords = ["join", "aggregate", "filter", "transform", "calculate"]
        for keyword in transform_keywords:
            if keyword in prompt_lower:
                # Extract sentence containing the keyword
                sentences = prompt.split(".")
                for sentence in sentences:
                    if keyword in sentence.lower():
                        analysis["transformations"].append(sentence.strip())
        
        # Extract schedule
        schedule_keywords = ["daily", "hourly", "every", "schedule", "cron"]
        for keyword in schedule_keywords:
            if keyword in prompt_lower:
                analysis["schedule"] = " ".join([
                    word for word in prompt.split() 
                    if keyword in word.lower() or any(c.isdigit() for c in word)
                ][:5])
        
        return analysis
    
    def _extract_hour(self, text: str) -> int:
        """Extract hour from time text."""
        # Look for patterns like "6 AM", "6AM", "18:00"
        am_match = re.search(r'(\d+)\s*AM', text, re.IGNORECASE)
        if am_match:
            return int(am_match.group(1)) % 12
        
        pm_match = re.search(r'(\d+)\s*PM', re.IGNORECASE)
        if pm_match:
            return (int(pm_match.group(1)) % 12) + 12
        
        hour_match = re.search(r'(\d+):00', text)
        if hour_match:
            return int(hour_match.group(1))
        
        return 0  # Default to midnight
    
    def _clean_sql(self, sql: str) -> str:
        """Clean SQL output from LLM."""
        # Remove markdown code blocks
        sql = re.sub(r'```sql\n?', '', sql)
        sql = re.sub(r'```\n?', '', sql)
        
        # Remove extra whitespace
        sql = sql.strip()
        
        return sql
    
    def _load_connector_patterns(self) -> Dict[str, List[str]]:
        """Load connector matching patterns."""
        return {
            "SNOWFLAKE": ["snowflake", "snow"],
            "DATABRICKS_SQL": ["databricks", "delta lake", "delta"],
            "POSTGRES": ["postgres", "postgresql", "pg"],
            "MYSQL": ["mysql", "mariadb"],
            "MONGODB": ["mongo", "mongodb"],
            "SALESFORCE": ["salesforce", "sfdc", "crm"],
            "S3": ["s3", "aws s3", "amazon s3"],
            "AIRFLOW": ["airflow"],
            "GOOGLE_ADS": ["google ads", "adwords"],
            "KAFKA": ["kafka"],
            "SUPABASE": ["supabase"]
        }
    
    def _load_schedule_patterns(self) -> Dict[str, str]:
        """Load schedule patterns."""
        return {
            "daily": "0 0 * * *",
            "hourly": "0 * * * *",
            "weekly": "0 0 * * 0",
            "monthly": "0 0 1 * *"
        }
    
    def _load_transformation_templates(self) -> Dict[str, str]:
        """Load transformation templates."""
        return {
            "join": "SELECT * FROM {left_table} LEFT JOIN {right_table} ON {left_table}.{key} = {right_table}.{key}",
            "aggregate": "SELECT {group_by}, COUNT(*) as count, SUM({metric}) as total FROM {table} GROUP BY {group_by}",
            "filter": "SELECT * FROM {table} WHERE {condition}",
            "deduplicate": "SELECT DISTINCT * FROM {table}"
        }

