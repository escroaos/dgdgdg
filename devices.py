"""Devices endpoints – /api/v1/devices/*"""

from __future__ import annotations
from typing import Any
from ldplayer_sdk.modules import BaseModule


class DevicesModule(BaseModule):
    """Maps to ApiService.Devices.*"""

    async def list(self) -> list[dict[str, Any]]:
        """GET /devices – List all emulator instances."""
        return await self._http.get("/devices")

    async def get(self, device_id: int | str) -> dict[str, Any]:
        """GET /devices/:id – Get single device details."""
        return await self._http.get(f"/devices/{device_id}")

    async def start(self, device_id: int | str) -> dict[str, Any]:
        """POST /devices/:id/start – Boot an emulator instance."""
        return await self._http.post(f"/devices/{device_id}/start")

    async def stop(self, device_id: int | str) -> dict[str, Any]:
        """POST /devices/:id/stop – Shut down an emulator instance."""
        return await self._http.post(f"/devices/{device_id}/stop")

    async def restart(self, device_id: int | str) -> dict[str, Any]:
        """POST /devices/:id/restart – Restart an emulator instance."""
        return await self._http.post(f"/devices/{device_id}/restart")

    async def start_all(self) -> dict[str, Any]:
        """POST /devices/start-all – Boot every configured instance."""
        return await self._http.post("/devices/start-all")

    async def stop_all(self) -> dict[str, Any]:
        """POST /devices/stop-all – Shut down every running instance."""
        return await self._http.post("/devices/stop-all")

    async def screenshot(self, device_id: int | str) -> dict[str, Any]:
        """GET /devices/:id/screenshot – Capture current screen."""
        return await self._http.get(f"/devices/{device_id}/screenshot")

    async def shell(self, device_id: int | str, command: str) -> dict[str, Any]:
        """POST /devices/:id/shell – Execute an ADB shell command."""
        return await self._http.post(f"/devices/{device_id}/shell", body={"command": command})

    async def install(self, device_id: int | str, apk_path: str) -> dict[str, Any]:
        """POST /devices/:id/install – Install an APK on the device."""
        return await self._http.post(f"/devices/{device_id}/install", body={"apk_path": apk_path})
