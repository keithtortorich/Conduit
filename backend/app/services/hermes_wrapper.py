from typing import List, Dict, Any, AsyncGenerator, Optional
import logging
from app.services.nim_service import nim_service
from app.services.openrouter_service import openrouter_service
from app.services.tier_manager import tier_manager
from app.core.config import settings

logger = logging.getLogger(__name__)

class HermesWrapper:
    async def chat(
        self, 
        model: str, 
        messages: List[Dict[str, str]], 
        stream: bool = False,
        provider: Optional[str] = None
    ) -> Any:
        active_provider = provider or settings.ACTIVE_PROVIDER
        
        if stream:
            return self.chat_stream(model, messages, active_provider)
        
        try:
            return await self._call_provider(active_provider, model, messages)
        except Exception as e:
            logger.error(f"Provider {active_provider} failed: {e}")
            
            # Fallback logic
            if active_provider == "nvidia" and tier_manager.check_feature("max_fallback_chains") > 0:
                logger.info("Falling back to OpenRouter")
                # Note: We might need a different model name for OpenRouter
                # For now, just try with the same name or a default
                return await openrouter_service.chat_completion(
                    model=model,
                    messages=messages
                )
            raise e

    async def _call_provider(self, provider: str, model: str, messages: List[Dict[str, str]]) -> Any:
        if provider == "nvidia":
            return await nim_service.chat_completion(model=model, messages=messages)
        elif provider == "openrouter":
            return await openrouter_service.chat_completion(model=model, messages=messages)
        else:
            raise ValueError(f"Provider {provider} not supported")

    async def chat_stream(
        self, 
        model: str, 
        messages: List[Dict[str, str]], 
        provider: str
    ) -> AsyncGenerator[str, None]:
        # For streaming fallback, it's trickier because we might have already yielded chunks.
        # Simple implementation: no fallback for streaming if it fails mid-stream.
        # But if it fails at the start, we can fallback.
        
        try:
            if provider == "nvidia":
                async for chunk in nim_service.chat_completion_stream(model=model, messages=messages):
                    yield chunk
            elif provider == "openrouter":
                async for chunk in openrouter_service.chat_completion_stream(model=model, messages=messages):
                    yield chunk
            else:
                raise ValueError(f"Provider {provider} not supported for streaming")
        except Exception as e:
            logger.error(f"Streaming provider {provider} failed: {e}")
            # If we were on nvidia and haven't yielded anything yet (hard to track here without state),
            # we could potentially fallback. 
            # For now, just raise.
            raise e

hermes_wrapper = HermesWrapper()
