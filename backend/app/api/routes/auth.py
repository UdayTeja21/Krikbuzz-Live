from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import enforce_ip_rate_limit, get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.auth import (
    AuthResponse,
    LoginRequest,
    ProfileUpdateRequest,
    SignupRequest,
    UserResponse,
)
from app.services.auth_service import login_user, signup_user

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/signup", response_model=AuthResponse)
async def signup(
    request: Request,
    payload: SignupRequest,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    await enforce_ip_rate_limit(request, scope="auth_signup", max_requests=5, window_seconds=60)
    return await signup_user(db, payload)


@router.post("/login", response_model=AuthResponse)
async def login(
    request: Request,
    payload: LoginRequest,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    await enforce_ip_rate_limit(request, scope="auth_login", max_requests=10, window_seconds=60)
    return await login_user(db, payload)


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.model_validate(current_user)


@router.patch("/me", response_model=UserResponse)
async def update_me(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    if payload.name is not None:
        current_user.name = payload.name.strip()
    if payload.favorite_team is not None:
        current_user.favorite_team = payload.favorite_team.strip()
    if payload.avatar_color is not None:
        current_user.avatar_color = payload.avatar_color.strip()
    await db.commit()
    await db.refresh(current_user)
    return UserResponse.model_validate(current_user)
