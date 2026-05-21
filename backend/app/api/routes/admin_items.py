from __future__ import annotations

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.api.dependencies import get_admin_item_service, get_current_admin
from app.models.admin_user import AdminUser
from app.schemas.admin import (
    BulkDeleteRequest,
    BulkDeleteResponse,
    BulkUploadRequest,
    BulkUploadResponse,
    DashboardStatsResponse,
    ItemCreateRequest,
    ItemUpdateRequest,
    ThumbnailUploadResponse,
)
from app.schemas.items import TravelItemResponse
from app.services.admin_items import AdminItemService
from app.services.thumbnails import ThumbnailStorageError, build_responsive_thumbnail_urls

router = APIRouter(prefix="/admin", tags=["admin-items"])


# ────────────────────── Dashboard Stats ──────────────────────

@router.get(
    "/stats",
    response_model=DashboardStatsResponse,
    summary="Dashboard aggregate stats",
)
async def get_stats(
    _admin: AdminUser = Depends(get_current_admin),
    service: AdminItemService = Depends(get_admin_item_service),
) -> DashboardStatsResponse:
    return await service.get_stats()


# ────────────────────── Single-item CRUD ──────────────────────

@router.post(
    "/items",
    response_model=TravelItemResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new travel item",
)
async def create_item(
    body: ItemCreateRequest,
    _admin: AdminUser = Depends(get_current_admin),
    service: AdminItemService = Depends(get_admin_item_service),
) -> TravelItemResponse:
    try:
        return await service.create_item(body)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.put(
    "/items/{item_id}",
    response_model=TravelItemResponse,
    summary="Update a travel item",
)
async def update_item(
    item_id: int,
    body: ItemUpdateRequest,
    _admin: AdminUser = Depends(get_current_admin),
    service: AdminItemService = Depends(get_admin_item_service),
) -> TravelItemResponse:
    try:
        result = await service.update_item(item_id, body)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    return result


@router.delete(
    "/items/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a travel item",
)
async def delete_item(
    item_id: int,
    _admin: AdminUser = Depends(get_current_admin),
    service: AdminItemService = Depends(get_admin_item_service),
) -> None:
    deleted = await service.delete_item(item_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")


@router.post(
    "/items/bulk-delete",
    response_model=BulkDeleteResponse,
    summary="Delete multiple travel items",
)
async def bulk_delete_items(
    body: BulkDeleteRequest,
    _admin: AdminUser = Depends(get_current_admin),
    service: AdminItemService = Depends(get_admin_item_service),
) -> BulkDeleteResponse:
    if not body.item_ids:
        return BulkDeleteResponse(deleted_count=0)
    deleted_count = await service.bulk_delete(body.item_ids)
    return BulkDeleteResponse(deleted_count=deleted_count)


# ────────────────────── Bulk Upload ──────────────────────

@router.post(
    "/upload",
    response_model=BulkUploadResponse,
    summary="Bulk upload travel items from CSV/TSV text",
)
async def bulk_upload(
    body: BulkUploadRequest,
    _admin: AdminUser = Depends(get_current_admin),
    service: AdminItemService = Depends(get_admin_item_service),
) -> BulkUploadResponse:
    try:
        return await service.bulk_upload(body.raw_text, body.delimiter)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post(
    "/thumbnails",
    response_model=ThumbnailUploadResponse,
    summary="Upload a custom thumbnail image",
)
async def upload_thumbnail(
    file: UploadFile = File(...),
    _admin: AdminUser = Depends(get_current_admin),
    service: AdminItemService = Depends(get_admin_item_service),
) -> ThumbnailUploadResponse:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File must be an image")

    payload = await file.read()
    try:
        thumbnail_path = await service.store_custom_thumbnail(
            content=payload,
            filename=file.filename,
            content_type=file.content_type,
        )
    except ThumbnailStorageError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    mobile_url, desktop_url = build_responsive_thumbnail_urls(thumbnail_path, "")

    return ThumbnailUploadResponse(
        thumbnail_path=thumbnail_path,
        thumbnail_url=desktop_url,
        thumbnail_mobile_url=mobile_url,
        thumbnail_desktop_url=desktop_url,
    )


@router.post(
    "/items/{item_id}/thumbnail",
    response_model=TravelItemResponse,
    summary="Upload a custom thumbnail for a specific item",
)
async def upload_item_thumbnail(
    item_id: int,
    file: UploadFile = File(...),
    _admin: AdminUser = Depends(get_current_admin),
    service: AdminItemService = Depends(get_admin_item_service),
) -> TravelItemResponse:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File must be an image")

    payload = await file.read()
    try:
        updated_item = await service.upload_item_thumbnail(
            item_id=item_id,
            content=payload,
            filename=file.filename,
            content_type=file.content_type,
        )
        if not updated_item:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
        return updated_item
    except ThumbnailStorageError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
