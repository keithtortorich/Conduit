import httpx
import json
from typing import List, Dict, Any, AsyncGenerator
from app.core.config import settings

class OpenRouterService:
    def __init__(self):
        self.api_key = settings.OPENROUTER_API_KEY
        self.base_url = settings.OPENROUTER_BASE_URL

    async def chat_completion_stream(
        self, 
        model: str, 
        messages: List[Dict[str, str]], 
        **kwargs
    ) -> AsyncGenerator[str, None]:
        if not self.api_key:
            raise ValueError("OpenRouter API Key not configured")

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "HTTP-Referer": "https://github.com/nim-agent-desktop",
            "X-Title": "NIM Agent Desktop",
            "Content-Type": "application/json",
            "Accept": "text/event-stream"
        }

        payload = {
            "model": model,
            "messages": messages,
            "stream": True,
            **kwargs
        }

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
            raise ValueError("OpenRouter API Key not configured")

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "HTTP-Referer": "https://github.com/nim-agent-desktop",
            "X-Title": "NIM Agent Desktop",
            "Content-Type": "application/json"
        }

        payload = {
            "model": model,
            "messages": messages,
            "stream": False,
            **kwargs
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                f"{self.base_url}/chat/completions",
                headers=headers,
                json=payload
            )
            response.raise_for_status()
            return response.json()

openrouter_service = OpenRouterService()
