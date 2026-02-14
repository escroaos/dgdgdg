# app/models/device.py
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
from datetime import datetime
from bson import ObjectId

class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return ObjectId(v)

    @classmethod
    def __modify_schema__(cls, field_schema):
        field_schema.update(type="string")

class DeviceBase(BaseModel):
    device_id: str
    name: Optional[str] = None
    status: str = "offline"  # active|idle|offline
    adb_serial: Optional[str] = None
    profile_id: Optional[str] = None
    current_task: Optional[str] = None
    performance_metrics: Dict[str, Any] = Field(default_factory=dict)
    capabilities: list[str] = Field(default_factory=list)

class DeviceCreate(DeviceBase):
    pass

class DeviceUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[str] = None
    adb_serial: Optional[str] = None
    profile_id: Optional[str] = None
    current_task: Optional[str] = None
    performance_metrics: Optional[Dict[str, Any]] = None
    capabilities: Optional[list[str]] = None

class DeviceInDB(DeviceBase):
    id: str = Field(..., alias="_id")
    created_at: datetime
    updated_at: datetime

    class Config:
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}