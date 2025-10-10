"""
LLM client utilities for the FORGE agent.
"""

import asyncio
import logging
from typing import Dict, Any, Optional
import openai
from anthropic import Anthropic

from .logger import get_logger

logger = get_logger(__name__)


class LLMClient:
    """Client for interacting with various LLM providers."""
    
    def __init__(self):
        """Initialize the LLM client."""
        self.openai_client = openai.AsyncOpenAI(
            api_key=openai.api_key or "your-openai-api-key"
        )
        self.anthropic_client = Anthropic(
            api_key="your-anthropic-api-key"
        )
    
    async def generate_completion(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str = "gpt-4",
        max_tokens: int = 4000,
        temperature: float = 0.1
    ) -> str:
        """
        Generate completion using the specified model.
        
        Args:
            system_prompt: System prompt
            user_prompt: User prompt
            model: Model to use
            max_tokens: Maximum tokens to generate
            temperature: Sampling temperature
            
        Returns:
            Generated completion
        """
        try:
            if model.startswith("gpt") or model.startswith("gpt-3.5"):
                return await self._generate_openai_completion(
                    system_prompt, user_prompt, model, max_tokens, temperature
                )
            elif model.startswith("claude"):
                return await self._generate_anthropic_completion(
                    system_prompt, user_prompt, model, max_tokens, temperature
                )
            else:
                # Default to OpenAI
                return await self._generate_openai_completion(
                    system_prompt, user_prompt, "gpt-4", max_tokens, temperature
                )
        except Exception as e:
            logger.error(f"LLM generation failed: {str(e)}")
            raise
    
    async def _generate_openai_completion(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str,
        max_tokens: int,
        temperature: float
    ) -> str:
        """Generate completion using OpenAI."""
        response = await self.openai_client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            max_tokens=max_tokens,
            temperature=temperature
        )
        
        return response.choices[0].message.content
    
    async def _generate_anthropic_completion(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str,
        max_tokens: int,
        temperature: float
    ) -> str:
        """Generate completion using Anthropic."""
        response = await self.anthropic_client.messages.create(
            model=model,
            max_tokens=max_tokens,
            temperature=temperature,
            system=system_prompt,
            messages=[
                {"role": "user", "content": user_prompt}
            ]
        )
        
        return response.content[0].text
    
    async def health_check(self) -> Dict[str, Any]:
        """Perform health check."""
        try:
            # Test OpenAI connection
            await self.openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[{"role": "user", "content": "test"}],
                max_tokens=1
            )
            return {"status": "healthy", "providers": ["openai"]}
        except Exception as e:
            return {"status": "unhealthy", "error": str(e)}
