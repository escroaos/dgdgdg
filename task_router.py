# app/api/task_router.py
from fastapi import APIRouter, Depends, HTTPException, Query
from app.services.task_service import TaskService
from app.models.task import TaskInDB, TaskStatus
from app.core.container import container
from typing import Optional, List

router = APIRouter(prefix="/tasks", tags=["Tasks"])

def get_task_service() -> TaskService:
    return container.get("task_service")

@router.get("/", response_model=List[TaskInDB])
async def list_tasks(
    status: Optional[TaskStatus] = Query(None),
    service: TaskService = Depends(get_task_service)
):
    return await service.list_tasks(status)

@router.get("/queue", response_model=List[TaskInDB])
async def get_queue(service: TaskService = Depends(get_task_service)):
    # Return pending and running tasks
    pending = await service.list_tasks(TaskStatus.PENDING)
    running = await service.list_tasks(TaskStatus.RUNNING)
    return pending + running

@router.get("/{task_id}", response_model=TaskInDB)
async def get_task(task_id: str, service: TaskService = Depends(get_task_service)):
    task = await service.get_task(task_id)
    if not task:
        raise HTTPException(404, "Task not found")
    return task

@router.post("/{task_id}/cancel")
async def cancel_task(task_id: str, service: TaskService = Depends(get_task_service)):
    cancelled = await service.cancel_task(task_id)
    if not cancelled:
        raise HTTPException(404, "Task not found")
    return {"success": True}

@router.post("/{task_id}/retry")
async def retry_task(task_id: str, service: TaskService = Depends(get_task_service)):
    # Placeholder – you would re‑queue the original job
    raise HTTPException(501, "Not implemented")