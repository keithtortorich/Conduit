import json
import httpx
from typing import List, Dict, Any
from app.core.config import settings

class CatalogManager:
    def __init__(self):
        self.catalog_file = settings.MODEL_CATALOG_FILE
        self.cached_models = self._load_cache()

    def _load_cache(self) -> List[Dict[str, Any]]:
        if self.catalog_file.exists():
            try:
                with open(self.catalog_file, "r") as f:
                    return json.load(f)
            except Exception:
                pass
        
        # Fallback to curated models if no cache
        return self._load_curated()

    def _load_curated(self) -> List[Dict[str, Any]]:
        if settings.CURATED_MODELS_FILE.exists():
            try:
                with open(settings.CURATED_MODELS_FILE, "r") as f:
                    return json.load(f)
            except Exception as e:
                print(f"Error loading curated models: {e}")
        return []

    def _save_cache(self, models: List[Dict[str, Any]]):
        self.catalog_file.parent.mkdir(parents=True, exist_ok=True)
        with open(self.catalog_file, "w") as f:
            json.dump(models, f, indent=2)
        self.cached_models = models

    async def fetch_nim_models(self) -> List[Dict[str, Any]]:
        if not settings.NVIDIA_API_KEY:
            return self.cached_models or self._load_curated()
        
        headers = {
            "Authorization": f"Bearer {settings.NVIDIA_API_KEY}",
            "Accept": "application/json"
        }
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(f"{settings.NVIDIA_BASE_URL}/models", headers=headers)
                if response.status_code == 200:
                    models_data = response.json().get("data", [])
                    # Transform or curate as needed
                    curated_models = []
                    for m in models_data:
                        curated_models.append({
                            "id": m["id"],
                            "name": m.get("id", "").split("/")[-1],
                            "provider": "nvidia",
                            "owned_by": m.get("owned_by"),
                            "metadata": m
                        })
                    self._save_cache(curated_models)
                    return curated_models
                else:
                    # If API call fails (e.g., 401, 429, 500), fall back to curated/cache
                    print(f"NIM API returned status {response.status_code}")
        except Exception as e:
            print(f"Error fetching models from NIM API: {e}")
            
        return self.cached_models or self._load_curated()

    def get_models(self) -> List[Dict[str, Any]]:
        return self.cached_models or self._load_curated()

catalog_manager = CatalogManager()
