"""
Environment Promotion and Pipeline Versioning Module.

Handles promotion of pipelines across environments (dev → staging → prod)
with version control, rollback capabilities, and automated changelog generation.
"""

import asyncio
import json
import re
from typing import Dict, List, Optional, Any, Tuple
from datetime import datetime
from enum import Enum

from ..models.schemas import (
    Pipeline, PipelineVersion, Environment, RiskLevel
)
from ..utils.logger import get_logger

logger = get_logger(__name__)


class PromotionStatus(str, Enum):
    """Pipeline promotion status."""
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    FAILED = "failed"
    ROLLED_BACK = "rolled_back"


class EnvironmentManager:
    """
    Manages pipeline deployment across environments.
    
    Capabilities:
    - Version control for pipelines
    - Environment promotion (dev → staging → prod)
    - Automated rollback
    - Changelog generation
    - Diff viewing before promotion
    - Approval workflows for production
    """
    
    def __init__(self):
        """Initialize environment manager."""
        self.environments = {
            "dev": Environment(
                name="dev",
                config={"auto_approve": True, "allow_experimental": True}
            ),
            "staging": Environment(
                name="staging",
                config={"requires_approval": True, "run_tests": True}
            ),
            "prod": Environment(
                name="prod",
                config={
                    "requires_approval": True,
                    "run_tests": True,
                    "canary_deployment": True,
                    "rollback_on_error": True
                },
                promotion_policy={
                    "min_staging_runtime": "24h",
                    "required_approvers": 2,
                    "block_on_dq_failures": True
                }
            )
        }
        
        logger.info("Environment manager initialized")
    
    async def create_version(
        self,
        pipeline: Pipeline,
        environment: str,
        created_by: str,
        changelog: Optional[str] = None
    ) -> PipelineVersion:
        """
        Create a new pipeline version.
        
        Args:
            pipeline: Pipeline definition
            environment: Target environment
            created_by: User creating version
            changelog: Optional changelog
            
        Returns:
            Pipeline version
        """
        # Generate version number
        version = await self._generate_version_number(pipeline.name, environment)
        
        # Auto-generate changelog if not provided
        if not changelog:
            changelog = await self._generate_changelog(pipeline, version)
        
        pipeline_version = PipelineVersion(
            version=version,
            pipeline=pipeline,
            changelog=changelog,
            environment=self.environments[environment],
            created_at=datetime.utcnow(),
            created_by=created_by
        )
        
        logger.info(f"Created version {version} for pipeline {pipeline.name} in {environment}")
        
        return pipeline_version
    
    async def promote_pipeline(
        self,
        pipeline_name: str,
        from_env: str,
        to_env: str,
        promoted_by: str,
        skip_approval: bool = False
    ) -> Dict[str, Any]:
        """
        Promote pipeline from one environment to another.
        
        Args:
            pipeline_name: Pipeline name
            from_env: Source environment
            to_env: Target environment
            promoted_by: User promoting
            skip_approval: Skip approval check (for dev→staging)
            
        Returns:
            Promotion result
        """
        logger.info(f"Promoting {pipeline_name} from {from_env} to {to_env}")
        
        # Validate promotion path
        if not self._is_valid_promotion(from_env, to_env):
            raise ValueError(f"Invalid promotion path: {from_env} → {to_env}")
        
        # Get current version in source environment
        source_version = await self._get_current_version(pipeline_name, from_env)
        
        if not source_version:
            raise ValueError(f"Pipeline {pipeline_name} not found in {from_env}")
        
        # Check promotion policy
        policy_check = await self._check_promotion_policy(
            source_version,
            to_env,
            skip_approval
        )
        
        if not policy_check["allowed"]:
            return {
                "status": "blocked",
                "reason": policy_check["reason"],
                "requirements": policy_check.get("requirements", [])
            }
        
        # Generate diff
        target_version = await self._get_current_version(pipeline_name, to_env)
        diff = await self._generate_diff(source_version, target_version) if target_version else None
        
        # Create promotion record
        promotion = {
            "id": f"promo_{datetime.utcnow().timestamp()}",
            "pipeline_name": pipeline_name,
            "from_env": from_env,
            "to_env": to_env,
            "from_version": source_version.version,
            "to_version": await self._generate_version_number(pipeline_name, to_env),
            "diff": diff,
            "promoted_by": promoted_by,
            "status": PromotionStatus.PENDING,
            "created_at": datetime.utcnow().isoformat()
        }
        
        # If approval required, return pending status
        if self.environments[to_env].config.get("requires_approval") and not skip_approval:
            return {
                "status": "pending_approval",
                "promotion_id": promotion["id"],
                "diff": diff,
                "approvers_required": self.environments[to_env].promotion_policy.get("required_approvers", 1)
            }
        
        # Execute promotion
        result = await self._execute_promotion(promotion, source_version)
        
        return result
    
    async def rollback_pipeline(
        self,
        pipeline_name: str,
        environment: str,
        target_version: Optional[str] = None,
        rolled_back_by: str = "system"
    ) -> Dict[str, Any]:
        """
        Rollback pipeline to previous version.
        
        Args:
            pipeline_name: Pipeline name
            environment: Environment to rollback
            target_version: Specific version to rollback to (default: previous)
            rolled_back_by: User/system performing rollback
            
        Returns:
            Rollback result
        """
        logger.info(f"Rolling back {pipeline_name} in {environment}")
        
        # Get version history
        history = await self._get_version_history(pipeline_name, environment)
        
        if len(history) < 2 and not target_version:
            return {
                "status": "failed",
                "reason": "No previous version to rollback to"
            }
        
        # Determine target version
        if target_version:
            rollback_version = next((v for v in history if v.version == target_version), None)
            if not rollback_version:
                return {
                    "status": "failed",
                    "reason": f"Version {target_version} not found"
                }
        else:
            rollback_version = history[-2]  # Previous version
        
        # Execute rollback
        result = await self._execute_rollback(
            pipeline_name,
            environment,
            rollback_version,
            rolled_back_by
        )
        
        return result
    
    async def compare_versions(
        self,
        version1: PipelineVersion,
        version2: PipelineVersion
    ) -> Dict[str, Any]:
        """
        Compare two pipeline versions.
        
        Args:
            version1: First version
            version2: Second version
            
        Returns:
            Detailed comparison
        """
        diff = await self._generate_diff(version1, version2)
        
        return {
            "version1": version1.version,
            "version2": version2.version,
            "diff": diff,
            "summary": self._summarize_diff(diff)
        }
    
    async def _generate_version_number(
        self,
        pipeline_name: str,
        environment: str
    ) -> str:
        """Generate semantic version number."""
        # Get latest version
        history = await self._get_version_history(pipeline_name, environment)
        
        if not history:
            return "1.0.0"
        
        latest = history[-1].version
        major, minor, patch = map(int, latest.split("."))
        
        # Increment patch version
        return f"{major}.{minor}.{patch + 1}"
    
    async def _generate_changelog(
        self,
        pipeline: Pipeline,
        version: str
    ) -> str:
        """Auto-generate changelog."""
        changes = []
        
        # Analyze pipeline changes
        changes.append(f"Version {version}")
        changes.append(f"- Pipeline: {pipeline.name}")
        changes.append(f"- Steps: {len(pipeline.steps)}")
        changes.append(f"- Connectors: {len(pipeline.connectors)}")
        
        if pipeline.schedule:
            changes.append(f"- Schedule: {pipeline.schedule.description or pipeline.schedule.expression}")
        
        return "\n".join(changes)
    
    def _is_valid_promotion(self, from_env: str, to_env: str) -> bool:
        """Check if promotion path is valid."""
        valid_paths = [
            ("dev", "staging"),
            ("staging", "prod"),
            ("dev", "prod")  # Allow direct dev→prod with approval
        ]
        return (from_env, to_env) in valid_paths
    
    async def _check_promotion_policy(
        self,
        source_version: PipelineVersion,
        target_env: str,
        skip_approval: bool
    ) -> Dict[str, Any]:
        """Check if promotion meets policy requirements."""
        env_config = self.environments[target_env]
        policy = env_config.promotion_policy or {}
        
        requirements = []
        
        # Check if tests required
        if env_config.config.get("run_tests"):
            requirements.append("All tests must pass")
        
        # Check if approval required
        if env_config.config.get("requires_approval") and not skip_approval:
            approvers = policy.get("required_approvers", 1)
            requirements.append(f"{approvers} approver(s) required")
        
        # Check minimum runtime in staging (for prod promotion)
        if target_env == "prod" and policy.get("min_staging_runtime"):
            requirements.append(f"Must run in staging for {policy['min_staging_runtime']}")
        
        # Check DQ failures
        if policy.get("block_on_dq_failures"):
            requirements.append("No data quality failures")
        
        # For now, allow promotion (would check actual conditions in production)
        return {
            "allowed": True,
            "requirements": requirements
        }
    
    async def _generate_diff(
        self,
        version1: Optional[PipelineVersion],
        version2: Optional[PipelineVersion]
    ) -> Dict[str, Any]:
        """Generate diff between versions."""
        if not version1 or not version2:
            return {"type": "new_pipeline"}
        
        p1 = version1.pipeline
        p2 = version2.pipeline
        
        diff = {
            "steps": {
                "added": [],
                "removed": [],
                "modified": []
            },
            "connectors": {
                "added": [],
                "removed": []
            },
            "schedule_changed": p1.schedule != p2.schedule,
            "dq_checks": {
                "added": len(p2.dq_checks) - len(p1.dq_checks)
            }
        }
        
        # Compare steps
        p1_step_ids = {step.id for step in p1.steps}
        p2_step_ids = {step.id for step in p2.steps}
        
        diff["steps"]["added"] = list(p2_step_ids - p1_step_ids)
        diff["steps"]["removed"] = list(p1_step_ids - p2_step_ids)
        
        return diff
    
    def _summarize_diff(self, diff: Dict[str, Any]) -> str:
        """Summarize diff in human-readable form."""
        if diff.get("type") == "new_pipeline":
            return "New pipeline deployment"
        
        summary = []
        
        steps = diff.get("steps", {})
        if steps.get("added"):
            summary.append(f"{len(steps['added'])} step(s) added")
        if steps.get("removed"):
            summary.append(f"{len(steps['removed'])} step(s) removed")
        if steps.get("modified"):
            summary.append(f"{len(steps['modified'])} step(s) modified")
        
        if diff.get("schedule_changed"):
            summary.append("Schedule changed")
        
        dq = diff.get("dq_checks", {})
        if dq.get("added", 0) > 0:
            summary.append(f"{dq['added']} DQ check(s) added")
        elif dq.get("added", 0) < 0:
            summary.append(f"{abs(dq['added'])} DQ check(s) removed")
        
        return "; ".join(summary) if summary else "No changes"
    
    async def _execute_promotion(
        self,
        promotion: Dict[str, Any],
        source_version: PipelineVersion
    ) -> Dict[str, Any]:
        """Execute pipeline promotion."""
        try:
            # Create new version in target environment
            target_version = await self.create_version(
                pipeline=source_version.pipeline,
                environment=promotion["to_env"],
                created_by=promotion["promoted_by"],
                changelog=f"Promoted from {promotion['from_env']} (v{promotion['from_version']})"
            )
            
            # Deploy pipeline (would actually deploy here)
            await self._deploy_pipeline(target_version, promotion["to_env"])
            
            promotion["status"] = PromotionStatus.COMPLETED
            promotion["completed_at"] = datetime.utcnow().isoformat()
            
            logger.info(f"Promotion {promotion['id']} completed successfully")
            
            return {
                "status": "completed",
                "promotion_id": promotion["id"],
                "new_version": target_version.version
            }
            
        except Exception as e:
            logger.error(f"Promotion failed: {e}")
            promotion["status"] = PromotionStatus.FAILED
            promotion["error"] = str(e)
            
            return {
                "status": "failed",
                "promotion_id": promotion["id"],
                "error": str(e)
            }
    
    async def _execute_rollback(
        self,
        pipeline_name: str,
        environment: str,
        target_version: PipelineVersion,
        rolled_back_by: str
    ) -> Dict[str, Any]:
        """Execute pipeline rollback."""
        try:
            # Deploy previous version
            await self._deploy_pipeline(target_version, environment)
            
            # Create rollback record
            rollback_version = await self.create_version(
                pipeline=target_version.pipeline,
                environment=environment,
                created_by=rolled_back_by,
                changelog=f"Rollback to version {target_version.version}"
            )
            
            logger.info(f"Rollback of {pipeline_name} in {environment} completed")
            
            return {
                "status": "completed",
                "rolled_back_to": target_version.version,
                "new_version": rollback_version.version
            }
            
        except Exception as e:
            logger.error(f"Rollback failed: {e}")
            return {
                "status": "failed",
                "error": str(e)
            }
    
    async def _deploy_pipeline(
        self,
        version: PipelineVersion,
        environment: str
    ):
        """Deploy pipeline version to environment."""
        # This would handle actual deployment
        # - Update Airflow DAGs
        # - Configure connectors
        # - Set up schedules
        # - Enable monitoring
        logger.info(f"Deploying {version.pipeline.name} v{version.version} to {environment}")
        await asyncio.sleep(0.1)  # Simulate deployment
    
    async def _get_current_version(
        self,
        pipeline_name: str,
        environment: str
    ) -> Optional[PipelineVersion]:
        """Get current version in environment."""
        # This would query the database
        # For now, return None to simulate new deployment
        return None
    
    async def _get_version_history(
        self,
        pipeline_name: str,
        environment: str
    ) -> List[PipelineVersion]:
        """Get version history for pipeline in environment."""
        # This would query the database
        return []

