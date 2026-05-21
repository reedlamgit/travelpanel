from __future__ import annotations

from datetime import date

from pydantic import BaseModel


class TravelItemResponse(BaseModel):
    id: int
    name: str
    category_raw: str
    category_normalized: str
    price: str
    remark: str
    shop_name: str
    source: str
    ytlink: str
    thumbnail_url: str
    thumbnail_mobile_url: str | None = None
    thumbnail_desktop_url: str | None = None
    custom_thumbnail_url: str | None = None
    has_custom_thumbnail: bool = False
    youtube_channel_name: str | None = None
    youtube_title: str | None = None
    youtube_publish_date: date | None = None
    script: str | None = None
    catchtable_url: str | None = None
    google_map_pin_url: str | None = None
    naver_map_pin_url: str | None = None
    local_shop_name: str | None = None
    # --- new fields (v2) ---
    rating: str | None = None           # "NA" or numeric string e.g. "4.9"
    location_summary: str | None = None
    continent: str | None = None
    country: str | None = None
    region: str | None = None
    district: str | None = None
    is_favorited: bool = False


class ItemListResponse(BaseModel):
    total: int
    page: int
    size: int
    items: list[TravelItemResponse]


class FavoriteStatusResponse(BaseModel):
    status: str
    is_favorited: bool
