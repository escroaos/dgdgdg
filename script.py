# app/models/script.py
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class ScriptBase(BaseModel):
    name: str
    content: str  # Python code
    description: Optional[str] = None

class ScriptCreate(ScriptBase):
    pass

class ScriptUpdate(BaseModel):
    name: Optional[str] = None
    content: Optional[str] = None
    description: Optional[str] = None

class ScriptInDB(ScriptBase):
    id: str = Field(..., alias="_id")
    created_at: datetime
    updated_at: datetime