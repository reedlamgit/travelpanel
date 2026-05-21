from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_admin
from app.db.session import get_db_session
from app.models.admin_user import AdminUser
from app.schemas.auth import AdminProfile, LoginRequest, TokenResponse
from app.services.auth import authenticate_admin, create_access_token

router = APIRouter(prefix="/admin/auth", tags=["admin-auth"])


@router.post("/login", response_model=TokenResponse, summary="Admin login")
async def login(
    body: LoginRequest,
    db: AsyncSession = Depends(get_db_session),
) -> TokenResponse:
    admin = await authenticate_admin(db, body.email, body.password)
    if admin is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token(subject=admin.email)
    return TokenResponse(access_token=token)


@router.get("/me", response_model=AdminProfile, summary="Current admin profile")
async def me(
    current_admin: AdminUser = Depends(get_current_admin),
) -> AdminProfile:
    return AdminProfile(
        id=current_admin.id,
        email=current_admin.email,
        is_active=current_admin.is_active,
    )
