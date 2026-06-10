import time
from fastapi import APIRouter, HTTPException, Body
from fastapi.responses import StreamingResponse
from typing import List, Dict, Any, Optional, AsyncGenerator
from app.services.hermes_wrapper import hermes_wrapper
from app.services.tier_manager import tier_manager
from app.services.analytics_tracker import analytics_tracker
from app.core.config import settings

router = APIRouter()

async def logged_generator(
    generator: AsyncGenerator[str, None], 
    model: str, 
    provider: str,
    start_time: float
) -> AsyncGenerator[str, None]:
    ttfr_logged = False
    try:
        async for chunk in generator:
            if not ttfr_logged:
                ttfr = time.time() - start_time
                analytics_tracker.log_api_call(model=model, provider=provider, ttfr=ttfr)
                ttfr_logged = True
            yield chunk
        # Log usage after stream completes
        tier_manager.log_usage(model=model, provider=provider)
    except Exception as e:
        analytics_tracker.log_error("chat_stream_error", str(e))
        raise e

@router.post("/chat")
async def chat_endpoint(
    model: str = Body(...),
    messages: List[Dict[str, str]] = Body(...),
    stream: bool = Body(True),
    provider: Optional[str] = Body(None)
):
    target_provider = provider or settings.ACTIVE_PROVIDER
    start_time = time.time()
    try:
        if stream:
            generator = await hermes_wrapper.chat(
                model=model,
                messages=messages,
                stream=True,
                provider=provider
            )
            return StreamingResponse(
                logged_generator(generator, model, target_provider, start_time), 
                media_type="text/event-stream"
            )
        else:
            response = await hermes_wrapper.chat(
                model=model,
                messages=messages,
                stream=False,
                provider=provider
            )
            ttfr = time.time() - start_time
            analytics_tracker.log_api_call(model=model, provider=target_provider, ttfr=ttfr)
            tier_manager.log_usage(model=model, provider=target_provider)
            return response
    except Exception as e:
        analytics_tracker.log_error("chat_error", str(e))
        raise HTTPException(status_code=500, detail=str(e))
