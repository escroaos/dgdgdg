"""Logs endpoints – /api/v1/logs/*"""

from __future__ import annotations
from typing import Any, Optional
from ldplayer_sdk.modules import BaseModule


class LogsModule(BaseModule):
    """Maps to ApiService.Logs.*"""

    async def list(self, filters: Optional[dict[str, str]] = None) -> list[dict[str, Any]]:
        """GET /logs – List log entries with optional filters.

        Args:
            filters: Query params like ``{"level": "error", "device_id": "1"}``.
        """
        return await self._http.get("/logs", params=filters)

    async def clear(self) -> dict[str, Any]:
        """DELETE /logs – Clear all log entries."""
        return await self._http.delete("/logs")

    async def export(self) -> dict[str, Any]:
        """GET /logs/export – Export logs as downloadable data."""
        return await self._http.get("/logs/export")
