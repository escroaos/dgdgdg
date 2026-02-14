"""Touch control endpoints – /api/v1/touch/*"""

from __future__ import annotations
from typing import Any
from ldplayer_sdk.modules import BaseModule


class TouchModule(BaseModule):
    """Maps to ApiService.Touch.*

    Note: ``broadcast()`` uses Socket.IO emit, not REST.
    Use ``LDPlayerClient.realtime.emit('touch:broadcast', ...)`` instead.
    """

    async def tap(
        self, device_id: int | str, x: int, y: int, **opts
    ) -> dict[str, Any]:
        """POST /touch/tap – Tap at coordinates."""
        return await self._http.post("/touch/tap", body={"device_id": device_id, "x": x, "y": y, **opts})

    async def swipe(
        self,
        device_id: int | str,
        x1: int, y1: int,
        x2: int, y2: int,
        **opts,
    ) -> dict[str, Any]:
        """POST /touch/swipe – Swipe between two points."""
        return await self._http.post(
            "/touch/swipe",
            body={"device_id": device_id, "x1": x1, "y1": y1, "x2": x2, "y2": y2, **opts},
        )

    async def pinch(self, device_id: int | str, **opts) -> dict[str, Any]:
        """POST /touch/pinch – Pinch gesture."""
        return await self._http.post("/touch/pinch", body={"device_id": device_id, **opts})

    async def shake(self, device_id: int | str) -> dict[str, Any]:
        """POST /touch/shake/:id – Shake the device."""
        return await self._http.post(f"/touch/shake/{device_id}")
