import uvicorn
import socket
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api import chat, models, providers, tier, analytics, enterprise, settings as settings_api
from app.utils.rate_limiter import nim_rate_limiter
import sys

app = FastAPI(title=settings.PROJECT_NAME)

# Set all CORS enabled origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(models.router, prefix=settings.API_V1_STR, tags=["models"])
app.include_router(chat.router, prefix=settings.API_V1_STR, tags=["chat"])
app.include_router(providers.router, prefix=settings.API_V1_STR, tags=["providers"])
app.include_router(settings_api.router, prefix=settings.API_V1_STR, tags=["settings"])
app.include_router(tier.router, prefix=settings.API_V1_STR, tags=["tier"])
app.include_router(analytics.router, prefix=settings.API_V1_STR, tags=["analytics"])
app.include_router(enterprise.router, prefix=settings.API_V1_STR, tags=["enterprise"])

@app.get("/api/status")
async def get_status():
    return {
        "status": "ok",
        "active_provider": settings.ACTIVE_PROVIDER,
        "nvidia_configured": bool(settings.NVIDIA_API_KEY),
        "openrouter_configured": bool(settings.OPENROUTER_API_KEY),
        "rate_limit": nim_rate_limiter.get_status()
    }

def get_free_port():
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.bind(('', 0))
    port = s.getsockname()[1]
    s.close()
    return port

if __name__ == "__main__":
    port = get_free_port()
    # Explicitly print port for Electron to capture
    print(f"BACKEND_PORT:{port}")
    sys.stdout.flush()
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
