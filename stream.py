"""WebRTC Stream endpoints – /api/v1/stream/*"""

from __future__ import annotations
from typing import Any
from ldplayer_sdk.modules import BaseModule


class StreamModule(BaseModule):
    """Maps to ApiService.Stream.*"""

    async def start(self, device_id: int | str) -> dict[str, Any]:
        """POST /stream/:id/start – Start WebRTC stream for a device."""
        return await self._http.post(f"/stream/{device_id}/start")

    async def stop(self, device_id: int | str) -> dict[str, Any]:
        """POST /stream/:id/stop – Stop an active stream."""
        return await self._http.post(f"/stream/{device_id}/stop")

    async def offer(self, device_id: int | str, sdp: dict[str, Any]) -> dict[str, Any]:
        """POST /stream/:id/offer – Send WebRTC SDP offer."""
        return await self._http.post(f"/stream/{device_id}/offer", body={"sdp": sdp})

    async def answer(self, device_id: int | str, sdp: dict[str, Any]) -> dict[str, Any]:
        """POST /stream/:id/answer – Send WebRTC SDP answer."""
        return await self._http.post(f"/stream/{device_id}/answer", body={"sdp": sdp})

    async def ice(self, device_id: int | str, candidate: dict[str, Any]) -> dict[str, Any]:
        """POST /stream/:id/ice – Send ICE candidate."""
        return await self._http.post(f"/stream/{device_id}/ice", body={"candidate": candidate})
