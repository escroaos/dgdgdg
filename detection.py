"""Detection / YOLO endpoints – /api/v1/detection/*"""

from __future__ import annotations
from typing import Any
from ldplayer_sdk.modules import BaseModule


class DetectionModule(BaseModule):
    """Maps to ApiService.Detection.*"""

    async def scan(self, device_id: int | str, **opts) -> dict[str, Any]:
        """POST /detection/scan – Run YOLO detection on a device screen."""
        return await self._http.post("/detection/scan", body={"device_id": device_id, **opts})

    async def models(self) -> list[dict[str, Any]]:
        """GET /detection/models – List available YOLO models."""
        return await self._http.get("/detection/models")

    async def train(self, data: dict[str, Any]) -> dict[str, Any]:
        """POST /detection/train – Start model training job."""
        return await self._http.post("/detection/train", body=data)

    async def train_status(self) -> dict[str, Any]:
        """GET /detection/train/status – Current training job status."""
        return await self._http.get("/detection/train/status")

    async def upload(self, file_path: str) -> dict[str, Any]:
        """POST /detection/upload – Upload training image (multipart)."""
        return await self._http.upload("/detection/upload", file_path)

    async def export_dataset(self) -> dict[str, Any]:
        """POST /detection/export – Export the detection dataset."""
        return await self._http.post("/detection/export")
