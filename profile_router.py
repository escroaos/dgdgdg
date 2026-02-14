# app/api/profile_router.py
from fastapi import APIRouter, Depends, HTTPException
from app.services.profile_service import ProfileService
from app.models.profile import ProfileCreate, ProfileUpdate, ProfileInDB
from app.core.container import container

router = APIRouter(prefix="/profiles", tags=["Profiles"])

def get_profile_service() -> ProfileService:
    return container.get("profile_service")

@router.get("/", response_model=list[ProfileInDB])
async def list_profiles(service: ProfileService = Depends(get_profile_service)):
    return await service.list_profiles()

@router.post("/", response_model=str)
async def create_profile(data: ProfileCreate, service: ProfileService = Depends(get_profile_service)):
    try:
        return await service.create_profile(data)
    except ValueError as e:
        raise HTTPException(400, str(e))

@router.get("/{profile_id}", response_model=ProfileInDB)
async def get_profile(profile_id: str, service: ProfileService = Depends(get_profile_service)):
    profile = await service.get_profile(profile_id)
    if not profile:
        raise HTTPException(404, "Profile not found")
    return profile

@router.put("/{profile_id}")
async def update_profile(profile_id: str, data: ProfileUpdate, service: ProfileService = Depends(get_profile_service)):
    updated = await service.update_profile(profile_id, data)
    if not updated:
        raise HTTPException(404, "Profile not found")
    return {"success": True}

@router.delete("/{profile_id}")
async def delete_profile(profile_id: str, service: ProfileService = Depends(get_profile_service)):
    deleted = await service.delete_profile(profile_id)
    if not deleted:
        raise HTTPException(404, "Profile not found")
    return {"success": True}

@router.post("/{profile_id}/spoof", response_model=ProfileInDB)
async def spoof_profile(profile_id: str, service: ProfileService = Depends(get_profile_service)):
    try:
        return await service.spoof_profile(profile_id)
    except ValueError as e:
        raise HTTPException(404, str(e))

@router.post("/randomize-all")
async def randomize_all_profiles(service: ProfileService = Depends(get_profile_service)):
    # Randomize all profiles (could be a background task)
    profiles = await service.list_profiles()
    for p in profiles:
        await service.spoof_profile(p.id)
    return {"profiles_updated": len(profiles)}