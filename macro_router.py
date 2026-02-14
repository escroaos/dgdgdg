# app/api/macro_router.py
from fastapi import APIRouter, Depends, HTTPException
from app.services.macro_service import MacroService
from app.models.macro import MacroCreate, MacroUpdate, MacroInDB
from app.core.container import container
from pydantic import BaseModel
from typing import List

class ExecuteMacroRequest(BaseModel):
    device_ids: List[str]

router = APIRouter(prefix="/macros", tags=["Macros"])

def get_macro_service() -> MacroService:
    return container.get("macro_service")

@router.get("/", response_model=list[MacroInDB])
async def list_macros(service: MacroService = Depends(get_macro_service)):
    return await service.list_macros()

@router.post("/", response_model=str)
async def create_macro(data: MacroCreate, service: MacroService = Depends(get_macro_service)):
    return await service.create_macro(data)

@router.get("/{macro_id}", response_model=MacroInDB)
async def get_macro(macro_id: str, service: MacroService = Depends(get_macro_service)):
    macro = await service.get_macro(macro_id)
    if not macro:
        raise HTTPException(404, "Macro not found")
    return macro

@router.put("/{macro_id}")
async def update_macro(macro_id: str, data: MacroUpdate, service: MacroService = Depends(get_macro_service)):
    updated = await service.update_macro(macro_id, data)
    if not updated:
        raise HTTPException(404, "Macro not found")
    return {"success": True}

@router.delete("/{macro_id}")
async def delete_macro(macro_id: str, service: MacroService = Depends(get_macro_service)):
    deleted = await service.delete_macro(macro_id)
    if not deleted:
        raise HTTPException(404, "Macro not found")
    return {"success": True}

@router.post("/{macro_id}/execute")
async def execute_macro(macro_id: str, req: ExecuteMacroRequest, service: MacroService = Depends(get_macro_service)):
    task_id = await service.execute_macro(macro_id, req.device_ids)
    return {"task_id": task_id, "status": "queued"}