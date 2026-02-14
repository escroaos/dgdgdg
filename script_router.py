# app/api/script_router.py
from fastapi import APIRouter, Depends, HTTPException
from app.services.script_service import ScriptService
from app.models.script import ScriptCreate, ScriptUpdate, ScriptInDB
from app.core.container import container
from pydantic import BaseModel

class ExecuteScriptRequest(BaseModel):
    device_id: str

router = APIRouter(prefix="/scripts", tags=["Scripts"])

def get_script_service() -> ScriptService:
    return container.get("script_service")

@router.get("/", response_model=list[ScriptInDB])
async def list_scripts(service: ScriptService = Depends(get_script_service)):
    return await service.list_scripts()

@router.post("/", response_model=str)
async def create_script(data: ScriptCreate, service: ScriptService = Depends(get_script_service)):
    return await service.create_script(data)

@router.get("/{script_id}", response_model=ScriptInDB)
async def get_script(script_id: str, service: ScriptService = Depends(get_script_service)):
    script = await service.get_script(script_id)
    if not script:
        raise HTTPException(404, "Script not found")
    return script

@router.put("/{script_id}")
async def update_script(script_id: str, data: ScriptUpdate, service: ScriptService = Depends(get_script_service)):
    updated = await service.update_script(script_id, data)
    if not updated:
        raise HTTPException(404, "Script not found")
    return {"success": True}

@router.delete("/{script_id}")
async def delete_script(script_id: str, service: ScriptService = Depends(get_script_service)):
    deleted = await service.delete_script(script_id)
    if not deleted:
        raise HTTPException(404, "Script not found")
    return {"success": True}

@router.post("/{script_id}/execute")
async def execute_script(script_id: str, req: ExecuteScriptRequest, service: ScriptService = Depends(get_script_service)):
    try:
        result = await service.execute_script(script_id, req.device_id)
        return result
    except ValueError as e:
        raise HTTPException(404, str(e))