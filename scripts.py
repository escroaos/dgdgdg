"""Scripts endpoints – /api/v1/scripts/*"""

from __future__ import annotations
from typing import Any
from ldplayer_sdk.modules import BaseModule


class ScriptsModule(BaseModule):
    """Maps to ApiService.Scripts.*"""

    async def list(self) -> list[dict[str, Any]]:
        """GET /scripts – List all automation scripts."""
        return await self._http.get("/scripts")

    async def get(self, script_id: str) -> dict[str, Any]:
        """GET /scripts/:id – Get single script."""
        return await self._http.get(f"/scripts/{script_id}")

    async def create(self, data: dict[str, Any]) -> dict[str, Any]:
        """POST /scripts – Create a new script."""
        return await self._http.post("/scripts", body=data)

    async def update(self, script_id: str, data: dict[str, Any]) -> dict[str, Any]:
        """PUT /scripts/:id – Update a script."""
        return await self._http.put(f"/scripts/{script_id}", body=data)

    async def delete(self, script_id: str) -> dict[str, Any]:
        """DELETE /scripts/:id – Delete a script."""
        return await self._http.delete(f"/scripts/{script_id}")

    async def run(self, script_id: str, device_id: int | str) -> dict[str, Any]:
        """POST /scripts/:id/run – Execute script on a device."""
        return await self._http.post(f"/scripts/{script_id}/run", body={"device_id": device_id})
