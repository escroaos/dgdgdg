"""Automation Flow endpoints – /api/v1/flows/*"""

from __future__ import annotations
from typing import Any
from ldplayer_sdk.modules import BaseModule


class FlowModule(BaseModule):
    """Maps to ApiService.Flow.*"""

    async def list(self) -> list[dict[str, Any]]:
        """GET /flows – List all automation flows."""
        return await self._http.get("/flows")

    async def get(self, flow_id: str) -> dict[str, Any]:
        """GET /flows/:id – Get single flow definition."""
        return await self._http.get(f"/flows/{flow_id}")

    async def create(self, data: dict[str, Any]) -> dict[str, Any]:
        """POST /flows – Create a new flow."""
        return await self._http.post("/flows", body=data)

    async def update(self, flow_id: str, data: dict[str, Any]) -> dict[str, Any]:
        """PUT /flows/:id – Update flow definition."""
        return await self._http.put(f"/flows/{flow_id}", body=data)

    async def delete(self, flow_id: str) -> dict[str, Any]:
        """DELETE /flows/:id – Delete a flow."""
        return await self._http.delete(f"/flows/{flow_id}")

    async def run(self, flow_id: str) -> dict[str, Any]:
        """POST /flows/:id/run – Execute an automation flow."""
        return await self._http.post(f"/flows/{flow_id}/run")

    async def stop(self, flow_id: str) -> dict[str, Any]:
        """POST /flows/:id/stop – Stop a running flow."""
        return await self._http.post(f"/flows/{flow_id}/stop")
