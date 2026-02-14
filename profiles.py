"""Profiles endpoints – /api/v1/profiles/*"""

from __future__ import annotations
from typing import Any
from ldplayer_sdk.modules import BaseModule


class ProfilesModule(BaseModule):
    """Maps to ApiService.Profiles.*"""

    async def list(self) -> list[dict[str, Any]]:
        """GET /profiles – List all device profiles."""
        return await self._http.get("/profiles")

    async def get(self, profile_id: str) -> dict[str, Any]:
        """GET /profiles/:id – Get single profile."""
        return await self._http.get(f"/profiles/{profile_id}")

    async def create(self, data: dict[str, Any]) -> dict[str, Any]:
        """POST /profiles – Create a new profile."""
        return await self._http.post("/profiles", body=data)

    async def update(self, profile_id: str, data: dict[str, Any]) -> dict[str, Any]:
        """PUT /profiles/:id – Update an existing profile."""
        return await self._http.put(f"/profiles/{profile_id}", body=data)

    async def delete(self, profile_id: str) -> dict[str, Any]:
        """DELETE /profiles/:id – Delete a profile."""
        return await self._http.delete(f"/profiles/{profile_id}")

    async def apply(self, profile_id: str, device_id: int | str) -> dict[str, Any]:
        """POST /profiles/:id/apply – Apply profile to a device."""
        return await self._http.post(f"/profiles/{profile_id}/apply", body={"device_id": device_id})

    async def spoof(self, profile_id: str) -> dict[str, Any]:
        """POST /profiles/:id/spoof – Spoof/randomize a single profile."""
        return await self._http.post(f"/profiles/{profile_id}/spoof")

    async def randomize_all(self) -> dict[str, Any]:
        """POST /profiles/randomize-all – Randomize all profiles."""
        return await self._http.post("/profiles/randomize-all")
