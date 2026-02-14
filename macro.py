# app/models/macro.py
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import datetime

class MacroStep(BaseModel):
    type: str  # click, swipe, wait, condition, etc.
    params: Dict[str, Any]

class MacroBase(BaseModel):
    name: str
    description: Optional[str] = None
    steps: List[MacroStep]
    tags: List[str] = []

class MacroCreate(MacroBase):
    pass

class MacroUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    steps: Optional[List[MacroStep]] = None
    tags: Optional[List[str]] = None

class MacroInDB(MacroBase):
    id: str = Field(..., alias="_id")
    created_at: datetime
    updated_at: datetime