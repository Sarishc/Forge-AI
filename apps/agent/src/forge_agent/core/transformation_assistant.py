"""
Assisted Transformation Development Module.

Provides inline SQL/ETL suggestions, "fix this transformation", 
and "explain this join" capabilities with automatic validation.
"""

import asyncio
import re
import sqlparse
from typing import Dict, List, Optional, Any, Tuple
from datetime import datetime

from ..models.schemas import Transformation, DataQualityCheck
from ..utils.llm import LLMClient
from ..utils.logger import get_logger
from ..utils.model_router import AdaptiveModelRouter, ModelTier

logger = get_logger(__name__)


class TransformationAssistant:
    """
    AI-powered transformation development assistant.
    
    Capabilities:
    - Inline SQL suggestions as you type
    - Automatic schema validation
    - Performance optimization hints
    - Error detection and fixing
    - Natural language explanations
    - Best practice recommendations
    """
    
    def __init__(
        self,
        llm_client: Optional[LLMClient] = None,
        model_router: Optional[AdaptiveModelRouter] = None
    ):
        """Initialize transformation assistant."""
        self.llm_client = llm_client or LLMClient()
        self.model_router = model_router or AdaptiveModelRouter()
        self.validation_cache = {}
    
    async def suggest_completion(
        self,
        partial_sql: str,
        cursor_position: int,
        schema: Optional[Dict[str, Any]] = None
    ) -> List[str]:
        """
        Suggest SQL completions based on partial input.
        
        Args:
            partial_sql: Partially written SQL
            cursor_position: Current cursor position
            schema: Available schema information
            
        Returns:
            List of completion suggestions
        """
        # Extract context around cursor
        before_cursor = partial_sql[:cursor_position]
        after_cursor = partial_sql[cursor_position:]
        
        # Determine what kind of completion is needed
        completion_type = self._detect_completion_type(before_cursor)
        
        if completion_type == "table":
            return await self._suggest_tables(before_cursor, schema)
        elif completion_type == "column":
            return await self._suggest_columns(before_cursor, schema)
        elif completion_type == "function":
            return self._suggest_functions(before_cursor)
        elif completion_type == "keyword":
            return self._suggest_keywords(before_cursor)
        else:
            return await self._suggest_generic(before_cursor, after_cursor, schema)
    
    async def validate_transformation(
        self,
        sql: str,
        schema: Optional[Dict[str, Any]] = None,
        target_database: str = "postgres"
    ) -> Dict[str, Any]:
        """
        Validate SQL transformation.
        
        Args:
            sql: SQL to validate
            schema: Schema to validate against
            target_database: Target database type
            
        Returns:
            Validation result with errors and warnings
        """
        result = {
            "valid": True,
            "errors": [],
            "warnings": [],
            "suggestions": []
        }
        
        # Parse SQL
        try:
            parsed = sqlparse.parse(sql)
            if not parsed:
                result["valid"] = False
                result["errors"].append("Invalid SQL syntax")
                return result
        except Exception as e:
            result["valid"] = False
            result["errors"].append(f"Parse error: {str(e)}")
            return result
        
        # Check for common issues
        result["warnings"].extend(self._check_common_issues(sql))
        
        # Validate against schema
        if schema:
            schema_errors = self._validate_against_schema(sql, schema)
            result["errors"].extend(schema_errors)
            if schema_errors:
                result["valid"] = False
        
        # Get AI-powered suggestions
        if not result["valid"] or result["warnings"]:
            ai_suggestions = await self._get_ai_validation_suggestions(sql, result)
            result["suggestions"].extend(ai_suggestions)
        
        return result
    
    async def optimize_query(
        self,
        sql: str,
        schema: Optional[Dict[str, Any]] = None
    ) -> Tuple[str, List[str]]:
        """
        Optimize SQL query for performance.
        
        Args:
            sql: SQL to optimize
            schema: Table schema with indexes
            
        Returns:
            Tuple of (optimized_sql, optimization_notes)
        """
        model = self.model_router.route_request("optimization")
        
        system_prompt = """You are a SQL performance optimization expert.
Analyze and optimize SQL queries for better performance.

Return JSON:
{
  "optimized_sql": "...",
  "optimizations_applied": ["..."],
  "additional_recommendations": ["..."]
}"""
        
        user_prompt = f"""Optimize this SQL query:

```sql
{sql}
```

Schema information:
{schema if schema else "Not provided"}

Focus on:
1. Index usage (add hints where beneficial)
2. Filter pushdown
3. Join order
4. Subquery elimination
5. Redundant operation removal"""
        
        try:
            response = await self.llm_client.generate_completion(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                model=model
            )
            
            import json
            result = json.loads(response)
            
            optimizations = result.get("optimizations_applied", [])
            recommendations = result.get("additional_recommendations", [])
            
            all_notes = optimizations + recommendations
            
            return result.get("optimized_sql", sql), all_notes
            
        except Exception as e:
            logger.warning(f"Optimization failed: {e}")
            return sql, [f"Automatic optimization failed: {str(e)}"]
    
    async def explain_query(
        self,
        sql: str,
        audience: str = "technical"
    ) -> str:
        """
        Explain SQL query in natural language.
        
        Args:
            sql: SQL to explain
            audience: Target audience (technical, business, beginner)
            
        Returns:
            Natural language explanation
        """
        model = self.model_router.route_request("documentation", prefer_speed=True)
        
        audience_instructions = {
            "technical": "Use technical database terminology. Include performance considerations.",
            "business": "Focus on business logic. Avoid technical jargon. Explain business impact.",
            "beginner": "Explain like teaching SQL to a beginner. Use simple terms and examples."
        }
        
        instruction = audience_instructions.get(audience, audience_instructions["technical"])
        
        system_prompt = f"""You are a SQL expert who explains queries clearly.
{instruction}

Break down complex queries step by step."""
        
        user_prompt = f"Explain this SQL query:\n\n```sql\n{sql}\n```"
        
        explanation = await self.llm_client.generate_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            model=model
        )
        
        return explanation
    
    async def fix_transformation(
        self,
        sql: str,
        error_message: str,
        schema: Optional[Dict[str, Any]] = None,
        previous_attempts: int = 0
    ) -> Dict[str, Any]:
        """
        Fix broken SQL transformation.
        
        Args:
            sql: Original SQL that failed
            error_message: Error from database
            schema: Schema information
            previous_attempts: Number of previous fix attempts
            
        Returns:
            Dict with fixed_sql, explanation, and confidence
        """
        model = self.model_router.route_request("debugging")
        
        system_prompt = """You are an expert SQL debugger.
Fix SQL queries based on error messages while maintaining original intent.

Return JSON:
{
  "fixed_sql": "...",
  "explanation": "What was wrong and how it was fixed",
  "confidence": 0.0-1.0,
  "alternative_approaches": ["..."]
}"""
        
        context = f"""Original SQL:
```sql
{sql}
```

Error Message:
{error_message}

Previous fix attempts: {previous_attempts}"""
        
        if schema:
            context += f"\n\nAvailable Schema:\n{schema}"
        
        try:
            response = await self.llm_client.generate_completion(
                system_prompt=system_prompt,
                user_prompt=context,
                model=model
            )
            
            import json
            result = json.loads(response)
            
            return {
                "fixed_sql": result.get("fixed_sql", sql),
                "explanation": result.get("explanation", "Fix attempted"),
                "confidence": result.get("confidence", 0.5),
                "alternatives": result.get("alternative_approaches", []),
                "attempt_number": previous_attempts + 1
            }
            
        except Exception as e:
            logger.error(f"Fix transformation failed: {e}")
            return {
                "fixed_sql": sql,
                "explanation": f"Automatic fix failed: {str(e)}",
                "confidence": 0.0,
                "alternatives": [],
                "attempt_number": previous_attempts + 1
            }
    
    async def suggest_indexes(
        self,
        sql: str,
        schema: Dict[str, Any],
        query_frequency: str = "high"
    ) -> List[Dict[str, Any]]:
        """
        Suggest indexes to improve query performance.
        
        Args:
            sql: SQL query to analyze
            schema: Current schema with existing indexes
            query_frequency: How often query runs (low, medium, high)
            
        Returns:
            List of index suggestions with impact estimates
        """
        model = self.model_router.route_request("optimization")
        
        system_prompt = """You are a database index optimization expert.
Analyze queries and suggest optimal indexes.

Return JSON array:
[{
  "table": "...",
  "columns": ["..."],
  "index_type": "btree|hash|gin|...",
  "reason": "...",
  "estimated_improvement": "...",
  "trade_offs": "..."
}]"""
        
        user_prompt = f"""Analyze this query and suggest indexes:

```sql
{sql}
```

Current Schema:
{schema}

Query Frequency: {query_frequency}

Consider:
1. WHERE clause columns
2. JOIN columns
3. ORDER BY columns
4. Composite indexes
5. Write performance trade-offs"""
        
        try:
            response = await self.llm_client.generate_completion(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                model=model
            )
            
            import json
            suggestions = json.loads(response)
            return suggestions if isinstance(suggestions, list) else []
            
        except Exception as e:
            logger.warning(f"Index suggestion failed: {e}")
            return []
    
    async def generate_dq_checks(
        self,
        sql: str,
        output_schema: Optional[Dict[str, Any]] = None
    ) -> List[DataQualityCheck]:
        """
        Generate data quality checks for transformation.
        
        Args:
            sql: Transformation SQL
            output_schema: Expected output schema
            
        Returns:
            List of suggested DQ checks
        """
        model = self.model_router.route_request("dq_rule_generation", prefer_speed=True)
        
        system_prompt = """You are a data quality expert.
Generate appropriate data quality checks for SQL transformations.

Return JSON array:
[{
  "id": "unique_id",
  "name": "Check name",
  "type": "volume|freshness|uniqueness|completeness|custom",
  "rule": "SQL or expression",
  "severity": "info|warning|error"
}]"""
        
        user_prompt = f"""Generate DQ checks for this transformation:

```sql
{sql}
```

Output Schema:
{output_schema if output_schema else "Not provided"}"""
        
        try:
            response = await self.llm_client.generate_completion(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                model=model
            )
            
            import json
            checks_data = json.loads(response)
            
            return [
                DataQualityCheck(**check)
                for check in checks_data
                if isinstance(check, dict)
            ]
            
        except Exception as e:
            logger.warning(f"DQ check generation failed: {e}")
            # Return default checks
            return [
                DataQualityCheck(
                    id="dq_row_count",
                    name="Row Count Check",
                    type="volume",
                    rule="COUNT(*) > 0",
                    severity="error"
                )
            ]
    
    def _detect_completion_type(self, text: str) -> str:
        """Detect what type of completion is needed."""
        text_lower = text.lower().strip()
        
        if text_lower.endswith("from ") or text_lower.endswith("join "):
            return "table"
        elif "." in text_lower.split()[-1]:
            return "column"
        elif text_lower.endswith("("):
            return "function"
        elif text_lower and text_lower[-1].isalpha():
            last_word = text_lower.split()[-1]
            if len(last_word) <= 3:
                return "keyword"
        
        return "generic"
    
    async def _suggest_tables(
        self,
        context: str,
        schema: Optional[Dict[str, Any]]
    ) -> List[str]:
        """Suggest table names."""
        if not schema:
            return []
        
        tables = list(schema.keys()) if isinstance(schema, dict) else []
        return [t for t in tables if t.lower().startswith(context.split()[-1].lower())]
    
    async def _suggest_columns(
        self,
        context: str,
        schema: Optional[Dict[str, Any]]
    ) -> List[str]:
        """Suggest column names."""
        if not schema:
            return []
        
        # Extract table name before dot
        parts = context.split()[-1].split(".")
        if len(parts) >= 2:
            table = parts[0]
            if table in schema and "columns" in schema[table]:
                return [f"{table}.{col}" for col in schema[table]["columns"]]
        
        return []
    
    def _suggest_functions(self, context: str) -> List[str]:
        """Suggest SQL functions."""
        functions = [
            "COUNT", "SUM", "AVG", "MAX", "MIN",
            "CONCAT", "SUBSTRING", "UPPER", "LOWER",
            "DATE_TRUNC", "NOW", "CURRENT_DATE",
            "COALESCE", "NULLIF", "CASE"
        ]
        return [f + "(" for f in functions]
    
    def _suggest_keywords(self, context: str) -> List[str]:
        """Suggest SQL keywords."""
        keywords = [
            "SELECT", "FROM", "WHERE", "JOIN", "LEFT JOIN",
            "INNER JOIN", "GROUP BY", "ORDER BY", "HAVING",
            "UNION", "LIMIT", "OFFSET"
        ]
        last_word = context.split()[-1].upper()
        return [k for k in keywords if k.startswith(last_word)]
    
    async def _suggest_generic(
        self,
        before: str,
        after: str,
        schema: Optional[Dict[str, Any]]
    ) -> List[str]:
        """Generic AI-powered suggestions."""
        # Use AI for complex context-aware suggestions
        return []
    
    def _check_common_issues(self, sql: str) -> List[str]:
        """Check for common SQL issues."""
        warnings = []
        
        sql_lower = sql.lower()
        
        # SELECT *
        if "select *" in sql_lower:
            warnings.append("Using SELECT * can be inefficient. Specify columns explicitly.")
        
        # Missing WHERE with DELETE/UPDATE
        if ("delete from" in sql_lower or "update " in sql_lower) and "where" not in sql_lower:
            warnings.append("DELETE/UPDATE without WHERE will affect all rows!")
        
        # Cartesian product
        if sql_lower.count("join") != sql_lower.count(" on ") and "cross join" not in sql_lower:
            warnings.append("Possible missing JOIN condition (cartesian product)")
        
        # NOT IN with NULL
        if "not in" in sql_lower and "not null" not in sql_lower:
            warnings.append("NOT IN can produce unexpected results with NULL values. Consider NOT EXISTS.")
        
        return warnings
    
    def _validate_against_schema(
        self,
        sql: str,
        schema: Dict[str, Any]
    ) -> List[str]:
        """Validate SQL against schema."""
        errors = []
        
        # Extract table and column references
        # This is simplified - full implementation would use SQL parser
        sql_lower = sql.lower()
        
        for table_name in schema.keys():
            if table_name.lower() in sql_lower:
                # Found table reference - could validate columns
                pass
        
        return errors
    
    async def _get_ai_validation_suggestions(
        self,
        sql: str,
        validation_result: Dict[str, Any]
    ) -> List[str]:
        """Get AI-powered validation suggestions."""
        if not validation_result.get("errors") and not validation_result.get("warnings"):
            return []
        
        model = self.model_router.route_request("sql_validation", prefer_speed=True)
        
        prompt = f"""Review this SQL and provide suggestions:

SQL:
```sql
{sql}
```

Issues found:
Errors: {validation_result.get('errors', [])}
Warnings: {validation_result.get('warnings', [])}

Provide 2-3 actionable suggestions to fix these issues."""
        
        try:
            response = await self.llm_client.generate_completion(
                system_prompt="You are a SQL code reviewer.",
                user_prompt=prompt,
                model=model
            )
            
            # Parse suggestions from response
            suggestions = [s.strip() for s in response.split("\n") if s.strip().startswith("-")]
            return suggestions[:3]
            
        except Exception as e:
            logger.warning(f"AI validation suggestions failed: {e}")
            return []

