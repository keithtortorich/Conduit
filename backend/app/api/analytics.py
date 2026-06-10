from fastapi import APIRouter
from app.services.analytics_tracker import analytics_tracker

router = APIRouter()

@router.get("/analytics")
async def get_analytics():
    return analytics_tracker.get_session_summary()
