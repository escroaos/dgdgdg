"""Quickstart examples for the LDPlayer Python SDK."""

import asyncio
from ldplayer_sdk import LDPlayerClient


async def rest_example():
    """Basic REST API usage."""

    async with LDPlayerClient(
        base_url="http://localhost:8000",
        token="your-jwt-token",
    ) as client:

        # ── System ────────────────────────────────────────────────
        health = await client.system.health()
        print("Backend healthy:", health)

        # ── Auth ──────────────────────────────────────────────────
        result = await client.auth.login("admin", "password")
        client.set_token(result["access_token"])

        # ── Devices ───────────────────────────────────────────────
        devices = await client.devices.list()
        print(f"Found {len(devices)} devices")

        if devices:
            dev = devices[0]
            await client.devices.start(dev["id"])
            await client.devices.shell(dev["id"], "getprop ro.product.model")
            screenshot = await client.devices.screenshot(dev["id"])

        # ── Profiles ──────────────────────────────────────────────
        profiles = await client.profiles.list()
        await client.profiles.randomize_all()

        # ── Stealth ───────────────────────────────────────────────
        risk = await client.stealth.risk_score()
        print("Risk score:", risk)
        await client.stealth.spoof_all()
        await client.stealth.rotate_proxy()

        # ── Touch Control ─────────────────────────────────────────
        await client.touch.tap(device_id=0, x=500, y=300)
        await client.touch.swipe(device_id=0, x1=100, y1=500, x2=100, y2=200)

        # ── Detection (YOLO) ──────────────────────────────────────
        models = await client.detection.models()
        result = await client.detection.scan(device_id=0, model="yolov8n")

        # ── WebRTC Streaming ──────────────────────────────────────
        await client.stream.start(device_id=0)

        # ── Macros ────────────────────────────────────────────────
        macros = await client.macros.list()
        if macros:
            await client.macros.run(macros[0]["id"], device_ids=[0, 1])

        # ── Flows ─────────────────────────────────────────────────
        flows = await client.flow.list()
        if flows:
            await client.flow.run(flows[0]["id"])

        # ── Scripts ───────────────────────────────────────────────
        scripts = await client.scripts.list()
        if scripts:
            await client.scripts.run(scripts[0]["id"], device_id=0)

        # ── Tasks ─────────────────────────────────────────────────
        queue = await client.tasks.queue()
        print("Queued tasks:", len(queue))

        # ── Performance ───────────────────────────────────────────
        metrics = await client.performance.metrics()
        history = await client.performance.history(range="6h")

        # ── Logs ──────────────────────────────────────────────────
        logs = await client.logs.list({"level": "error"})
        await client.logs.clear()


async def realtime_example():
    """Socket.IO real-time event subscription."""

    client = LDPlayerClient(
        base_url="http://localhost:8000",
        token="your-jwt-token",
    )

    # Register handlers before connecting
    @client.realtime.on("device:update")
    async def on_device_update(data):
        print(f"[RT] Device {data['device_id']} → {data['status']}")

    @client.realtime.on("task:progress")
    async def on_task_progress(data):
        print(f"[RT] Task {data['task_id']}: {data['progress']}%")

    @client.realtime.on("stealth:alert")
    async def on_stealth_alert(data):
        print(f"[RT] ⚠️ Stealth alert: {data['message']}")

    @client.realtime.on("performance:metrics")
    async def on_perf(data):
        print(f"[RT] CPU: {data.get('cpu')}%  MEM: {data.get('memory')}%")

    @client.realtime.on("log:entry")
    async def on_log(data):
        print(f"[RT] [{data.get('level')}] {data.get('message')}")

    @client.realtime.on("detection:result")
    async def on_detection(data):
        print(f"[RT] Detections on device {data['device_id']}:", data["detections"])

    @client.realtime.on("stream:frame")
    async def on_frame(data):
        print(f"[RT] Frame from device {data['device_id']} ({len(data.get('frame',''))} bytes)")

    # Connect and keep alive
    await client.connect_realtime()
    print("Connected! Listening for events... (Ctrl+C to stop)")

    try:
        while True:
            await asyncio.sleep(1)
    except KeyboardInterrupt:
        pass
    finally:
        await client.close()


if __name__ == "__main__":
    # asyncio.run(rest_example())
    asyncio.run(realtime_example())
