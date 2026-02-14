# app/api/detection_router.py
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile
from app.services.detection_service import DetectionService
from app.models.detection import ScanRequest, ScanResponse
from app.core.container import container

router = APIRouter(prefix="/detection", tags=["Detection"])

def get_detection_service() -> DetectionService:
    return container.get("detection_service")

@router.post("/scan", response_model=ScanResponse)
async def scan_device(req: ScanRequest, service: DetectionService = Depends(get_detection_service)):
    try:
        return await service.scan(req.device_id, req.model, req.confidence_threshold)
    except ValueError as e:
        raise HTTPException(400, str(e))

@router.get("/models")
async def list_models(service: DetectionService = Depends(get_detection_service)):
    return await service.list_models()

@router.post("/train")
async def train_model(dataset_path: str, epochs: int = 100):
    # Start training
    return {"task_id": "train_123", "status": "queued"}

@router.get("/train/status")
async def train_status(task_id: str):
    # Query task status
    return {"status": "running"}

@router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    # Handle file upload for training images
    contents = await file.read()
    # Save to disk or cloud storage
    return {"filename": file.filename, "size": len(contents)}

@router.post("/export")
async def export_dataset():
    # Export labeled dataset
    return {"download_url": "/datasets/export.zip"}