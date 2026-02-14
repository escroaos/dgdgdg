"""High-level client – the single entry point for the SDK.

Usage::

    from ldplayer_sdk import LDPlayerClient

    async def main():
        client = LDPlayerClient(base_url="http://localhost:8000", token="my-jwt")

        # REST
        devices = await client.devices.list()
        await client.touch.tap(device_id=0, x=500, y=300)
        await client.stealth.risk_score()

        # Real-time
        @client.realtime.on("device:update")
        async def on_device(data):
            print(data)

        await client.connect_realtime()

        # Cleanup
        await client.close()
"""

from __future__ import annotations

from ldplayer_sdk.http_client import ClientConfig, HttpClient
from ldplayer_sdk.modules.system import SystemModule
from ldplayer_sdk.modules.devices import DevicesModule
from ldplayer_sdk.modules.profiles import ProfilesModule
from ldplayer_sdk.modules.macros import MacrosModule
from ldplayer_sdk.modules.tasks import TasksModule
from ldplayer_sdk.modules.stealth import StealthModule
from ldplayer_sdk.modules.detection import DetectionModule
from ldplayer_sdk.modules.touch import TouchModule
from ldplayer_sdk.modules.stream import StreamModule
from ldplayer_sdk.modules.flow import FlowModule
from ldplayer_sdk.modules.performance import PerformanceModule
from ldplayer_sdk.modules.logs import LogsModule
from ldplayer_sdk.modules.scripts import ScriptsModule
from ldplayer_sdk.modules.auth import AuthModule
from ldplayer_sdk.realtime import RealtimeClient


class LDPlayerClient:
    """Unified client for the LDPlayer Automation Framework backend.

    Args:
        base_url: Backend HTTP base URL (default ``http://localhost:8000``).
        ws_url:   WebSocket URL. Defaults to ``base_url`` if not set.
        token:    JWT auth token.
        timeout:  Request timeout in seconds (default 10).
    """

    def __init__(
        self,
        base_url: str = "http://localhost:8000",
        ws_url: str | None = None,
        token: str = "",
        timeout: float = 10.0,
    ):
        # HTTP layer
        self._config = ClientConfig(
            base_url=base_url,
            auth_token=token,
            timeout=timeout,
        )
        self._http = HttpClient(self._config)

        # REST modules (lazy-ish but instantiated once)
        self.system = SystemModule(self._http)
        self.devices = DevicesModule(self._http)
        self.profiles = ProfilesModule(self._http)
        self.macros = MacrosModule(self._http)
        self.tasks = TasksModule(self._http)
        self.stealth = StealthModule(self._http)
        self.detection = DetectionModule(self._http)
        self.touch = TouchModule(self._http)
        self.stream = StreamModule(self._http)
        self.flow = FlowModule(self._http)
        self.performance = PerformanceModule(self._http)
        self.logs = LogsModule(self._http)
        self.scripts = ScriptsModule(self._http)
        self.auth = AuthModule(self._http)

        # Real-time layer
        self.realtime = RealtimeClient(
            ws_url=ws_url or base_url,
            token=token,
        )

    # ── Token management ──────────────────────────────────────────────────

    def set_token(self, token: str):
        """Update the auth token for both HTTP and WebSocket layers."""
        self._config.auth_token = token
        # Force httpx client to rebuild on next request
        self._http._client = None  # noqa: SLF001
        self.realtime._token = token  # noqa: SLF001

    # ── Real-time convenience ─────────────────────────────────────────────

    async def connect_realtime(self):
        """Connect the Socket.IO client."""
        await self.realtime.connect()

    async def disconnect_realtime(self):
        """Disconnect the Socket.IO client."""
        await self.realtime.disconnect()

    # ── Lifecycle ─────────────────────────────────────────────────────────

    async def close(self):
        """Close HTTP and WebSocket connections."""
        await self._http.close()
        if self.realtime.connected:
            await self.realtime.disconnect()

    async def __aenter__(self):
        return self

    async def __aexit__(self, *exc):
        await self.close()
