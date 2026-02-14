# app/models/profile.py
from pydantic import BaseModel, Field
from typing import Dict, Any, Optional
from datetime import datetime

class Fingerprint(BaseModel):
    device_model: str
    manufacturer: str
    android_version: str
    build_number: str
    screen_resolution: str
    dpi: int
    imei: Optional[str] = None
    android_id: Optional[str] = None
    mac_address: Optional[str] = None
    geo_location: Optional[Dict[str, Any]] = None

class ProfileBase(BaseModel):
    name: str
    fingerprint: Fingerprint
    randomization_enabled: bool = True

class ProfileCreate(ProfileBase):
    pass

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    fingerprint: Optional[Fingerprint] = None
    randomization_enabled: Optional[bool] = None

class ProfileInDB(ProfileBase):
    id: str = Field(..., alias="_id")
    created_at: datetime
    updated_at: datetime