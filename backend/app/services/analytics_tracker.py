import json
import os
import threading
import time
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from pathlib import Path
from app.core.config import settings

class AnalyticsTracker:
    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super(AnalyticsTracker, cls).__new__(cls)
                cls._instance._initialized = False
            return cls._instance

    def __init__(self):
        if self._initialized:
            return
        
        self.analytics_dir = settings.ANALYTICS_DIR
        self.current_session_id = datetime.now().strftime("%Y%m%d%H%M%S")
        self._ensure_analytics_dir()
        
        # Thread-safe session stats
        self.stats_lock = threading.Lock()
        self.session_stats = {
            "start_time": datetime.now().isoformat(),
            "api_calls": 0,
            "models_invoked": set(),
            "provider_switches": 0,
            "error_counts": 0,
            "ttfr_list": []
        }
        
        self._initialized = True

    def _ensure_analytics_dir(self):
        self.analytics_dir.mkdir(parents=True, exist_ok=True)

    def _get_log_file(self):
        date_str = datetime.now().strftime("%Y-%m-%d")
        return self.analytics_dir / f"analytics-{date_str}.log"

    def _rotate_logs(self):
        """Keep last 30 days of logs."""
        cutoff = datetime.now() - timedelta(days=30)
        for log_file in self.analytics_dir.glob("analytics-*.log"):
            try:
                # Extract date from analytics-YYYY-MM-DD.log
                date_part = log_file.stem.split("analytics-")[1]
                file_date = datetime.strptime(date_part, "%Y-%m-%d")
                if file_date < cutoff:
                    log_file.unlink()
            except (IndexError, ValueError):
                continue

    def _write_log(self, event_type: str, data: Dict[str, Any]):
        if not settings.ANALYTICS_CONSENT:
            return

        entry = {
            "timestamp": datetime.now().isoformat(),
            "session_id": self.current_session_id,
            "type": event_type,
            "data": data
        }
        
        with self._lock:
            self._rotate_logs()
            with open(self._get_log_file(), "a") as f:
                f.write(json.dumps(entry) + "\n")

    def log_api_call(self, model: str, provider: str, ttfr: float = None):
        with self.stats_lock:
            self.session_stats["api_calls"] += 1
            self.session_stats["models_invoked"].add(model)
            if ttfr is not None:
                self.session_stats["ttfr_list"].append(ttfr)
        
        self._write_log("api_call", {
            "model": model,
            "provider": provider,
            "ttfr": ttfr
        })

    def log_error(self, error_type: str, message: str):
        with self.stats_lock:
            self.session_stats["error_counts"] += 1
        
        self._write_log("error", {
            "error_type": error_type,
            "message": message
        })

    def log_provider_switch(self, from_provider: str, to_provider: str):
        with self.stats_lock:
            self.session_stats["provider_switches"] += 1
        
        self._write_log("provider_switch", {
            "from": from_provider,
            "to": to_provider
        })

    def get_session_summary(self) -> Dict[str, Any]:
        with self.stats_lock:
            avg_ttfr = 0
            if self.session_stats["ttfr_list"]:
                avg_ttfr = sum(self.session_stats["ttfr_list"]) / len(self.session_stats["ttfr_list"])
            
            return {
                "session_id": self.current_session_id,
                "start_time": self.session_stats["start_time"],
                "api_calls": self.session_stats["api_calls"],
                "models_invoked": list(self.session_stats["models_invoked"]),
                "provider_switches": self.session_stats["provider_switches"],
                "error_counts": self.session_stats["error_counts"],
                "avg_ttfr_ms": round(avg_ttfr * 1000, 2) if avg_ttfr else 0
            }

analytics_tracker = AnalyticsTracker()
