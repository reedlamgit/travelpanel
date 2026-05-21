from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.dependencies import get_travel_item_service
from app.schemas.filters import FilterMetadataResponse
from app.schemas.items import FavoriteStatusResponse, ItemListResponse, TravelItemResponse
from app.services.travel_items import TravelItemService

router = APIRouter(tags=["items"])


@router.get("/items", response_model=ItemListResponse, summary="List travel items")
async def list_items(
    q: str | None = Query(default=None),
    categories: list[str] | None = Query(default=None),
    category: str | None = Query(default=None),
    shop: str | None = Query(default=None),
    continent: str | None = Query(default=None),
    country: str | None = Query(default=None),
    region: str | None = Query(default=None),
    district: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
    service: TravelItemService = Depends(get_travel_item_service),
) -> ItemListResponse:
    return await service.list_items(
        q=q,
        categories=categories,
        category=category,
        shop=shop,
        continent=continent,
        country=country,
        region=region,
        district=district,
        page=page,
        size=size,
    )


@router.get(
    "/items/{item_id}",
    response_model=TravelItemResponse,
    summary="Get a travel item by ID",
)
async def get_item(
    item_id: int,
    service: TravelItemService = Depends(get_travel_item_service),
) -> TravelItemResponse:
    item = await service.get_item(item_id)
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found",
        )
    return item


@router.get(
    "/filters",
    response_model=FilterMetadataResponse,
    summary="Get filter metadata",
)
async def get_filters(
    service: TravelItemService = Depends(get_travel_item_service),
) -> FilterMetadataResponse:
    return await service.get_filters()


@router.post(
    "/items/{item_id}/favorite",
    response_model=FavoriteStatusResponse,
    summary="Mark an item as favorite",
)
async def add_favorite(
    item_id: int,
    service: TravelItemService = Depends(get_travel_item_service),
) -> FavoriteStatusResponse:
    result = await service.set_favorite(item_id, is_favorited=True)
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    return FavoriteStatusResponse(status="success", is_favorited=True)


@router.delete(
    "/items/{item_id}/favorite",
    response_model=FavoriteStatusResponse,
    summary="Remove favorite from an item",
)
async def remove_favorite(
    item_id: int,
    service: TravelItemService = Depends(get_travel_item_service),
) -> FavoriteStatusResponse:
    result = await service.set_favorite(item_id, is_favorited=False)
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    return FavoriteStatusResponse(status="success", is_favorited=False)
