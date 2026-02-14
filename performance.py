"""Performance metrics endpoints – /api/v1/performance/*"""

from __future__ import annotations
from typing import Any
from ldplayer_sdk.modules import BaseModule


class PerformanceModule(BaseModule):
    """Maps to ApiService.Performance.*"""

    async def metrics(self) -> dict[str, Any]:
        """GET /performance/metrics – Current performance snapshot."""
        return await self._http.get("/performance/metrics")

    async def history(self, range: str = "1h") -> dict[str, Any]:
        """GET /performance/history?range= – Historical metrics.

        Args:
            range: Time window, e.g. '1h', '6h', '24h', '7d'.
        """
        return await self._http.get("/performance/history", params={"range": range})

    async def instances(self) -> list[dict[str, Any]]:
        """GET /performance/instances – Per-instance performance data."""
        return await self._http.get("/performance/instances")
