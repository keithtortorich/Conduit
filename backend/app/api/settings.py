from fastapi import APIRouter, Body, HTTPException
from app.core.config import settings
from app.services.tier_manager import tier_manager
from typing import Optional
import yaml
import os

from app.services.config_manager import update_hermes_config

router = APIRouter()

@router.get("/settings")
async def get_settings():
    return {
        "nvidia_api_key": settings.NVIDIA_API_KEY,
        "openrouter_api_key": settings.OPENROUTER_API_KEY,
        "active_provider": settings.ACTIVE_PROVIDER,
        "tier": tier_manager.tier,
        "analytics_consent": settings.ANALYTICS_CONSENT,
        "enterprise": {
            "on_prem_nim_url": settings.ON_PREM_NIM_URL,
            "white_label_app_name": settings.WHITE_LABEL_APP_NAME,
            "white_label_logo_path": settings.WHITE_LABEL_LOGO_PATH
        }
    }

@router.post("/settings")
async def update_settings(
    nvidia_api_key: Optional[str] = Body(None),
    openrouter_api_key: Optional[str] = Body(None),
    active_provider: Optional[str] = Body(None),
    analytics_consent: Optional[bool] = Body(None),
    on_prem_nim_url: Optional[str] = Body(None),
    white_label_app_name: Optional[str] = Body(None),
    white_label_logo_path: Optional[str] = Body(None)
):
    if nvidia_api_key is not None:
        settings.NVIDIA_API_KEY = nvidia_api_key
    if openrouter_api_key is not None:
        settings.OPENROUTER_API_KEY = openrouter_api_key
    if active_provider is not None:
        settings.ACTIVE_PROVIDER = active_provider
    if analytics_consent is not None:
        settings.ANALYTICS_CONSENT = analytics_consent
    
    # Enterprise stubs
    if on_prem_nim_url is not None:
        settings.ON_PREM_NIM_URL = on_prem_nim_url
    if white_label_app_name is not None:
        settings.WHITE_LABEL_APP_NAME = white_label_app_name
    if white_label_logo_path is not None:
        settings.WHITE_LABEL_LOGO_PATH = white_label_logo_path

    update_hermes_config()
    return await get_settings()
