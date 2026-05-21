from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.dependencies import get_current_admin, get_youtube_intake_service
from app.models.admin_user import AdminUser
from app.schemas.youtube_intake import (
    YouTubeIntakeImportRequest,
    YouTubeIntakeImportResponse,
    YouTubeIntakeItemCreateRequest,
    YouTubeIntakeItemResponse,
    YouTubeIntakeItemUpdateRequest,
    YouTubeIntakeListResponse,
)
from app.services.youtube_intake import YouTubeIntakeService

router = APIRouter(prefix="/admin/youtube-intake", tags=["admin-youtube-intake"])


@router.post(
    "/import",
    response_model=YouTubeIntakeImportResponse,
    summary="Import YouTube video or playlist metadata",
)
async def import_youtube_metadata(
    body: YouTubeIntakeImportRequest,
    _admin: AdminUser = Depends(get_current_admin),
    service: YouTubeIntakeService = Depends(get_youtube_intake_service),
) -> YouTubeIntakeImportResponse:
    try:
        return await service.import_url(body.url, max_results=body.max_results)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get(
    "/items",
    response_model=YouTubeIntakeListResponse,
    summary="List YouTube intake records",
)
async def list_youtube_intake_items(
    q: str | None = Query(default=None),
    use_in_platform: bool | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    size: int = Query(default=50, ge=1, le=100),
    _admin: AdminUser = Depends(get_current_admin),
    service: YouTubeIntakeService = Depends(get_youtube_intake_service),
) -> YouTubeIntakeListResponse:
    return await service.list_items(
        q=q,
        use_in_platform=use_in_platform,
        page=page,
        size=size,
    )


@router.post(
    "/items",
    response_model=YouTubeIntakeItemResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a YouTube intake record",
)
async def create_youtube_intake_item(
    body: YouTubeIntakeItemCreateRequest,
    _admin: AdminUser = Depends(get_current_admin),
    service: YouTubeIntakeService = Depends(get_youtube_intake_service),
) -> YouTubeIntakeItemResponse:
    try:
        return await service.create_item(body)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.put(
    "/items/{item_id}",
    response_model=YouTubeIntakeItemResponse,
    summary="Update a YouTube intake record",
)
async def update_youtube_intake_item(
    item_id: int,
    body: YouTubeIntakeItemUpdateRequest,
    _admin: AdminUser = Depends(get_current_admin),
    service: YouTubeIntakeService = Depends(get_youtube_intake_service),
) -> YouTubeIntakeItemResponse:
    try:
        item = await service.update_item(item_id, body)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="YouTube intake item not found")
    return item


@router.delete(
    "/items/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a YouTube intake record",
)
async def delete_youtube_intake_item(
    item_id: int,
    _admin: AdminUser = Depends(get_current_admin),
    service: YouTubeIntakeService = Depends(get_youtube_intake_service),
) -> None:
    deleted = await service.delete_item(item_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="YouTube intake item not found")
