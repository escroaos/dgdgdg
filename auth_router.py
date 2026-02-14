# app/api/auth_router.py
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from app.services.user_service import UserService
from app.models.user import UserCreate, UserInDB
from app.core.security import create_access_token
from app.api.dependencies import get_current_user, require_role
from app.models.user import UserRole
from datetime import timedelta

router = APIRouter(prefix="/auth", tags=["Authentication"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token")

def get_user_service() -> UserService:
    from app.core.container import container
    return container.get("user_service")


@router.post("/token")
async def login(form_data: OAuth2PasswordRequestForm = Depends(), service: UserService = Depends(get_user_service)):
    user = await service.authenticate(form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(
        data={"sub": user.username, "role": user.role.value}
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/register", response_model=UserInDB)
async def register(
    user_data: UserCreate,
    service: UserService = Depends(get_user_service),
    current_user: UserInDB = Depends(require_role(UserRole.ADMIN))  # only admin can create users
):
    try:
        user_id = await service.create_user(user_data)
        return await service.get_user(user_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/me", response_model=UserInDB)
async def read_users_me(current_user: UserInDB = Depends(get_current_user)):
    return current_user