from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
import json
import os
from pathlib import Path
from app.core.config import settings

class TierManager:
    def __init__(self):
        # Allow env var to override default "free"
        self.tier = os.getenv("TIER", settings.TIER)
        self.history_file = settings.USAGE_HISTORY_FILE
        self._ensure_history_file()

    def _ensure_history_file(self):
        if not self.history_file.exists():
            self.history_file.parent.mkdir(parents=True, exist_ok=True)
            with open(self.history_file, "w") as f:
                json.dump([], f)

    def get_tier_info(self) -> Dict[str, Any]:
        limits = self.get_limits()
        locked = self.get_locked_features()
        return {
            "tier": self.tier,
            "limits": limits,
            "features_locked": locked,
            "can_upgrade": self.tier == "free"
        }

    def get_limits(self) -> Dict[str, Any]:
        if self.tier == "pro":
            return {
                "max_providers": 5,
                "catalog_export": True,
                "history_retention_days": None, # unlimited
                "max_fallback_chains": 5
            }
        elif self.tier == "enterprise":
            return {
                "max_providers": 10,
                "catalog_export": True,
                "history_retention_days": None,
                "max_fallback_chains": 10
            }
        else: # free
            return {
                "max_providers": 1,
                "catalog_export": False,
                "history_retention_days": 7,
                "max_fallback_chains": 0
            }

    def get_locked_features(self) -> List[str]:
        if self.tier in ["pro", "enterprise"]:
            return []
        return ["fallback_chains", "catalog_export", "analytics_dashboard", "long_history"]

    def check_feature(self, feature_name: str) -> Any:
        limits = self.get_limits()
        if feature_name in limits:
            return limits[feature_name]
        
        # Check if it's a binary feature not in limits
        locked = self.get_locked_features()
        return feature_name not in locked

    def log_usage(self, model: str, provider: str, tokens: int = 0):
        entry = {
            "timestamp": datetime.now().isoformat(),
            "model": model,
            "provider": provider,
            "tokens": tokens
        }
        
        history = self.get_usage_history(apply_retention=False)
        history.append(entry)
        
        # Apply retention on write too to keep file size small
        history = self._apply_retention_policy(history)
        
        with open(self.history_file, "w") as f:
            json.dump(history, f, indent=2)

    def get_usage_history(self, apply_retention: bool = True) -> List[Dict[str, Any]]:
        if not self.history_file.exists():
            return []
        
        try:
            with open(self.history_file, "r") as f:
                history = json.load(f)
        except (json.JSONDecodeError, IOError):
            return []

        if apply_retention:
            return self._apply_retention_policy(history)
        return history

    def _apply_retention_policy(self, history: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        limits = self.get_limits()
        retention_days = limits["history_retention_days"]
        
        if retention_days is None:
            return history
            
        cutoff = datetime.now() - timedelta(days=retention_days)
        return [
            entry for entry in history 
            if datetime.fromisoformat(entry["timestamp"]) > cutoff
        ]

    def get_usage_summary(self) -> Dict[str, Any]:
        history = self.get_usage_history()
        if not history:
            return {
                "call_count": 0,
                "models_used": [],
                "time_range": None
            }
        
        models = list(set(entry["model"] for entry in history))
        timestamps = [datetime.fromisoformat(entry["timestamp"]) for entry in history]
        
        return {
            "call_count": len(history),
            "models_used": models,
            "time_range": {
                "start": min(timestamps).isoformat(),
                "end": max(timestamps).isoformat()
            }
        }

tier_manager = TierManager()
