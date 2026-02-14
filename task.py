# app/models/task.py
from pydantic import BaseModel, Field
from typing import Optional, Any
from datetime import datetime
import enum

class TaskStatus(str, enum.Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"

class TaskInDB(BaseModel):
    id: str = Field(..., alias="_id")
    task_type: str          # e.g., "macro", "detection"
    task_id: str            # Celery task ID
    status: TaskStatus
    progress: float = 0.0
    result: Optional[Any] = None
    error: Optional[str] = None
    device_id: Optional[str] = None
    priority: int = 0       # higher = more important
    scheduled_at: datetime  # when the task was scheduled to run
    created_at: datetime
    updated_at: datetime