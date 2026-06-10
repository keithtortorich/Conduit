from fastapi import APIRouter, Body
from typing import Optional
from app.services.tier_manager import tier_manager
from app.core.config import settings

router = APIRouter()

@router.get("/tier")
async def get_tier():
    return tier_manager.get_tier_info()

@router.post("/tier/upgrade")
async def upgrade_tier(license_key: str = Body(..., embed=True)):
    # Simple placeholder for license validation
    if license_key == "PRO-LICENSE-2024":
        settings.TIER = "pro"
        tier_manager.tier = "pro"
        return {"status": "success", "tier": "pro"}
    return {"status": "error", "message": "Invalid license key"}, 400

@router.get("/usage")
async def get_usage():
    return tier_manager.get_usage_summary()
