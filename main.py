# app/main.py
from app.socketio.events import sio
from socketio import ASGIApp
from fastapi import FastAPI
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.container import container
from app.core.middleware import LoggingMiddleware
from app.core.security import SECRET_KEY, ALGORITHM
from app.services.stream_service import StreamService
from app.services.stream_service import StreamManager
from app.api import (
    device_router, profile_router, macro_router, task_router,
    stealth_router, detection_router, touch_router, stream_router,
    flow_router, performance_router, log_router, script_router,
    auth_router
)  
from app.api.dependencies import get_current_user
from app.repositories import (
    DeviceRepository, ProfileRepository, MacroRepository, TaskRepository,
    FlowRepository, PerformanceRepository, LogRepository, ScriptRepository,
    UserRepository
)
from app.services import (
    DeviceService, ProfileService, MacroService, TaskService,
    StealthService, DetectionService, TouchService, FlowService,
    PerformanceService, LogService, ScriptService, UserService
)   
import os
from datetime import datetime

app = FastAPI(title="LDPlayer Pro Suite API")
app.add_middleware(LoggingMiddleware)
    
@app.on_event("startup")
async def startup():
    # Database
    mongo_url = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
    client = AsyncIOMotorClient(mongo_url)
    db = client.ldplayer_pro
async def ensure_indexes():
    # Connect directly to the same database
    client = AsyncIOMotorClient(os.getenv("MONGODB_URL", "mongodb://localhost:27017"))
    db = client.ldplayer_pro
    # ... create indexes as above (with try/except to ignore existing)
    client.close()   
    
    # Inside startup:
    device_service = container.get("device_service")
    stream_manager = StreamManager(device_service)
    container.register("stream_manager", stream_manager)
    
    # Repositories
    container.register("device_repo", DeviceRepository(db.devices))
    container.register("profile_repo", ProfileRepository(db.profiles))
    container.register("macro_repo", MacroRepository(db.macros))
    container.register("task_repo", TaskRepository(db.tasks))
    container.register("flow_repo", FlowRepository(db.flows))
    container.register("performance_repo", PerformanceRepository(db.performance))
    container.register("log_repo", LogRepository(db.logs))
    container.register("script_repo", ScriptRepository(db.scripts))
    container.register("user_repo", UserRepository(db.users))

    # Services (dependencies injected)
    container.register("device_service", DeviceService(container.get("device_repo")))
    container.register("profile_service", ProfileService(container.get("profile_repo")))
    container.register("macro_service", MacroService(container.get("macro_repo")))
    container.register("task_service", TaskService(container.get("task_repo")))
    container.register("flow_service", FlowService(container.get("flow_repo")))
    container.register("performance_service", PerformanceService(container.get("performance_repo")))
    container.register("log_service", LogService(container.get("log_repo")))
    container.register("script_service", ScriptService(container.get("script_repo")))
    container.register("user_service", UserService(container.get("user_repo")))
    container.register("stream_service", StreamService(container.get("device_service")))
    
    # Inside startup event
    container.register("user_repo", UserRepository(db.users))
    container.register("user_service", UserService(container.get("user_repo")))
    
    # Services that depend on other services
    container.register("stealth_service", StealthService(
        container.get("device_service"),
        container.get("profile_service")
    ))
    container.register("detection_service", DetectionService(container.get("device_service")))
    container.register("touch_service", TouchService(
        device_service=container.get("device_service")))  # may need device service
    
    
    # Routers with /api/v1 prefix
    v1 = APIRouter(prefix="/api/v1")
    # Include routers with authentication (except auth)
    v1.include_router(stream_router.router, dependencies=[Depends(get_current_user)])
    v1.include_router(device_router.router, dependencies=[Depends(get_current_user)])
    v1.include_router(profile_router.router, dependencies=[Depends(get_current_user)])
    v1.include_router(macro_router.router, dependencies=[Depends(get_current_user)])
    v1.include_router(task_router.router, dependencies=[Depends(get_current_user)])
    v1.include_router(stealth_router.router, dependencies=[Depends(get_current_user)])
    v1.include_router(detection_router.router, dependencies=[Depends(get_current_user)])
    v1.include_router(touch_router.router, dependencies=[Depends(get_current_user)])
    v1.include_router(stream_router.router, dependencies=[Depends(get_current_user)])
    v1.include_router(flow_router.router, dependencies=[Depends(get_current_user)])
    v1.include_router(performance_router.router, dependencies=[Depends(get_current_user)])
    v1.include_router(log_router.router, dependencies=[Depends(get_current_user)])
    v1.include_router(script_router.router, dependencies=[Depends(get_current_user)])
    # auth router included without dependencies
    v1.include_router(auth_router.router)
    app.include_router(v1)
    
    
    # ... after creating app
    socket_app = ASGIApp(sio, other_asgi_app=app)
#Then mount in an ASGI server (uvicorn) we can run socket_app directly
    
    
    # Health check (no prefix)
    @app.get("/health")
    async def health():
        return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}
    
    @app.on_event("startup")
    async def startup():
    # ... other initializations
    await ensure_indexes()
    # ...
    
    @app.on_event("shutdown")
    async def shutdown():
    stream_manager = container.get("stream_manager")
    await stream_manager.cleanup_all()
    # ... other cleanup
    pass