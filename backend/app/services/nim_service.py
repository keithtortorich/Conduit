import httpx
import json
from typing import List, Dict, Any, Optional, AsyncGenerator
from app.core.config import settings
from app.utils.rate_limiter import nim_rate_limiter

class NIMService:
    def __init__(self):
        self.api_key = settings.NVIDIA_API_KEY
        self.base_url = settings.NVIDIA_BASE_URL

    async def chat_completion_stream(
        self, 
        model: str, 
        messages: List[Dict[str, str]], 
        **kwargs
    ) -> AsyncGenerator[str, None]:
        if not self.api_key:
            raise ValueError("NVIDIA API Key not configured")

        await nim_rate_limiter.wait_if_needed()

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "Accept": "text/event-stream"
        }

        payload = {
            "model": model,
            "messages": messages,
            "stream": True,
            **kwargs
        }

        # Apply reasoning bug workaround
        # Hermes 3 models on NIM are reasoning models and require this workaround
        is_reasoning_model = any(kw in model.lower() for kw in ["hermes-3", "reasoning", "thought"])
        if is_reasoning_model:
            payload["reasoning_effort"] = "high"

        async with httpx.AsyncClient(timeout=60.0) as client:
            async with client.stream(
                "POST",
                f"{self.base_url}/chat/completions",
                headers=headers,
                json=payload
            ) as response:
                response.raise_for_status()
                async for line in response.aiter_lines():
                    if line.startswith("data: "):
                        yield line
                    elif line.strip() == "data: [DONE]":
                        yield "data: [DONE]"
                        break

    async def chat_completion(
        self, 
        model: str, 
        messages: List[Dict[str, str]], 
        **kwargs
    ) -> Any:
        if not self.api_key:
            raise ValueError("NVIDIA API Key not configured")

        await nim_rate_limiter.wait_if_needed()

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": model,
            "messages": messages,
            "stream": False,
            **kwargs
        }

        # Apply reasoning bug workaround
        # Hermes 3 models on NIM are reasoning models and require this workaround
        is_reasoning_model = any(kw in model.lower() for kw in ["hermes-3", "reasoning", "thought"])
        if is_reasoning_model:
            payload["reasoning_effort"] = "high"

        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                f"{self.base_url}/chat/completions",
                headers=headers,
                json=payload
            )
            response.raise_for_status()
            return response.json()

nim_service = NIMService()
