"""Auth endpoints – /api/v1/auth/*"""

from __future__ import annotations
from typing import Any
from ldplayer_sdk.modules import BaseModule


class AuthModule(BaseModule):
    """Authentication helpers.

    After a successful ``login()`` or ``register()``, store the returned
    token via ``client.set_token(token)`` to authenticate future requests.
    """

    async def login(self, username: str, password: str) -> dict[str, Any]:
        """POST /auth/login – Authenticate and receive a JWT."""
        return await self._http.post("/auth/login", body={"username": username, "password": password})

    async def register(self, username: str, password: str, **extra) -> dict[str, Any]:
        """POST /auth/register – Create a new user account."""
        return await self._http.post("/auth/register", body={"username": username, "password": password, **extra})

    async def me(self) -> dict[str, Any]:
        """GET /auth/me – Get current authenticated user info."""
        return await self._http.get("/auth/me")
