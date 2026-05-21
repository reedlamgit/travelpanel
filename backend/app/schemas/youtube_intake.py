from __future__ import annotations

from datetime import date, datetime

from pydantic import BaseModel, Field


class YouTubeIntakeItemBase(BaseModel):
    youtube_video_id: str
    url: str
    title: str
    description: str | None = None
    channel_name: str | None = None
    publish_date: date | None = None
    playlist_id: str | None = None
    playlist_title: str | None = None
    source_url: str
    use_in_platform: bool = False


class YouTubeIntakeItemCreateRequest(BaseModel):
    youtube_video_id: str
    url: str
    title: str
    description: str | None = None
    channel_name: str | None = None
    publish_date: date | None = None
    playlist_id: str | None = None
    playlist_title: str | None = None
    source_url: str | None = None
    use_in_platform: bool = False


class YouTubeIntakeItemUpdateRequest(BaseModel):
    youtube_video_id: str | None = None
    url: str | None = None
    title: str | None = None
    description: str | None = None
    channel_name: str | None = None
    publish_date: date | None = None
    playlist_id: str | None = None
    playlist_title: str | None = None
    source_url: str | None = None
    use_in_platform: bool | None = None


class YouTubeIntakeItemResponse(YouTubeIntakeItemBase):
    id: int
    created_at: datetime
    updated_at: datetime


class YouTubeIntakeListResponse(BaseModel):
    total: int
    page: int
    size: int
    items: list[YouTubeIntakeItemResponse]


class YouTubeIntakeImportRequest(BaseModel):
    url: str
    max_results: int = Field(default=50, ge=1, le=200)


class YouTubeIntakeImportError(BaseModel):
    url: str
    message: str


class YouTubeIntakeImportResponse(BaseModel):
    imported_count: int
    skipped_count: int
    error_count: int
    errors: list[YouTubeIntakeImportError]
    items: list[YouTubeIntakeItemResponse]
    skipped_items: list[YouTubeIntakeItemResponse]
