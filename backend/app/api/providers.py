from fastapi import APIRouter, Body, HTTPException
from app.core.config import settings
from app.services.tier_manager import tier_manager
from app.services.analytics_tracker import analytics_tracker
from app.services.config_manager import update_hermes_config

router = APIRouter()

@router.get("/providers")
async def get_providers():
    limits = tier_manager.get_limits()
    return {
        "providers": [
            {"id": "nvidia", "name": "NVIDIA NIM", "is_configured": bool(settings.NVIDIA_API_KEY)},
            {"id": "openrouter", "name": "OpenRouter", "is_configured": bool(settings.OPENROUTER_API_KEY)}
        ],
        "active_provider": settings.ACTIVE_PROVIDER,
        "limits": {
            "max_providers": limits["max_providers"]
        }
    }

@router.post("/providers/switch")
async def switch_provider(provider: str = Body(..., embed=True)):
    if provider not in ["nvidia", "openrouter"]:
        raise HTTPException(status_code=400, detail="Invalid provider")
    
    # Check if configured
    is_configured = False
    if provider == "nvidia" and settings.NVIDIA_API_KEY:
        is_configured = True
    elif provider == "openrouter" and settings.OPENROUTER_API_KEY:
        is_configured = True
    
    if not is_configured:
        raise HTTPException(status_code=403, detail=f"Provider {provider} is not configured")

    old_provider = settings.ACTIVE_PROVIDER
    settings.ACTIVE_PROVIDER = provider
    analytics_tracker.log_provider_switch(old_provider, provider)
    
    update_hermes_config()
    return {"active_provider": settings.ACTIVE_PROVIDER}
