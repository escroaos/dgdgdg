"""Socket.IO real-time client – mirrors ApiService's event bus."""

from __future__ import annotations

import asyncio
import logging
from typing import Any, Callable, Literal

try:
    import socketio
except ImportError:
    socketio = None  # type: ignore[assignment]

logger = logging.getLogger("ldplayer_sdk.realtime")

# Every event the JS dashboard subscribes to
KNOWN_EVENTS = (
    "device:update",
    "device:status",
    "task:progress",
    "task:complete",
    "log:entry",
    "stealth:alert",
    "detection:result",
    "performance:metrics",
    "macro:status",
    "stream:frame",
)

EventName = Literal[
    "device:update",
    "device:status",
    "task:progress",
    "task:complete",
    "log:entry",
    "stealth:alert",
    "detection:result",
    "performance:metrics",
    "macro:status",
    "stream:frame",
    "connected",
    "disconnected",
]


class RealtimeClient:
    """Async Socket.IO wrapper with an internal event bus.

    Usage::

        rt = RealtimeClient("http://localhost:8000", token="jwt-here")

        @rt.on("device:update")
        async def on_device(data):
            print("device changed:", data)

        await rt.connect()
        # ...
        await rt.disconnect()
    """

    def __init__(self, ws_url: str, token: str = "", reconnect_delay: float = 5.0):
        if socketio is None:
            raise ImportError(
                "python-socketio[asyncio_client] is required for realtime features. "
                "Install with: pip install 'python-socketio[asyncio_client]' aiohttp"
            )
        self._ws_url = ws_url
        self._token = token
        self._reconnect_delay = reconnect_delay
        self._handlers: dict[str, list[Callable]] = {}
        self._sio: socketio.AsyncClient = socketio.AsyncClient(
            reconnection=True,
            reconnection_delay=reconnect_delay,
        )
        self._register_core_events()

    # ── Event registration ────────────────────────────────────────────────

    def on(self, event: str, handler: Callable | None = None):
        """Register an event handler. Usable as decorator or direct call.

        ::

            # decorator style
            @client.realtime.on("device:update")
            async def handler(data): ...

            # direct style
            client.realtime.on("device:update", my_handler)
        """
        def decorator(fn: Callable) -> Callable:
            self._handlers.setdefault(event, []).append(fn)
            return fn

        if handler is not None:
            self._handlers.setdefault(event, []).append(handler)
            return handler
        return decorator

    def off(self, event: str, handler: Callable):
        """Remove a specific handler for an event."""
        if event in self._handlers:
            self._handlers[event] = [h for h in self._handlers[event] if h is not handler]

    async def _emit_internal(self, event: str, data: Any):
        """Fire all registered handlers for an event."""
        for fn in self._handlers.get(event, []):
            try:
                result = fn(data)
                if asyncio.iscoroutine(result):
                    await result
            except Exception:
                logger.exception("Handler error for %s", event)

    # ── Socket.IO core wiring ─────────────────────────────────────────────

    def _register_core_events(self):
        @self._sio.event
        async def connect():
            logger.info("Socket.IO connected: sid=%s", self._sio.sid)
            await self._emit_internal("connected", {"socket_id": self._sio.sid})

        @self._sio.event
        async def disconnect():
            logger.warning("Socket.IO disconnected")
            await self._emit_internal("disconnected", {})

        @self._sio.event
        async def connect_error(data):
            logger.warning("Socket.IO connection error: %s", data)

        # Wire every known server event to the internal bus
        for evt in KNOWN_EVENTS:
            self._sio.on(evt, self._make_relay(evt))

    def _make_relay(self, event_name: str):
        async def relay(data):
            await self._emit_internal(event_name, data)
        return relay

    # ── Lifecycle ─────────────────────────────────────────────────────────

    async def connect(self):
        """Connect to the Socket.IO server."""
        auth = {"token": self._token} if self._token else {}
        await self._sio.connect(
            self._ws_url,
            transports=["websocket", "polling"],
            auth=auth,
        )

    async def disconnect(self):
        """Disconnect from the Socket.IO server."""
        await self._sio.disconnect()

    async def emit(self, event: str, data: Any = None):
        """Emit an event to the server (e.g. ``touch:broadcast``)."""
        if not self._sio.connected:
            logger.warning("Socket not connected, cannot emit: %s", event)
            return
        await self._sio.emit(event, data)

    @property
    def connected(self) -> bool:
        return self._sio.connected

    @property
    def sid(self) -> str | None:
        return self._sio.sid
