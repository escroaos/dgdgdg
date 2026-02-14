# app/api/touch_router.py
from fastapi import APIRouter, Depends, HTTPException
from app.services.touch_service import TouchService
from app.models.touch import TapRequest, SwipeRequest
from app.core.container import container

router = APIRouter(prefix="/touch", tags=["Touch"])

def get_touch_service() -> TouchService:
    return container.get("touch_service")

@router.post("/tap")
async def tap(req: TapRequest, service: TouchService = Depends(get_touch_service)):
    try:
        await service.tap(req)
        return {"success": True}
    except ValueError as e:
        raise HTTPException(400, str(e))

@router.post("/swipe")
async def swipe(req: SwipeRequest, service: TouchService = Depends(get_touch_service)):
    await service.swipe(req)
    return {"success": True}

@router.post("/pinch")
async def pinch(req: dict):
    # Not implemented
    return {"success": True}

@router.post("/shake/{device_id}")
async def shake(device_id: str):
    # Simulate shake (maybe using adb)
    return {"success": True}