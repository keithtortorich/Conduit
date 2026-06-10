import os
from pydantic_settings import BaseSettings
from pathlib import Path

_HOME = Path.home()
_HERMES_ROOT = _HOME / ".hermes"
_CACHE_ROOT = _HERMES_ROOT / "cache"

class Settings(BaseSettings):
    PROJECT_NAME: str = "NIM Agent Desktop Backend"
    API_V1_STR: str = "/api"
    
    # Provider Settings
    NVIDIA_API_KEY: str = ""
    NVIDIA_BASE_URL: str = "https://integrate.api.nvidia.com/v1"
    
    OPENROUTER_API_KEY: str = ""
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"
    
    ACTIVE_PROVIDER: str = "nvidia" # "nvidia" or "openrouter"
    TIER: str = "free" # "free" or "pro"
    
    # Path Settings
    BACKEND_DIR: Path = Path(__file__).resolve().parent.parent.parent
    DATA_DIR: Path = BACKEND_DIR / "data"
    CURATED_MODELS_FILE: Path = DATA_DIR / "curated_models.json"
    
    # Tier & Usage
    USAGE_HISTORY_FILE: Path = _CACHE_ROOT / "usage_history.json"
    ANALYTICS_DIR: Path = Path.home() / ".conduit" / "analytics"
    ANALYTICS_FILE: Path = ANALYTICS_DIR / "analytics.json"
    ANALYTICS_CONSENT: bool = False
    
    # Enterprise Stubs
    ON_PREM_NIM_URL: str = ""
    WHITE_LABEL_APP_NAME: str = "NIM Agent Desktop"
    WHITE_LABEL_LOGO_PATH: str = ""
    
    HERMES_CONFIG_DIR: Path = _HERMES_ROOT
    CACHE_DIR: Path = _CACHE_ROOT
    MODEL_CATALOG_FILE: Path = _CACHE_ROOT / "model_catalog.json"
    HERMES_YAML_FILE: Path = _HERMES_ROOT / "config.yaml"
    
    class Config:
        env_file = ".env"

settings = Settings()

# Ensure directories exist
settings.HERMES_CONFIG_DIR.mkdir(parents=True, exist_ok=True)
settings.CACHE_DIR.mkdir(parents=True, exist_ok=True)
settings.ANALYTICS_DIR.mkdir(parents=True, exist_ok=True)
