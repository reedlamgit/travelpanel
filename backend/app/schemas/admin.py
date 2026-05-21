from __future__ import annotations

from datetime import date

from pydantic import BaseModel


class ItemCreateRequest(BaseModel):
    name: str
    category_raw: str
    price: str = ""
    remark: str = ""
    shop_name: str = ""
    source: str = ""
    ytlink: str = ""
    youtube_channel_name: str | None = None
    youtube_title: str | None = None
    youtube_publish_date: date | None = None
    script: str | None = None
    catchtable_url: str | None = None
    google_map_pin_url: str | None = None
    naver_map_pin_url: str | None = None
    local_shop_name: str | None = None
    # v2 geo fields
    rating: float | None = None
    location_summary: str | None = None
    continent: str | None = None
    country: str | None = None
    region: str | None = None
    district: str | None = None
    custom_thumbnail_path: str | None = None


class ItemUpdateRequest(BaseModel):
    name: str | None = None
    category_raw: str | None = None
    price: str | None = None
    remark: str | None = None
    shop_name: str | None = None
    source: str | None = None
    ytlink: str | None = None
    youtube_channel_name: str | None = None
    youtube_title: str | None = None
    youtube_publish_date: date | None = None
    script: str | None = None
    catchtable_url: str | None = None
    google_map_pin_url: str | None = None
    naver_map_pin_url: str | None = None
    local_shop_name: str | None = None
    rating: float | None = None
    location_summary: str | None = None
    continent: str | None = None
    country: str | None = None
    region: str | None = None
    district: str | None = None
    custom_thumbnail_path: str | None = None
    clear_custom_thumbnail: bool = False


class BulkUploadRequest(BaseModel):
    raw_text: str
    delimiter: str = "auto"  # "auto", "tab", "comma"


class BulkUploadRowError(BaseModel):
    row: int
    message: str


class BulkUploadResponse(BaseModel):
    success_count: int
    error_count: int
    errors: list[BulkUploadRowError]


class DashboardStatsResponse(BaseModel):
    total_items: int
    top_region: str | None
    avg_rating: float | None
    quality_percent: int  # 0-100 bar fill


class ThumbnailUploadResponse(BaseModel):
    thumbnail_path: str
    thumbnail_url: str
    thumbnail_mobile_url: str | None = None
    thumbnail_desktop_url: str | None = None


class BulkDeleteRequest(BaseModel):
    item_ids: list[int]


class BulkDeleteResponse(BaseModel):
    deleted_count: int


# ────────────────────── Taxonomy (Region / Category / District) ──────────────────────

class TaxonomyValue(BaseModel):
    id: int
    label: str
    item_count: int


class UnmappedValue(BaseModel):
    raw_value: str
    count: int


class TaxonomyListResponse(BaseModel):
    field_type: str
    values: list[TaxonomyValue]
    unmapped: list[UnmappedValue]


class TaxonomyCreateRequest(BaseModel):
    label: str


class TaxonomyRenameRequest(BaseModel):
    new_label: str


class TaxonomyRenameResponse(BaseModel):
    updated_count: int


class TaxonomyDeleteResponse(BaseModel):
    updated_count: int


class TaxonomyMapRequest(BaseModel):
    raw_value: str
    target_label: str


class TaxonomyMapResponse(BaseModel):
    updated_count: int
