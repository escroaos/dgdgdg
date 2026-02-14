"""LDPlayer Automation Framework – Python Client SDK

Usage::

    from ldplayer_sdk import LDPlayerClient

    async with LDPlayerClient(base_url="http://localhost:8000", token="jwt") as client:
        devices = await client.devices.list()
        await client.touch.tap(0, 500, 300)
"""

from ldplayer_sdk.client import LDPlayerClient
from ldplayer_sdk.http_client import ApiError, ClientConfig, TimeoutError
from ldplayer_sdk.realtime import RealtimeClient

__version__ = "0.1.0"
__all__ = [
    "LDPlayerClient",
    "RealtimeClient",
    "ClientConfig",
    "ApiError",
    "TimeoutError",
]
