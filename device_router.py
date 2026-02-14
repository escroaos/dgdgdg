# app/api/device_router.py
from fastapi import APIRouter, HTTPException, Depends
from app.services.device_service import DeviceService
from app.models.device import DeviceCreate, DeviceUpdate, DeviceInDB
from typing import List, Optional
from app.core.container import container

router = APIRouter(prefix="/devices", tags=["Devices"])

def get_device_service() -> DeviceService:
    return container.get("device_service")

@router.get("/", response_model=List[DeviceInDB])
async def list_devices(
    status: Optional[str] = None,
    service: DeviceService = Depends(get_device_service)
):
    return await service.list_devices(status)

@router.post("/", response_model=str)
async def create_device(
    data: DeviceCreate,
    service: DeviceService = Depends(get_device_service)
):
    try:
        return await service.create_device(data)
    except ValueError as e:
        raise HTTPException(400, str(e))

@router.get("/{device_id}", response_model=DeviceInDB)
async def get_device(
    device_id: str,
    service: DeviceService = Depends(get_device_service)
):
    device = await service.get_device(device_id)
    if not device:
        raise HTTPException(404, "Device not found")
    return device

@router.put("/{device_id}")
async def update_device(
    device_id: str,
    data: DeviceUpdate,
    service: DeviceService = Depends(get_device_service)
):
    updated = await service.update_device(device_id, data)
    if not updated:
        raise HTTPException(404, "Device not found")
    return {"success": True}

@router.delete("/{device_id}")
async def delete_device(
    device_id: str,
    service: DeviceService = Depends(get_device_service)
):
    deleted = await service.delete_device(device_id)
    if not deleted:
        raise HTTPException(404, "Device not found")
    return {"success": True}

@router.post("/{device_id}/start")
async def start_device(device_id: str):
    # Business logic: communicate with ADB, update status, etc.
    # We'll implement this inside a separate ADB service.
    return {"message": f"Starting device {device_id}"}