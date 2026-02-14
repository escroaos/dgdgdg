"""Low-level HTTP client that mirrors the JS _request() helper."""

from __future__ import annotations

import asyncio
from dataclasses import dataclass, field
from typing import Any, Optional
from urllib.parse import urlencode

import httpx


# ── Errors ────────────────────────────────────────────────────────────────────

class ApiError(Exception):
    """Raised when the backend returns a non-2xx response."""

    def __init__(self, status: int, message: str, data: dict | None = None):
        self.status = status
        self.message = message
        self.data = data or {}
        super().__init__(f"[{status}] {message}")


class TimeoutError(ApiError):
    def __init__(self):
        super().__init__(408, "Request timeout")


# ── Config ────────────────────────────────────────────────────────────────────

@dataclass
class ClientConfig:
    base_url: str = "http://localhost:8000"
    api_version: str = "/api/v1"
    auth_token: str = ""
    timeout: float = 10.0
    extra_headers: dict[str, str] = field(default_factory=dict)

    @property
    def api_base(self) -> str:
        return f"{self.base_url.rstrip('/')}{self.api_version}"


# ── HTTP Client ───────────────────────────────────────────────────────────────

class HttpClient:
    """Async HTTP client wrapping httpx with auth + JSON defaults."""

    def __init__(self, config: ClientConfig):
        self.config = config
        self._client: Optional[httpx.AsyncClient] = None

    # -- lifecycle --

    async def _ensure_client(self) -> httpx.AsyncClient:
        if self._client is None or self._client.is_closed:
            headers = {
                "Content-Type": "application/json",
                "Accept": "application/json",
                **self.config.extra_headers,
            }
            if self.config.auth_token:
                headers["Authorization"] = f"Bearer {self.config.auth_token}"

            self._client = httpx.AsyncClient(
                base_url=self.config.api_base,
                headers=headers,
                timeout=httpx.Timeout(self.config.timeout),
            )
        return self._client

    async def close(self):
        if self._client and not self._client.is_closed:
            await self._client.aclose()

    # -- core request --

    async def request(
        self,
        method: str,
        endpoint: str,
        body: dict | None = None,
        params: dict | None = None,
        **kwargs,
    ) -> Any:
        client = await self._ensure_client()
        url = endpoint

        try:
            response = await client.request(
                method=method,
                url=url,
                json=body if method != "GET" else None,
                params=params,
                **kwargs,
            )
        except httpx.TimeoutException:
            raise TimeoutError()

        if response.status_code >= 400:
            try:
                err_data = response.json()
            except Exception:
                err_data = {}
            raise ApiError(
                status=response.status_code,
                message=err_data.get("detail", response.reason_phrase or "Unknown error"),
                data=err_data,
            )

        if response.status_code == 204:
            return None
        return response.json()

    # -- convenience shortcuts --

    async def get(self, endpoint: str, params: dict | None = None, **kw) -> Any:
        return await self.request("GET", endpoint, params=params, **kw)

    async def post(self, endpoint: str, body: dict | None = None, **kw) -> Any:
        return await self.request("POST", endpoint, body=body, **kw)

    async def put(self, endpoint: str, body: dict | None = None, **kw) -> Any:
        return await self.request("PUT", endpoint, body=body, **kw)

    async def delete(self, endpoint: str, **kw) -> Any:
        return await self.request("DELETE", endpoint, **kw)

    async def upload(self, endpoint: str, file_path: str, field_name: str = "file") -> Any:
        """Multipart file upload (used by Detection.upload)."""
        client = await self._ensure_client()
        with open(file_path, "rb") as f:
            files = {field_name: f}
            # Remove Content-Type for multipart
            response = await client.post(
                endpoint,
                files=files,
                headers={"Authorization": f"Bearer {self.config.auth_token}"} if self.config.auth_token else {},
            )
        if response.status_code >= 400:
            raise ApiError(response.status_code, "Upload failed")
        return response.json()
