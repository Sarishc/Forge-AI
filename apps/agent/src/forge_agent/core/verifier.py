"""
Task plan verifier for validating execution plans.
"""

import logging
from typing import Dict, List, Optional, Any
from dataclasses import dataclass

from ..models.schemas import TaskPlan, JobType, RiskLevel
from ..tools.registry import ToolRegistry
from ..connectors.registry import ConnectorRegistry
from ..utils.logger import get_logger

logger = get_logger(__name__)


@dataclass
class VerificationResult:
    """Result of plan verification."""
    is_valid: bool
    errors: List[str]
    warnings: List[str]
    feedback: str


class Verifier:
    """
    Verifier component that validates task plans before execution.
    """
    
    def __init__(self):
        """Initialize the verifier."""
        self._validation_rules = self._load_validation_rules()
    
    async def verify_plan(
        self,
        task_plan: TaskPlan,
        context: Dict[str, Any],
        tool_registry: ToolRegistry,
        connector_registry: ConnectorRegistry
    ) -> VerificationResult:
        """
        Verify a task plan for correctness and safety.
        
        Args:
            task_plan: Task plan to verify
            context: Planning context
            tool_registry: Available tools
            connector_registry: Available connectors
            
        Returns:
            Verification result
        """
        logger.info(f"Verifying plan with {len(task_plan.actions)} actions")
        
        errors = []
        warnings = []
        
        # Validate basic structure
        errors.extend(self._validate_structure(task_plan))
        
        # Validate actions
        errors.extend(self._validate_actions(task_plan, tool_registry, connector_registry))
        
        # Validate dependencies
        errors.extend(self._validate_dependencies(task_plan))
        
        # Validate risk assessment
        warnings.extend(self._validate_risk_assessment(task_plan))
        
        # Validate approval requirements
        errors.extend(self._validate_approval_requirements(task_plan))
        
        # Validate resource requirements
        warnings.extend(self._validate_resource_requirements(task_plan, context))
        
        is_valid = len(errors) == 0
        feedback = self._generate_feedback(errors, warnings)
        
        logger.info(f"Plan verification completed: valid={is_valid}, errors={len(errors)}, warnings={len(warnings)}")
        
        return VerificationResult(
            is_valid=is_valid,
            errors=errors,
            warnings=warnings,
            feedback=feedback
        )
    
    def _validate_structure(self, task_plan: TaskPlan) -> List[str]:
        """Validate basic plan structure."""
        errors = []
        
        if not task_plan.summary:
            errors.append("Plan summary is required")
        
        if not task_plan.actions:
            errors.append("Plan must have at least one action")
        
        if task_plan.risk_level not in [RiskLevel.LOW, RiskLevel.MEDIUM, RiskLevel.HIGH]:
            errors.append("Invalid risk level")
        
        return errors
    
    def _validate_actions(
        self,
        task_plan: TaskPlan,
        tool_registry: ToolRegistry,
        connector_registry: ConnectorRegistry
    ) -> List[str]:
        """Validate individual actions."""
        errors = []
        
        action_ids = set()
        
        for action in task_plan.actions:
            # Check for duplicate action IDs
            if action.id in action_ids:
                errors.append(f"Duplicate action ID: {action.id}")
            action_ids.add(action.id)
            
            # Validate action type
            if not isinstance(action.type, JobType):
                errors.append(f"Invalid action type for {action.id}: {action.type}")
            
            # Validate action configuration
            if not isinstance(action.config, dict):
                errors.append(f"Action config must be a dictionary for {action.id}")
            
            # Validate action-specific requirements
            action_errors = self._validate_action_specific(action)
            errors.extend(action_errors)
        
        return errors
    
    def _validate_action_specific(self, action) -> List[str]:
        """Validate action-specific requirements."""
        errors = []
        
        if action.type == JobType.MIGRATION_EXPAND_CONTRACT:
            if "target_schema" not in action.config:
                errors.append(f"Migration action {action.id} requires target_schema")
            if "changes" not in action.config:
                errors.append(f"Migration action {action.id} requires changes specification")
        
        elif action.type == JobType.BACKFILL_CHUNKED:
            if "target_table" not in action.config:
                errors.append(f"Backfill action {action.id} requires target_table")
            if "source" not in action.config:
                errors.append(f"Backfill action {action.id} requires source specification")
            if "chunk_size" in action.config and action.config["chunk_size"] <= 0:
                errors.append(f"Backfill action {action.id} requires positive chunk_size")
        
        elif action.type == JobType.PIPELINE_CREATE_OR_EDIT:
            if "pipeline_spec" not in action.config:
                errors.append(f"Pipeline action {action.id} requires pipeline_spec")
        
        elif action.type == JobType.DQ_CHECKS:
            if "checks" not in action.config:
                errors.append(f"DQ action {action.id} requires checks specification")
        
        elif action.type == JobType.CDC_INGEST:
            if "source_config" not in action.config:
                errors.append(f"CDC action {action.id} requires source_config")
            if "target_config" not in action.config:
                errors.append(f"CDC action {action.id} requires target_config")
        
        return errors
    
    def _validate_dependencies(self, task_plan: TaskPlan) -> List[str]:
        """Validate action dependencies."""
        errors = []
        
        action_ids = {action.id for action in task_plan.actions}
        
        for action in task_plan.actions:
            if action.dependencies:
                for dep_id in action.dependencies:
                    if dep_id not in action_ids:
                        errors.append(f"Action {action.id} depends on non-existent action {dep_id}")
        
        # Check for circular dependencies
        visited = set()
        rec_stack = set()
        
        def has_cycle(action_id: str) -> bool:
            if action_id in rec_stack:
                return True
            if action_id in visited:
                return False
            
            visited.add(action_id)
            rec_stack.add(action_id)
            
            # Find action by ID
            action = next((a for a in task_plan.actions if a.id == action_id), None)
            if action and action.dependencies:
                for dep_id in action.dependencies:
                    if has_cycle(dep_id):
                        return True
            
            rec_stack.remove(action_id)
            return False
        
        for action in task_plan.actions:
            if has_cycle(action.id):
                errors.append(f"Circular dependency detected involving action {action.id}")
                break
        
        return errors
    
    def _validate_risk_assessment(self, task_plan: TaskPlan) -> List[str]:
        """Validate risk assessment."""
        warnings = []
        
        # Check if risk level matches action types
        high_risk_actions = [
            JobType.MIGRATION_EXPAND_CONTRACT,
            JobType.BACKFILL_CHUNKED
        ]
        
        has_high_risk_actions = any(action.type in high_risk_actions for action in task_plan.actions)
        
        if has_high_risk_actions and task_plan.risk_level == RiskLevel.LOW:
            warnings.append("Plan contains high-risk actions but is marked as low risk")
        
        # Check if approval is required but not set
        if has_high_risk_actions and not task_plan.requires_approval:
            warnings.append("High-risk actions detected but approval not required")
        
        return warnings
    
    def _validate_approval_requirements(self, task_plan: TaskPlan) -> List[str]:
        """Validate approval requirements."""
        errors = []
        
        if task_plan.requires_approval and not task_plan.proposed_actions:
            errors.append("Plan requires approval but has no proposed actions")
        
        # Validate proposed actions
        proposed_action_ids = {pa.id for pa in task_plan.proposed_actions}
        for proposed_action in task_plan.proposed_actions:
            if not proposed_action.impact_estimate:
                errors.append(f"Proposed action {proposed_action.id} missing impact estimate")
            
            if proposed_action.type in ["MIGRATION_EXPAND_CONTRACT", "BACKFILL_CHUNKED"]:
                if not any(field in proposed_action.impact_estimate.dict() for field in ["rows_affected", "tables_affected", "downtime"]):
                    errors.append(f"High-risk proposed action {proposed_action.id} missing impact estimates")
        
        return errors
    
    def _validate_resource_requirements(self, task_plan: TaskPlan, context: Dict[str, Any]) -> List[str]:
        """Validate resource requirements."""
        warnings = []
        
        # Check estimated duration
        if task_plan.estimated_duration and task_plan.estimated_duration > 3600:  # 1 hour
            warnings.append("Plan estimated duration exceeds 1 hour")
        
        # Check if too many actions
        if len(task_plan.actions) > 10:
            warnings.append("Plan has many actions which may impact reliability")
        
        # Check for resource-intensive actions
        resource_intensive_types = [
            JobType.BACKFILL_CHUNKED,
            JobType.CDC_INGEST
        ]
        
        resource_intensive_count = sum(1 for action in task_plan.actions if action.type in resource_intensive_types)
        if resource_intensive_count > 3:
            warnings.append("Plan contains many resource-intensive actions")
        
        return warnings
    
    def _generate_feedback(self, errors: List[str], warnings: List[str]) -> str:
        """Generate human-readable feedback."""
        feedback_parts = []
        
        if errors:
            feedback_parts.append("CRITICAL ISSUES:")
            for error in errors:
                feedback_parts.append(f"- {error}")
            feedback_parts.append("")
        
        if warnings:
            feedback_parts.append("WARNINGS:")
            for warning in warnings:
                feedback_parts.append(f"- {warning}")
            feedback_parts.append("")
        
        if not errors and not warnings:
            feedback_parts.append("Plan validation passed successfully.")
        else:
            feedback_parts.append("Please address the issues above before proceeding.")
        
        return "\n".join(feedback_parts)
    
    def _load_validation_rules(self) -> Dict[str, Any]:
        """Load validation rules configuration."""
        return {
            "max_actions": 20,
            "max_duration": 7200,  # 2 hours
            "required_fields": {
                "summary": True,
                "actions": True,
                "risk_level": True
            },
            "action_requirements": {
                "MIGRATION_EXPAND_CONTRACT": ["target_schema", "changes"],
                "BACKFILL_CHUNKED": ["target_table", "source"],
                "PIPELINE_CREATE_OR_EDIT": ["pipeline_spec"],
                "DQ_CHECKS": ["checks"],
                "DEBUG_FIX": ["issue_description"],
                "CDC_INGEST": ["source_config", "target_config"]
            }
        }
    
    async def health_check(self) -> Dict[str, Any]:
        """Perform health check."""
        return {"status": "healthy"}
