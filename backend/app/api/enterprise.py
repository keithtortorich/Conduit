from fastapi import APIRouter, Body
from typing import Optional
from app.services.enterprise_config import enterprise_config_manager

router = APIRouter()

@router.get("/enterprise/config")
async def get_enterprise_config():
    return enterprise_config_manager.get_config()

@router.post("/enterprise/config")
async def update_enterprise_config(
    on_prem_nim_url: Optional[str] = Body(None),
    app_name: Optional[str] = Body(None),
    logo_path: Optional[str] = Body(None)
):
    update_data = {}
    if on_prem_nim_url is not None:
        update_data["on_prem_nim_url"] = on_prem_nim_url
    if app_name is not None:
        update_data["app_name"] = app_name
    if logo_path is not None:
        update_data["logo_path"] = logo_path
        
    return enterprise_config_manager.update_config(update_data)
