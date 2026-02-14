"""Tasks endpoints – /api/v1/tasks/*"""

from __future__ import annotations
from typing import Any
from ldplayer_sdk.modules import BaseModule


class TasksModule(BaseModule):
    """Maps to ApiService.Tasks.*"""

    async def list(self) -> list[dict[str, Any]]:
        """GET /tasks – List all tasks."""
        return await self._http.get("/tasks")

    async def get(self, task_id: str) -> dict[str, Any]:
        """GET /tasks/:id – Get single task."""
        return await self._http.get(f"/tasks/{task_id}")

    async def create(self, data: dict[str, Any]) -> dict[str, Any]:
        """POST /tasks – Create/enqueue a new task."""
        return await self._http.post("/tasks", body=data)

    async def cancel(self, task_id: str) -> dict[str, Any]:
        """POST /tasks/:id/cancel – Cancel a running task."""
        return await self._http.post(f"/tasks/{task_id}/cancel")

    async def retry(self, task_id: str) -> dict[str, Any]:
        """POST /tasks/:id/retry – Retry a failed task."""
        return await self._http.post(f"/tasks/{task_id}/retry")

    async def queue(self) -> list[dict[str, Any]]:
        """GET /tasks/queue – Get the current task queue."""
        return await self._http.get("/tasks/queue")
