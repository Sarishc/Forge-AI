"""
Conversational Insights and RAG-based Documentation Assistant.

Allows users to query data via chat, explore lineage conversationally,
and get AI-powered insights about pipelines and data quality.
"""

import asyncio
import json
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta

from ..models.schemas import ChatMessage, QueryResult, PipelineDocumentation, DocumentationSection
from ..utils.llm import LLMClient
from ..utils.logger import get_logger
from ..utils.model_router import AdaptiveModelRouter

logger = get_logger(__name__)


class ConversationalInsights:
    """
    Conversational interface for data insights and pipeline exploration.
    
    Capabilities:
    - Query execution data ("Show failed jobs last night")
    - Compare metrics ("Compare daily pipeline runtimes")
    - Explain failures ("Why did DQ check fail yesterday?")
    - Explore lineage ("Which pipelines feed table 'users_clean'?")
    - Generate insights and recommendations
    """
    
    def __init__(
        self,
        llm_client: Optional[LLMClient] = None,
        model_router: Optional[AdaptiveModelRouter] = None
    ):
        """Initialize conversational insights engine."""
        self.llm_client = llm_client or LLMClient()
        self.model_router = model_router or AdaptiveModelRouter()
        self.conversation_history = {}
    
    async def process_query(
        self,
        query: str,
        context: Dict[str, Any],
        conversation_id: Optional[str] = None
    ) -> QueryResult:
        """
        Process natural language query about data/pipelines.
        
        Args:
            query: Natural language question
            context: Context (tenant_id, user_id, available data)
            conversation_id: Conversation identifier for context
            
        Returns:
            Query result with answer and data
        """
        logger.info(f"Processing query: {query[:100]}...")
        
        # Get conversation history
        history = self._get_conversation_history(conversation_id) if conversation_id else []
        
        # Classify query type
        query_type = await self._classify_query(query)
        
        # Route to appropriate handler
        if query_type == "job_status":
            result = await self._handle_job_status_query(query, context)
        elif query_type == "metrics":
            result = await self._handle_metrics_query(query, context)
        elif query_type == "lineage":
            result = await self._handle_lineage_query(query, context)
        elif query_type == "dq_analysis":
            result = await self._handle_dq_query(query, context)
        elif query_type == "comparison":
            result = await self._handle_comparison_query(query, context)
        else:
            result = await self._handle_general_query(query, context, history)
        
        # Store in conversation history
        if conversation_id:
            self._add_to_history(conversation_id, query, result.answer)
        
        return result
    
    async def explain_failure(
        self,
        job_id: str,
        run_id: str,
        context: Dict[str, Any]
    ) -> str:
        """
        Explain why a job/run failed in natural language.
        
        Args:
            job_id: Job identifier
            run_id: Run identifier
            context: Run context and logs
            
        Returns:
            Natural language explanation
        """
        model = self.model_router.route_request("root_cause_analysis")
        
        system_prompt = """You are a data engineering troubleshooting expert.
Analyze job failures and provide clear, actionable explanations.

Format:
1. What went wrong (simple terms)
2. Root cause
3. How to fix it
4. Prevention for future"""
        
        # Extract error information
        error_msg = context.get("error", "Unknown error")
        logs = context.get("logs", [])
        plan = context.get("plan", {})
        
        user_prompt = f"""Explain this job failure:

Job ID: {job_id}
Run ID: {run_id}

Error Message:
{error_msg}

Recent Logs:
{chr(10).join(logs[-20:]) if logs else "No logs available"}

Execution Plan:
{json.dumps(plan, indent=2)}

Provide a clear explanation and fix recommendations."""
        
        explanation = await self.llm_client.generate_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model=model
        )
        
        return explanation
    
    async def compare_runs(
        self,
        run_ids: List[str],
        metrics: List[str],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Compare multiple pipeline runs.
        
        Args:
            run_ids: List of run IDs to compare
            metrics: Metrics to compare (duration, rows_processed, etc.)
            context: Run data
            
        Returns:
            Comparison analysis with insights
        """
        # Fetch run data
        runs_data = context.get("runs_data", [])
        
        # Generate comparison
        model = self.model_router.route_request("moderate")
        
        system_prompt = """You are a data pipeline analyst.
Compare pipeline runs and identify trends, anomalies, and improvements.

Provide:
1. Key differences
2. Performance trends
3. Anomalies detected
4. Recommendations"""
        
        user_prompt = f"""Compare these pipeline runs:

Metrics to compare: {', '.join(metrics)}

Run Data:
{json.dumps(runs_data, indent=2)}

Provide detailed comparison and insights."""
        
        response = await self.llm_client.generate_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model=model
        )
        
        return {
            "comparison": response,
            "runs_analyzed": len(run_ids),
            "metrics": metrics,
            "timestamp": datetime.utcnow().isoformat()
        }
    
    async def explore_lineage(
        self,
        entity: str,
        entity_type: str,
        context: Dict[str, Any]
    ) -> str:
        """
        Explore data lineage conversationally.
        
        Args:
            entity: Entity name (table, pipeline, etc.)
            entity_type: Type of entity
            context: Lineage graph data
            
        Returns:
            Natural language description of lineage
        """
        lineage_data = context.get("lineage_data", {})
        
        model = self.model_router.route_request("documentation", prefer_speed=True)
        
        system_prompt = """You are a data lineage expert.
Explain data lineage in clear, conversational language.

Describe:
1. Where data comes from (upstream)
2. What transformations are applied
3. Where data flows to (downstream)
4. Key dependencies"""
        
        user_prompt = f"""Explain the lineage for {entity_type}: {entity}

Lineage Data:
{json.dumps(lineage_data, indent=2)}

Provide a clear, conversational explanation."""
        
        explanation = await self.llm_client.generate_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model=model
        )
        
        return explanation
    
    async def _classify_query(self, query: str) -> str:
        """Classify query type."""
        query_lower = query.lower()
        
        if any(word in query_lower for word in ["failed", "error", "broken", "issue"]):
            return "job_status"
        elif any(word in query_lower for word in ["runtime", "duration", "performance", "metrics"]):
            return "metrics"
        elif any(word in query_lower for word in ["lineage", "upstream", "downstream", "feed", "depend"]):
            return "lineage"
        elif any(word in query_lower for word in ["dq", "quality", "validation", "check"]):
            return "dq_analysis"
        elif any(word in query_lower for word in ["compare", "difference", "vs", "versus"]):
            return "comparison"
        else:
            return "general"
    
    async def _handle_job_status_query(
        self,
        query: str,
        context: Dict[str, Any]
    ) -> QueryResult:
        """Handle job status queries."""
        # Extract time period from query
        time_filter = self._extract_time_period(query)
        
        # This would query the database
        # For now, return mock data
        mock_data = {
            "failed_jobs": [
                {"id": "job_1", "name": "ETL Pipeline", "error": "Connection timeout"},
                {"id": "job_2", "name": "DQ Checks", "error": "Validation failed"}
            ],
            "time_period": time_filter
        }
        
        answer = f"Found {len(mock_data['failed_jobs'])} failed jobs {time_filter}:\n"
        for job in mock_data['failed_jobs']:
            answer += f"- {job['name']}: {job['error']}\n"
        
        return QueryResult(
            query=query,
            answer=answer,
            data=mock_data,
            sources=["job_runs_table"],
            confidence=0.9
        )
    
    async def _handle_metrics_query(
        self,
        query: str,
        context: Dict[str, Any]
    ) -> QueryResult:
        """Handle metrics queries."""
        # Extract metric type
        metric_type = "runtime"  # Simplified
        
        mock_data = {
            "metric": metric_type,
            "values": [120, 135, 142, 130, 128],
            "dates": ["2025-10-06", "2025-10-07", "2025-10-08", "2025-10-09", "2025-10-10"]
        }
        
        avg = sum(mock_data["values"]) / len(mock_data["values"])
        
        answer = f"Pipeline runtime over the last 5 days:\n"
        answer += f"Average: {avg:.1f}s\n"
        answer += f"Range: {min(mock_data['values'])}s - {max(mock_data['values'])}s"
        
        return QueryResult(
            query=query,
            answer=answer,
            data=mock_data,
            sources=["metrics_table"],
            confidence=0.95
        )
    
    async def _handle_lineage_query(
        self,
        query: str,
        context: Dict[str, Any]
    ) -> QueryResult:
        """Handle lineage queries."""
        # Extract entity name from query
        entity = self._extract_entity_name(query)
        
        mock_data = {
            "entity": entity,
            "upstream": ["raw_users", "crm_data"],
            "downstream": ["analytics_users", "reporting_dashboard"]
        }
        
        answer = f"Lineage for '{entity}':\n"
        answer += f"Upstream sources: {', '.join(mock_data['upstream'])}\n"
        answer += f"Downstream consumers: {', '.join(mock_data['downstream'])}"
        
        return QueryResult(
            query=query,
            answer=answer,
            data=mock_data,
            sources=["lineage_events"],
            confidence=0.85
        )
    
    async def _handle_dq_query(
        self,
        query: str,
        context: Dict[str, Any]
    ) -> QueryResult:
        """Handle data quality queries."""
        mock_data = {
            "failed_checks": [
                {"check": "uniqueness", "table": "users", "reason": "5 duplicate emails found"}
            ]
        }
        
        answer = "Recent DQ check failures:\n"
        for check in mock_data["failed_checks"]:
            answer += f"- {check['table']}.{check['check']}: {check['reason']}\n"
        
        return QueryResult(
            query=query,
            answer=answer,
            data=mock_data,
            sources=["dq_results"],
            confidence=0.9
        )
    
    async def _handle_comparison_query(
        self,
        query: str,
        context: Dict[str, Any]
    ) -> QueryResult:
        """Handle comparison queries."""
        answer = "Comparing pipeline runtimes:\n- Yesterday: 135s\n- Today: 128s\n- Improvement: 5.2%"
        
        return QueryResult(
            query=query,
            answer=answer,
            data={"comparison": "runtime"},
            sources=["metrics_table"],
            confidence=0.85
        )
    
    async def _handle_general_query(
        self,
        query: str,
        context: Dict[str, Any],
        history: List[ChatMessage]
    ) -> QueryResult:
        """Handle general queries with full LLM."""
        model = self.model_router.route_request("multi_step_reasoning")
        
        system_prompt = """You are FORGE AI, a data engineering assistant.
Help users understand their data pipelines, identify issues, and optimize workflows.

Use available context and be specific with data references."""
        
        # Build context from history
        history_text = "\n".join([
            f"{msg.role}: {msg.content}" for msg in history[-5:]  # Last 5 messages
        ])
        
        user_prompt = f"""User Question: {query}

Recent Conversation:
{history_text if history_text else "No prior context"}

Available Context:
{json.dumps(context, indent=2)}

Provide a helpful, specific answer."""
        
        answer = await self.llm_client.generate_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model=model
        )
        
        return QueryResult(
            query=query,
            answer=answer,
            data=None,
            sources=["llm_reasoning"],
            confidence=0.7
        )
    
    def _extract_time_period(self, query: str) -> str:
        """Extract time period from query."""
        query_lower = query.lower()
        
        if "last night" in query_lower or "yesterday" in query_lower:
            return "in the last 24 hours"
        elif "last week" in query_lower:
            return "in the last 7 days"
        elif "today" in query_lower:
            return "today"
        else:
            return "recently"
    
    def _extract_entity_name(self, query: str) -> str:
        """Extract entity name from query."""
        # Look for quoted strings first
        import re
        quoted = re.findall(r"'([^']+)'", query)
        if quoted:
            return quoted[0]
        
        quoted = re.findall(r'"([^"]+)"', query)
        if quoted:
            return quoted[0]
        
        # Otherwise try to find table-like words
        words = query.split()
        for word in words:
            if "_" in word or word.islower():
                return word
        
        return "unknown_entity"
    
    def _get_conversation_history(self, conversation_id: str) -> List[ChatMessage]:
        """Get conversation history."""
        return self.conversation_history.get(conversation_id, [])
    
    def _add_to_history(self, conversation_id: str, query: str, answer: str):
        """Add to conversation history."""
        if conversation_id not in self.conversation_history:
            self.conversation_history[conversation_id] = []
        
        self.conversation_history[conversation_id].extend([
            ChatMessage(role="user", content=query),
            ChatMessage(role="assistant", content=answer)
        ])
        
        # Keep only last 20 messages
        self.conversation_history[conversation_id] = self.conversation_history[conversation_id][-20:]


class DocumentationAssistant:
    """
    RAG-based documentation assistant for pipeline documentation.
    
    Capabilities:
    - Auto-generate pipeline documentation
    - "Explain my pipeline" mode
    - Search documentation
    - Update documentation based on changes
    """
    
    def __init__(
        self,
        llm_client: Optional[LLMClient] = None,
        model_router: Optional[AdaptiveModelRouter] = None
    ):
        """Initialize documentation assistant."""
        self.llm_client = llm_client or LLMClient()
        self.model_router = model_router or AdaptiveModelRouter()
    
    async def generate_pipeline_docs(
        self,
        pipeline: Dict[str, Any],
        include_code_examples: bool = True
    ) -> PipelineDocumentation:
        """
        Generate comprehensive pipeline documentation.
        
        Args:
            pipeline: Pipeline definition
            include_code_examples: Include code examples
            
        Returns:
            Complete pipeline documentation
        """
        model = self.model_router.route_request("documentation")
        
        system_prompt = """You are a technical writer specializing in data pipelines.
Generate clear, comprehensive documentation in Markdown format.

Include:
1. Overview and purpose
2. Data flow diagram (text)
3. Configuration details
4. Troubleshooting tips
5. Examples (if requested)"""
        
        user_prompt = f"""Generate documentation for this pipeline:

{json.dumps(pipeline, indent=2)}

Include code examples: {include_code_examples}"""
        
        response = await self.llm_client.generate_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model=model
        )
        
        # Parse response into sections
        sections = self._parse_markdown_sections(response)
        
        return PipelineDocumentation(
            pipeline_name=pipeline.get("name", "Unnamed Pipeline"),
            overview=sections[0].content if sections else "No overview available",
            data_flow="Generated from pipeline definition",
            sections=sections,
            generated_at=datetime.utcnow()
        )
    
    async def explain_pipeline(
        self,
        pipeline: Dict[str, Any],
        focus_area: Optional[str] = None
    ) -> str:
        """
        Explain pipeline in natural language.
        
        Args:
            pipeline: Pipeline definition
            focus_area: Specific area to focus on
            
        Returns:
            Natural language explanation
        """
        model = self.model_router.route_request("documentation", prefer_speed=True)
        
        system_prompt = """You are explaining a data pipeline to a colleague.
Use clear, conversational language. Explain the business value and technical flow."""
        
        user_prompt = f"""Explain this data pipeline:

{json.dumps(pipeline, indent=2)}

{f'Focus on: {focus_area}' if focus_area else 'Provide complete overview'}"""
        
        explanation = await self.llm_client.generate_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model=model
        )
        
        return explanation
    
    def _parse_markdown_sections(self, markdown: str) -> List[DocumentationSection]:
        """Parse markdown into sections."""
        sections = []
        lines = markdown.split("\n")
        
        current_section = None
        current_content = []
        
        for line in lines:
            if line.startswith("## "):
                # New section
                if current_section:
                    current_section.content = "\n".join(current_content)
                    sections.append(current_section)
                
                current_section = DocumentationSection(
                    title=line[3:].strip(),
                    content="",
                    subsections=[]
                )
                current_content = []
            elif current_section:
                current_content.append(line)
        
        # Add last section
        if current_section:
            current_section.content = "\n".join(current_content)
            sections.append(current_section)
        
        return sections

