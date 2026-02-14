# app/api/performance_router.py
from fastapi import APIRouter, Depends, Query
from app.services.performance_service import PerformanceService
from app.core.container import container
from typing import List

router = APIRouter(prefix="/performance", tags=["Performance"])

def get_performance_service() -> PerformanceService:
    return container.get("performance_service")

@router.get("/metrics")
async def get_metrics(service: PerformanceService = Depends(get_performance_service)):
    host = await service.get_host_metrics()
    return host.dict()

@router.get("/history")
async def get_history(range: str = Query("1h"), service: PerformanceService = Depends(get_performance_service)):
    # Parse range
    if range.endswith("h"):
        hours = int(range[:-1])
    else:
        hours = 1
    # Return aggregated metrics
    return {"range": range, "data": []}

@router.get("/instances")
async def get_instances(service: PerformanceService = Depends(get_performance_service)):
    # Return per-instance metrics
    return []