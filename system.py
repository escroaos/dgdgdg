"""System / Health endpoints – GET /health, /system/status, /system/config."""

from __future__ import annotations
from typing import Any
from ldplayer_sdk.modules import BaseModule


class SystemModule(BaseModule):
    """Maps to ApiService.System.*"""

    async def health(self) -> dict[str, Any]:
        """GET /health – Backend liveness check."""
        return await self._http.get("/health")

    async def status(self) -> dict[str, Any]:
        """GET /system/status – Detailed system state."""
        return await self._http.get("/system/status")

    async def config(self) -> dict[str, Any]:
        """GET /system/config – Current server configuration."""
        return await self._http.get("/system/config")

    async def update_config(self, cfg: dict[str, Any]) -> dict[str, Any]:
        """PUT /system/config – Update server configuration."""
        return await self._http.put("/system/config", body=cfg)
