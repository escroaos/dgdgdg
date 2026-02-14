# app/api/stream_router.py
from fastapi import APIRouter, Depends, HTTPException, Request
from app.services.stream_service import StreamService
from app.services.device_service import DeviceService
from app.core.container import container
from app.models.stream import SDPRequest, ICERequest
from app.api.dependencies import get_current_user
import uuid
from pydantic import BaseModel
from typing import Dict

router = APIRouter(prefix="/stream", tags=["Stream"])

class SDPRequest(BaseModel):
    client_id: str
    sdp: str
    type: str  # "offer"

class ICERequest(BaseModel):
    client_id: str
    candidate: Dict  # RTCIceCandidateInit

def get_stream_manager() -> StreamManager:
    # StreamManager is registered in container at startup
    return container.get("stream_manager")

@router.post("/{device_id}/start")
async def start_stream(
    device_id: str,
    manager: StreamManager = Depends(get_stream_manager)
):
    """Initiate a streaming session and return a client_id."""
    try:
        client_id = await manager.start_stream(device_id)
        return {"client_id": client_id}
    except ValueError as e:
        raise HTTPException(400, str(e))

@router.post("/{device_id}/offer")
async def offer(
    device_id: str,
    req: SDPRequest,
    manager: StreamManager = Depends(get_stream_manager)
):
    """Handle SDP offer from client and return answer."""
    try:
        answer = await manager.handle_offer(device_id, req.client_id, req.sdp, req.type)
        return answer
    except ValueError as e:
        raise HTTPException(400, str(e))

@router.post("/{device_id}/ice")
async def ice_candidate(
    device_id: str,
    req: ICERequest,
    manager: StreamManager = Depends(get_stream_manager)
):
    """Handle ICE candidate from client."""
    try:
        await manager.handle_ice_candidate(device_id, req.client_id, req.candidate)
        return {"success": True}
    except ValueError as e:
        raise HTTPException(400, str(e))

@router.post("/{device_id}/stop")
async def stop_stream(
    device_id: str,
    client_id: str,
    manager: StreamManager = Depends(get_stream_manager)
):
    """Terminate a streaming session."""
    try:
        await manager.stop_stream(device_id, client_id)
        return {"success": True}
    except ValueError as e:
        raise HTTPException(400, str(e))

def get_stream_service() -> StreamService:
    return container.get("stream_service")

def get_device_service() -> DeviceService:
    return container.get("device_service")

# We'll generate a client ID per connection; could be tied to user session.
def get_client_id(request: Request) -> str:
    # Use a query param or generate new
    client_id = request.query_params.get("client_id")
    if not client_id:
        client_id = str(uuid.uuid4())
    return client_id

@router.post("/{device_id}/start")
async def start_stream(
    device_id: str,
    request: Request,
    stream_service: StreamService = Depends(get_stream_service),
    device_service: DeviceService = Depends(get_device_service),
    current_user = Depends(get_current_user)
):
    client_id = get_client_id(request)
    try:
        pc = await stream_service.start_stream(device_id, client_id)
        # Return the client_id so the client can reuse it in subsequent calls
        return {"client_id": client_id, "message": "Stream started"}
    except ValueError as e:
        raise HTTPException(400, str(e))

@router.post("/{device_id}/stop")
async def stop_stream(
    device_id: str,
    request: Request,
    stream_service: StreamService = Depends(get_stream_service),
    current_user = Depends(get_current_user)
):
    client_id = get_client_id(request)
    await stream_service.stop_stream(client_id)
    return {"success": True}

@router.post("/{device_id}/offer")
async def offer(
    device_id: str,
    req: SDPRequest,
    request: Request,
    stream_service: StreamService = Depends(get_stream_service),
    current_user = Depends(get_current_user)
):
    client_id = get_client_id(request)
    try:
        answer = await stream_service.handle_offer(client_id, req.dict())
        return answer
    except ValueError as e:
        raise HTTPException(400, str(e))

@router.post("/{device_id}/answer")
async def answer(
    device_id: str,
    req: SDPRequest,
    request: Request,
    stream_service: StreamService = Depends(get_stream_service),
    current_user = Depends(get_current_user)
):
    # Typically we only send answer from server, client doesn't send answer.
    # But we'll keep it for symmetry (maybe client needs to send answer if using different role)
    return {"message": "Not implemented"}, 501

@router.post("/{device_id}/ice")
async def ice_candidate(
    device_id: str,
    req: ICERequest,
    request: Request,
    stream_service: StreamService = Depends(get_stream_service),
    current_user = Depends(get_current_user)
):
    client_id = get_client_id(request)
    try:
        await stream_service.add_ice_candidate(client_id, req.candidate)
        return {"success": True}
    except ValueError as e:
        raise HTTPException(400, str(e))