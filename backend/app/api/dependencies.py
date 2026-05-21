from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db_session
from app.models.admin_user import AdminUser
from app.services.auth import decode_access_token, get_admin_by_email
from app.services.thumbnails import ThumbnailStorage
from app.services.travel_items import TravelItemService

_bearer_scheme = HTTPBearer(auto_error=False)


def get_travel_item_service(
    db_session: AsyncSession = Depends(get_db_session),
) -> TravelItemService:
    return TravelItemService(db_session)


def get_admin_item_service(
    db_session: AsyncSession = Depends(get_db_session),
) -> "AdminItemService":
    from app.services.admin_items import AdminItemService

    return AdminItemService(db_session, thumbnail_storage=ThumbnailStorage())


def get_admin_taxonomy_service(
    db_session: AsyncSession = Depends(get_db_session),
) -> "AdminTaxonomyService":
    from app.services.admin_taxonomy import AdminTaxonomyService

    return AdminTaxonomyService(db_session)


def get_youtube_intake_service(
    db_session: AsyncSession = Depends(get_db_session),
) -> "YouTubeIntakeService":
    from app.services.youtube_intake import YouTubeIntakeService

    return YouTubeIntakeService(db_session)


async def get_current_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    db: AsyncSession = Depends(get_db_session),
) -> AdminUser:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    email = decode_access_token(credentials.credentials)
    if email is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    admin = await get_admin_by_email(db, email)
    if admin is None or not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin account not found or inactive",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return admin
