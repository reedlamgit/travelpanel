from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.dependencies import get_admin_taxonomy_service, get_current_admin
from app.models.admin_user import AdminUser
from app.schemas.admin import (
    TaxonomyCreateRequest,
    TaxonomyDeleteResponse,
    TaxonomyListResponse,
    TaxonomyMapRequest,
    TaxonomyMapResponse,
    TaxonomyRenameRequest,
    TaxonomyRenameResponse,
    TaxonomyValue,
)
from app.services.admin_taxonomy import VALID_FIELD_TYPES, AdminTaxonomyService

router = APIRouter(prefix="/admin/taxonomy", tags=["admin-taxonomy"])


def _validate_field_type(field_type: str) -> str:
    if field_type not in VALID_FIELD_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid field_type '{field_type}'. Must be one of: {', '.join(sorted(VALID_FIELD_TYPES))}",
        )
    return field_type


@router.get(
    "/{field_type}",
    response_model=TaxonomyListResponse,
    summary="List canonical labels and unmapped values",
)
async def list_taxonomy(
    field_type: str,
    _admin: AdminUser = Depends(get_current_admin),
    service: AdminTaxonomyService = Depends(get_admin_taxonomy_service),
) -> TaxonomyListResponse:
    _validate_field_type(field_type)
    return await service.list_values(field_type)


@router.post(
    "/{field_type}",
    response_model=TaxonomyValue,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new canonical label",
)
async def create_taxonomy(
    field_type: str,
    body: TaxonomyCreateRequest,
    _admin: AdminUser = Depends(get_current_admin),
    service: AdminTaxonomyService = Depends(get_admin_taxonomy_service),
) -> TaxonomyValue:
    _validate_field_type(field_type)
    try:
        return await service.create_value(field_type, body)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc


@router.put(
    "/{field_type}/{value_id}",
    response_model=TaxonomyRenameResponse,
    summary="Rename a canonical label",
)
async def rename_taxonomy(
    field_type: str,
    value_id: int,
    body: TaxonomyRenameRequest,
    _admin: AdminUser = Depends(get_current_admin),
    service: AdminTaxonomyService = Depends(get_admin_taxonomy_service),
) -> TaxonomyRenameResponse:
    _validate_field_type(field_type)
    try:
        return await service.rename_value(field_type, value_id, body.new_label)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc


@router.delete(
    "/{field_type}/{value_id}",
    response_model=TaxonomyDeleteResponse,
    summary="Delete a canonical label (items set to NULL)",
)
async def delete_taxonomy(
    field_type: str,
    value_id: int,
    _admin: AdminUser = Depends(get_current_admin),
    service: AdminTaxonomyService = Depends(get_admin_taxonomy_service),
) -> TaxonomyDeleteResponse:
    _validate_field_type(field_type)
    try:
        return await service.delete_value(field_type, value_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc


@router.post(
    "/{field_type}/map",
    response_model=TaxonomyMapResponse,
    summary="Map an unmapped raw value to a canonical label",
)
async def map_taxonomy(
    field_type: str,
    body: TaxonomyMapRequest,
    _admin: AdminUser = Depends(get_current_admin),
    service: AdminTaxonomyService = Depends(get_admin_taxonomy_service),
) -> TaxonomyMapResponse:
    _validate_field_type(field_type)
    return await service.map_value(field_type, body.raw_value, body.target_label)
