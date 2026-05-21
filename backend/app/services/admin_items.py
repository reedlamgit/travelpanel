from __future__ import annotations

import asyncio
import csv
import io
import logging
import time
from datetime import date
from urllib.parse import urlparse

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.logging import log_timing
from app.importers.travel_items import load_category_normalization, parse_youtube_video_id
from app.models.travel_item import TravelItem
from app.schemas.admin import (
    BulkUploadResponse,
    BulkUploadRowError,
    DashboardStatsResponse,
    ItemCreateRequest,
    ItemUpdateRequest,
)
from app.schemas.items import TravelItemResponse
from app.services.thumbnails import ThumbnailStorage, ThumbnailStorageError
from app.services.travel_items import serialize_travel_item

logger = logging.getLogger(__name__)


def _extract_video_id(url: str) -> str:
    """Best-effort YouTube video ID extraction; returns empty string on failure."""
    if not url or not url.strip():
        return ""
    try:
        return parse_youtube_video_id(url)
    except Exception:
        return ""


def _resolve_category_normalized(category_raw: str) -> str:
    """Map a raw category to its normalized slug, or fallback to lowercase-dasherized."""
    try:
        normalization = load_category_normalization(settings.category_normalization_path)
        return normalization.mapping.get(category_raw, category_raw.lower().replace(" ", "-"))
    except Exception:
        return category_raw.lower().replace(" ", "-")


def _clean_optional_text(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


def _validate_optional_url(field_name: str, value: str | None) -> str | None:
    cleaned = _clean_optional_text(value)
    if cleaned is None:
        return None
    parsed = urlparse(cleaned)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        logger.warning(
            "admin_items.invalid_url",
            extra={"field_name": field_name, "outcome": "validation_error"},
        )
        raise ValueError(f"{field_name} must be a valid http:// or https:// URL.")
    return cleaned


def _normalize_item_fields(payload: dict[str, object]) -> dict[str, object]:
    for field_name in (
        "youtube_channel_name",
        "youtube_title",
        "script",
        "local_shop_name",
        "location_summary",
    ):
        if field_name in payload:
            payload[field_name] = _clean_optional_text(payload.get(field_name))  # type: ignore[arg-type]

    for field_name in ("catchtable_url", "google_map_pin_url", "naver_map_pin_url"):
        if field_name in payload:
            payload[field_name] = _validate_optional_url(field_name, payload.get(field_name))  # type: ignore[arg-type]

    if "youtube_publish_date" in payload:
        payload["youtube_publish_date"] = payload.get("youtube_publish_date")

    return payload


class AdminItemService:
    def __init__(self, db: AsyncSession, thumbnail_storage: ThumbnailStorage | None = None) -> None:
        self.db = db
        self.thumbnail_storage = thumbnail_storage or ThumbnailStorage()
        self._thumbnail_cache: dict[str, str | None] = {}

    async def _store_thumbnail(self, youtube_video_id: str) -> str | None:
        if not youtube_video_id:
            return None
        if youtube_video_id in self._thumbnail_cache:
            return self._thumbnail_cache[youtube_video_id]
        if not self.thumbnail_storage.is_enabled:
            return None
        thumbnail_path = await asyncio.to_thread(
            self.thumbnail_storage.upload_youtube_thumbnail,
            youtube_video_id,
        )
        self._thumbnail_cache[youtube_video_id] = thumbnail_path
        return thumbnail_path

    async def store_custom_thumbnail(
        self,
        *,
        content: bytes,
        filename: str | None,
        content_type: str | None,
    ) -> str:
        return await asyncio.to_thread(
            self.thumbnail_storage.upload_custom_thumbnail,
            content=content,
            filename=filename,
            content_type=content_type,
        )

    async def create_item(self, body: ItemCreateRequest) -> TravelItemResponse:
        with log_timing(logger, "admin_items.create_item_timing"):
            video_id = _extract_video_id(body.ytlink)
            category_normalized = _resolve_category_normalized(body.category_raw)
            thumbnail_path = await self._store_thumbnail(video_id)
            payload = _normalize_item_fields(body.model_dump())

            item = TravelItem(
                name=body.name,
                category_raw=body.category_raw,
                category_normalized=category_normalized,
                price=body.price,
                remark=body.remark,
                shop_name=body.shop_name,
                source=body.source,
                ytlink=body.ytlink,
                youtube_video_id=video_id,
                thumbnail_path=thumbnail_path,
                custom_thumbnail_path=body.custom_thumbnail_path,
                youtube_channel_name=payload.get("youtube_channel_name"),
                youtube_title=payload.get("youtube_title"),
                youtube_publish_date=payload.get("youtube_publish_date"),
                script=payload.get("script"),
                catchtable_url=payload.get("catchtable_url"),
                google_map_pin_url=payload.get("google_map_pin_url"),
                naver_map_pin_url=payload.get("naver_map_pin_url"),
                local_shop_name=payload.get("local_shop_name"),
                rating=body.rating,
                location_summary=payload.get("location_summary"),
                continent=body.continent,
                country=body.country,
                region=body.region,
                district=body.district,
            )
            self.db.add(item)
            await self.db.commit()
            await self.db.refresh(item)

        logger.info("admin_items.create_item_completed", extra={"item_id": item.id, "outcome": "success"})
        return serialize_travel_item(item)

    async def update_item(self, item_id: int, body: ItemUpdateRequest) -> TravelItemResponse | None:
        item = await self.db.get(TravelItem, item_id)
        if item is None:
            logger.warning("admin_items.update_item_missing", extra={"item_id": item_id})
            return None

        update_data = _normalize_item_fields(body.model_dump(exclude_unset=True))

        # If category_raw changed, re-normalize
        if "category_raw" in update_data:
            update_data["category_normalized"] = _resolve_category_normalized(
                update_data["category_raw"]
            )

        # If ytlink changed, re-extract video id
        if "ytlink" in update_data:
            update_data["youtube_video_id"] = _extract_video_id(update_data["ytlink"])
            update_data["thumbnail_path"] = await self._store_thumbnail(
                update_data["youtube_video_id"]
            )

        if update_data.pop("clear_custom_thumbnail", False):
            update_data["custom_thumbnail_path"] = None
            if "thumbnail_path" not in update_data and item.youtube_video_id:
                update_data["thumbnail_path"] = await self._store_thumbnail(item.youtube_video_id)

        for key, value in update_data.items():
            setattr(item, key, value)

        with log_timing(logger, "admin_items.update_item_timing", item_id=item_id):
            await self.db.commit()
            await self.db.refresh(item)
        logger.info(
            "admin_items.update_item_completed",
            extra={"item_id": item_id, "outcome": "success", "fields": list(update_data.keys())},
        )
        return serialize_travel_item(item)

    async def delete_item(self, item_id: int) -> bool:
        item = await self.db.get(TravelItem, item_id)
        if item is None:
            return False
        await self.db.delete(item)
        await self.db.commit()
        return True

    async def bulk_delete(self, item_ids: list[int]) -> int:
        from sqlalchemy import delete
        result = await self.db.execute(
            delete(TravelItem).where(TravelItem.id.in_(item_ids))
        )
        await self.db.commit()
        return result.rowcount

    async def upload_item_thumbnail(
        self,
        item_id: int,
        content: bytes,
        filename: str | None,
        content_type: str | None,
    ) -> TravelItemResponse | None:
        item = await self.db.get(TravelItem, item_id)
        if item is None:
            return None

        if item.custom_thumbnail_path:
            await asyncio.to_thread(self.thumbnail_storage.delete_object, item.custom_thumbnail_path)

        new_path = await self.store_custom_thumbnail(
            content=content, filename=filename, content_type=content_type
        )
        item.custom_thumbnail_path = new_path
        await self.db.commit()
        await self.db.refresh(item)
        return serialize_travel_item(item)

    async def bulk_upload(self, raw_text: str, delimiter: str = "auto") -> BulkUploadResponse:
        """Parse CSV/TSV text and insert rows into the database."""
        errors: list[BulkUploadRowError] = []
        success_count = 0
        started_at = time.perf_counter()

        text = raw_text.strip()
        if not text:
            return BulkUploadResponse(success_count=0, error_count=1, errors=[
                BulkUploadRowError(row=0, message="Empty input text")
            ])

        # Auto-detect delimiter
        if delimiter == "auto":
            first_line = text.split("\n")[0]
            sep = "\t" if "\t" in first_line else ","
        elif delimiter == "tab":
            sep = "\t"
        else:
            sep = ","

        reader = csv.DictReader(io.StringIO(text), delimiter=sep)
        if not reader.fieldnames:
            return BulkUploadResponse(success_count=0, error_count=1, errors=[
                BulkUploadRowError(row=0, message="Could not parse header row")
            ])

        # Normalize header names (lowercase, strip)
        header_map: dict[str, str] = {}
        for field in reader.fieldnames:
            normalized = field.strip().lower().replace(" ", "_")
            header_map[field] = normalized

        for row_num, raw_row in enumerate(reader, start=2):
            try:
                row: dict[str, str] = {
                    header_map[k]: (v or "").strip() for k, v in raw_row.items() if k is not None
                }

                name = row.get("name", "")
                if not name:
                    errors.append(BulkUploadRowError(row=row_num, message="Missing 'name' field"))
                    continue

                category_raw = row.get("category_raw", row.get("category", ""))
                ytlink = row.get("ytlink", row.get("yt_link", ""))
                video_id = _extract_video_id(ytlink)
                category_normalized = _resolve_category_normalized(category_raw) if category_raw else ""
                thumbnail_path = await self._store_thumbnail(video_id)

                rating_str = row.get("rating", "")
                rating: float | None = None
                if rating_str:
                    try:
                        rating = float(rating_str)
                    except ValueError:
                        pass

                youtube_publish_date: date | None = None
                youtube_publish_date_raw = row.get("youtube_publish_date", "")
                if youtube_publish_date_raw:
                    try:
                        youtube_publish_date = date.fromisoformat(youtube_publish_date_raw)
                    except ValueError as exc:
                        logger.warning(
                            "admin_items.bulk_upload_invalid_date",
                            extra={"row_number": row_num, "field_name": "youtube_publish_date"},
                        )
                        raise ValueError("youtube_publish_date must use YYYY-MM-DD format.") from exc

                item = TravelItem(
                    name=name,
                    category_raw=category_raw or "uncategorized",
                    category_normalized=category_normalized or "uncategorized",
                    price=row.get("price", ""),
                    remark=row.get("remark", row.get("description", "")),
                    shop_name=row.get("shop_name", row.get("shopname", "")),
                    source=row.get("source", ""),
                    ytlink=ytlink,
                    youtube_video_id=video_id,
                    thumbnail_path=thumbnail_path,
                    youtube_channel_name=_clean_optional_text(
                        row.get("youtube_channel_name", row.get("youtubechannelname", ""))
                    ),
                    youtube_title=_clean_optional_text(
                        row.get("youtube_title", row.get("youtubetitle", ""))
                    ),
                    youtube_publish_date=youtube_publish_date,
                    script=_clean_optional_text(row.get("script", "")),
                    catchtable_url=_validate_optional_url("catchtable_url", row.get("catchtable_url", "")),
                    google_map_pin_url=_validate_optional_url("google_map_pin_url", row.get("google_map_pin_url", "")),
                    naver_map_pin_url=_validate_optional_url("naver_map_pin_url", row.get("naver_map_pin_url", "")),
                    local_shop_name=_clean_optional_text(
                        row.get("local_shop_name", row.get("localshopname", ""))
                    ),
                    rating=rating,
                    location_summary=row.get("location_summary", "") or None,
                    continent=row.get("continent", "") or None,
                    country=row.get("country", "") or None,
                    region=row.get("region", "") or None,
                    district=row.get("district", "") or None,
                )
                self.db.add(item)
                success_count += 1

            except ThumbnailStorageError as exc:
                logger.error("admin_items.bulk_upload_thumbnail_error", extra={"row_number": row_num})
                errors.append(BulkUploadRowError(row=row_num, message=str(exc)))
            except Exception as exc:
                logger.warning("admin_items.bulk_upload_row_failed", extra={"row_number": row_num})
                errors.append(BulkUploadRowError(row=row_num, message=str(exc)))

        if success_count > 0:
            await self.db.commit()

        logger.info(
            "admin_items.bulk_upload_completed",
            extra={
                "outcome": "success",
                "duration_ms": round((time.perf_counter() - started_at) * 1000, 2),
                "fields": ["success_count", "error_count"],
            },
        )

        return BulkUploadResponse(
            success_count=success_count,
            error_count=len(errors),
            errors=errors,
        )

    async def get_stats(self) -> DashboardStatsResponse:
        # Total items
        total_result = await self.db.scalar(select(func.count(TravelItem.id)))
        total_items = total_result or 0

        # Top region
        top_region_result = await self.db.execute(
            select(TravelItem.region, func.count(TravelItem.id).label("cnt"))
            .where(TravelItem.region.isnot(None))
            .group_by(TravelItem.region)
            .order_by(func.count(TravelItem.id).desc())
            .limit(1)
        )
        top_row = top_region_result.first()
        top_region = top_row[0] if top_row else None

        # Average rating
        avg_result = await self.db.scalar(
            select(func.avg(TravelItem.rating)).where(TravelItem.rating.isnot(None))
        )
        avg_rating = round(float(avg_result), 1) if avg_result is not None else None

        # Quality percent (% of items with rating >= 4.0)
        if total_items > 0 and avg_rating is not None:
            quality_percent = min(100, int((avg_rating / 5.0) * 100))
        else:
            quality_percent = 0

        return DashboardStatsResponse(
            total_items=total_items,
            top_region=top_region,
            avg_rating=avg_rating,
            quality_percent=quality_percent,
        )
