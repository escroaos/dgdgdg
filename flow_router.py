# app/api/flow_router.py
from fastapi import APIRouter, Depends, HTTPException
from app.services.flow_service import FlowService
from app.models.flow import FlowCreate, FlowUpdate, FlowInDB
from app.core.container import container
from pydantic import BaseModel

class RunFlowRequest(BaseModel):
    device_id: str

router = APIRouter(prefix="/flows", tags=["Flows"])

def get_flow_service() -> FlowService:
    return container.get("flow_service")

@router.get("/", response_model=list[FlowInDB])
async def list_flows(service: FlowService = Depends(get_flow_service)):
    return await service.list_flows()

@router.post("/", response_model=str)
async def create_flow(data: FlowCreate, service: FlowService = Depends(get_flow_service)):
    return await service.create_flow(data)

@router.get("/{flow_id}", response_model=FlowInDB)
async def get_flow(flow_id: str, service: FlowService = Depends(get_flow_service)):
    flow = await service.get_flow(flow_id)
    if not flow:
        raise HTTPException(404, "Flow not found")
    return flow

@router.put("/{flow_id}")
async def update_flow(flow_id: str, data: FlowUpdate, service: FlowService = Depends(get_flow_service)):
    updated = await service.update_flow(flow_id, data)
    if not updated:
        raise HTTPException(404, "Flow not found")
    return {"success": True}

@router.delete("/{flow_id}")
async def delete_flow(flow_id: str, service: FlowService = Depends(get_flow_service)):
    deleted = await service.delete_flow(flow_id)
    if not deleted:
        raise HTTPException(404, "Flow not found")
    return {"success": True}

@router.post("/{flow_id}/run")
async def run_flow(flow_id: str, req: RunFlowRequest, service: FlowService = Depends(get_flow_service)):
    task_id = await service.run_flow(flow_id, req.device_id)
    return {"task_id": task_id, "status": "queued"}

@router.post("/{flow_id}/stop")
async def stop_flow(flow_id: str, service: FlowService = Depends(get_flow_service)):
    await service.stop_flow(flow_id)
    return {"success": True}