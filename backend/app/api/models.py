from fastapi import APIRouter, HTTPException, Body
from typing import List, Dict, Any
from app.services.catalog_manager import catalog_manager
from app.services.tier_manager import tier_manager

router = APIRouter()

@router.get("/models")
async def get_models():
    models = await catalog_manager.fetch_nim_models()
    # Contract: returns { models: [...] } with id, name, provider, context_length
    result = []
    for m in models:
        # Default context_length to 128k if not found
        context_length = m.get("metadata", {}).get("context_window", 128000)
        result.append({
            "id": m["id"],
            "name": m["name"],
            "provider": m["provider"],
            "context_length": context_length
        })
    return {"models": result}

@router.post("/models/refresh")
async def refresh_models():
    models = await catalog_manager.fetch_nim_models()
    result = []
    for m in models:
        context_length = m.get("metadata", {}).get("context_window", 128000)
        result.append({
            "id": m["id"],
            "name": m["name"],
            "provider": m["provider"],
            "context_length": context_length
        })
    return {"models": result}

@router.get("/models/export")
async def export_catalog():
    if not tier_manager.check_feature("catalog_export"):
        raise HTTPException(status_code=403, detail="Catalog export is a Pro feature")
    
    models = catalog_manager.get_models()
    return {"models": models}

@router.post("/models")
async def add_custom_model(model: Dict[str, Any] = Body(...)):
    if not tier_manager.check_feature("catalog_export"): # Using same gate for curation
        raise HTTPException(status_code=403, detail="Custom model curation is a Pro feature")
    
    # Simple add to local catalog (not persisted in this demo, but logic is there)
    models = catalog_manager.get_models()
    models.append(model)
    return {"status": "success", "model": model}
