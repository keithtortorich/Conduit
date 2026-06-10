import json
import os
from pathlib import Path
from typing import Dict, Any
from app.core.config import settings

class EnterpriseConfigManager:
    def __init__(self):
        self.config_file = settings.HERMES_CONFIG_DIR / "enterprise_config.json"
        self._ensure_config_file()

    def _ensure_config_file(self):
        if not self.config_file.exists():
            self.config_file.parent.mkdir(parents=True, exist_ok=True)
            with open(self.config_file, "w") as f:
                json.dump({}, f)

    def get_config(self) -> Dict[str, Any]:
        try:
            with open(self.config_file, "r") as f:
                return json.load(f)
        except (json.JSONDecodeError, IOError):
            return {}

    def update_config(self, config_data: Dict[str, Any]) -> Dict[str, Any]:
        current_config = self.get_config()
        current_config.update(config_data)
        
        with open(self.config_file, "w") as f:
            json.dump(current_config, f, indent=2)
            
        return current_config

enterprise_config_manager = EnterpriseConfigManager()
