# app/api/log_router.py
from fastapi import APIRouter, Depends, Query, HTTPException
from app.services.log_service import LogService
from app.models.log import LogEntry, LogLevel
from app.core.container import container
from typing import List, Optional

router = APIRouter(prefix="/logs", tags=["Logs"])

def get_log_service() -> LogService:
    return container.get("log_service")

@router.get("/", response_model=List[LogEntry])
async def list_logs(
    level: Optional[LogLevel] = Query(None),
    device_id: Optional[str] = Query(None),
    limit: int = Query(100, le=500),
    service: LogService = Depends(get_log_service)
):
    return await service.get_logs(level, device_id, limit)

@router.delete("/")
async def clear_logs(service: LogService = Depends(get_log_service)):
    await service.clear_logs()
    return {"success": True}

@router.get("/export")
async def export_logs():
    # Return log file
    return {"message": "Not implemented"}