"""Macros endpoints – /api/v1/macros/*"""

from __future__ import annotations
from typing import Any
from ldplayer_sdk.modules import BaseModule


class MacrosModule(BaseModule):
    """Maps to ApiService.Macros.*"""

    async def list(self) -> list[dict[str, Any]]:
        """GET /macros – List all macros."""
        return await self._http.get("/macros")

    async def get(self, macro_id: str) -> dict[str, Any]:
        """GET /macros/:id – Get single macro."""
        return await self._http.get(f"/macros/{macro_id}")

    async def create(self, data: dict[str, Any]) -> dict[str, Any]:
        """POST /macros – Create a new macro."""
        return await self._http.post("/macros", body=data)

    async def update(self, macro_id: str, data: dict[str, Any]) -> dict[str, Any]:
        """PUT /macros/:id – Update a macro."""
        return await self._http.put(f"/macros/{macro_id}", body=data)

    async def delete(self, macro_id: str) -> dict[str, Any]:
        """DELETE /macros/:id – Delete a macro."""
        return await self._http.delete(f"/macros/{macro_id}")

    async def run(self, macro_id: str, device_ids: list[int | str]) -> dict[str, Any]:
        """POST /macros/:id/run – Execute macro on specified devices."""
        return await self._http.post(f"/macros/{macro_id}/run", body={"device_ids": device_ids})

    async def stop(self, macro_id: str) -> dict[str, Any]:
        """POST /macros/:id/stop – Stop a running macro."""
        return await self._http.post(f"/macros/{macro_id}/stop")

    async def record(self, device_id: int | str) -> dict[str, Any]:
        """POST /macros/record – Start recording actions on a device."""
        return await self._http.post("/macros/record", body={"device_id": device_id})

    async def stop_record(self) -> dict[str, Any]:
        """POST /macros/record/stop – Stop recording."""
        return await self._http.post("/macros/record/stop")
