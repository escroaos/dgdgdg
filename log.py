# app/models/log.py
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class LogLevel(str, enum.Enum):
    DEBUG = "DBUG"
    INFO = "INFO"
    WARNING = "WARN"
    ERROR = "ERR"
    CRITICAL = "CRIT"

class LogEntry(BaseModel):
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    level: LogLevel
    message: str
    device_id: Optional[str] = None
    source: Optional[str] = None  # e.g., "system", "adb"