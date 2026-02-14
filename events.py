# app/socketio/events.py
import socketio
from app.core.container import container

sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')

@sio.event
async def connect(sid, environ):
    print(f"Client connected: {sid}")

@sio.event
async def disconnect(sid):
    print(f"Client disconnected: {sid}")

# Emit device updates when something changes (call from services)
async def emit_device_update(device_id: str, data: dict):
    await sio.emit('device:update', {'device_id': device_id, **data})

# In device_service methods, after update, call emit_device_update