"""Stealth endpoints – /api/v1/stealth/*"""

from __future__ import annotations
from typing import Any
from ldplayer_sdk.modules import BaseModule


class StealthModule(BaseModule):
    """Maps to ApiService.Stealth.*"""

    async def status(self) -> dict[str, Any]:
        """GET /stealth/status – Current stealth engine status."""
        return await self._http.get("/stealth/status")

    async def risk_score(self) -> dict[str, Any]:
        """GET /stealth/risk-score – Overall detection risk assessment."""
        return await self._http.get("/stealth/risk-score")

    async def fingerprint(self, device_id: int | str) -> dict[str, Any]:
        """GET /stealth/fingerprint/:id – Device fingerprint details."""
        return await self._http.get(f"/stealth/fingerprint/{device_id}")

    async def spoof_all(self) -> dict[str, Any]:
        """POST /stealth/spoof-all – Spoof all device fingerprints."""
        return await self._http.post("/stealth/spoof-all")

    async def rotate_proxy(self) -> dict[str, Any]:
        """POST /stealth/rotate-proxy – Rotate proxy configuration."""
        return await self._http.post("/stealth/rotate-proxy")

    async def config(self) -> dict[str, Any]:
        """GET /stealth/config – Get stealth engine config."""
        return await self._http.get("/stealth/config")

    async def update_config(self, data: dict[str, Any]) -> dict[str, Any]:
        """PUT /stealth/config – Update stealth engine config."""
        return await self._http.put("/stealth/config", body=data)
