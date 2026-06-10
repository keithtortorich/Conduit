import yaml
import os
from app.core.config import settings

def update_hermes_config():
    hermes_config = {
        "providers": {
            "nvidia": {
                "api_key": settings.NVIDIA_API_KEY,
                "base_url": settings.NVIDIA_BASE_URL
            },
            "openrouter": {
                "api_key": settings.OPENROUTER_API_KEY,
                "base_url": settings.OPENROUTER_BASE_URL
            }
        },
        "active_provider": settings.ACTIVE_PROVIDER
    }
    
    os.makedirs(os.path.dirname(settings.HERMES_YAML_FILE), exist_ok=True)
    with open(settings.HERMES_YAML_FILE, "w") as f:
        yaml.dump(hermes_config, f)
