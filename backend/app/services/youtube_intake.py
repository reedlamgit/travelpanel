from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import date
from typing import Any
from urllib.parse import urlparse, urlunparse

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.youtube_intake import YouTubeIntakeItem
from app.schemas.youtube_intake import (
    YouTubeIntakeImportError,
    YouTubeIntakeImportResponse,
    YouTubeIntakeItemCreateRequest,
    YouTubeIntakeItemResponse,
    YouTubeIntakeItemUpdateRequest,
    YouTubeIntakeListResponse,
)

logger = logging.getLogger(__name__)


YOUTUBE_HOSTS = {"youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"}


@dataclass(frozen=True)
class ExtractedYouTubeVideo:
    youtube_video_id: str
    url: str
    title: str
    description: str | None
    channel_name: str | None
    publish_date: date | None
    playlist_id: str | None
    playlist_title: str | None
    source_url: str


class YouTubeMetadataError(ValueError):
    """Raised when YouTube metadata cannot be extracted."""


def _clean_text(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


def _require_text(field_name: str, value: str | None) -> str:
    cleaned = _clean_text(value)
    if cleaned is None:
        raise ValueError(f"{field_name} is required.")
    return cleaned


def _validate_http_url(field_name: str, value: str | None) -> str:
    cleaned = _require_text(field_name, value)
    parsed = urlparse(cleaned)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError(f"{field_name} must be a valid http:// or https:// URL.")
    return cleaned


def _validate_youtube_url(value: str) -> str:
    cleaned = _validate_http_url("url", value)
    parsed = urlparse(cleaned)
    host = parsed.netloc.lower()
    if host not in YOUTUBE_HOSTS:
        raise ValueError("url must be a YouTube video, playlist, or channel URL.")
    return cleaned


def _looks_like_channel_path(path: str) -> bool:
    normalized = path.strip("/")
    return (
        normalized.startswith("@")
        or normalized.startswith("channel/")
        or normalized.startswith("c/")
        or normalized.startswith("user/")
    )


def _normalize_youtube_source_url(value: str) -> str:
    cleaned = _validate_youtube_url(value)
    parsed = urlparse(cleaned)
    path = parsed.path.rstrip("/")
    if _looks_like_channel_path(path) and not path.endswith(("/videos", "/streams", "/shorts")):
        parsed = parsed._replace(path=f"{path}/videos")
        return urlunparse(parsed)
    return cleaned


def _parse_upload_date(value: Any) -> date | None:
    if not value:
        return None
    text = str(value)
    if len(text) == 8 and text.isdigit():
        try:
            return date(int(text[0:4]), int(text[4:6]), int(text[6:8]))
        except ValueError:
            return None
    try:
        return date.fromisoformat(text[:10])
    except ValueError:
        return None


def _parse_timestamp(value: Any) -> date | None:
    if value is None:
        return None
    try:
        return date.fromtimestamp(float(value))
    except (TypeError, ValueError, OSError, OverflowError):
        return None


def _entry_url(entry: dict[str, Any], video_id: str) -> str:
    webpage_url = _clean_text(entry.get("webpage_url"))
    if webpage_url:
        return webpage_url
    url = _clean_text(entry.get("url"))
    if url and url.startswith("http"):
        return url
    return f"https://www.youtube.com/watch?v={video_id}"


def _video_from_entry(
    entry: dict[str, Any],
    *,
    source_url: str,
    playlist_id: str | None = None,
    playlist_title: str | None = None,
    channel_name: str | None = None,
) -> ExtractedYouTubeVideo | None:
    video_id = _clean_text(entry.get("id") or entry.get("display_id"))
    if video_id is None:
        return None
    return ExtractedYouTubeVideo(
        youtube_video_id=video_id,
        url=_entry_url(entry, video_id),
        title=_require_text("title", entry.get("title") or video_id),
        description=_clean_text(entry.get("description")),
        channel_name=_clean_text(entry.get("channel") or entry.get("uploader")) or channel_name,
        publish_date=_parse_upload_date(entry.get("upload_date") or entry.get("release_date"))
        or _parse_timestamp(entry.get("timestamp")),
        playlist_id=playlist_id or _clean_text(entry.get("playlist_id")),
        playlist_title=playlist_title or _clean_text(entry.get("playlist_title")),
        source_url=source_url,
    )


def _fill_missing_item_metadata(item: YouTubeIntakeItem, video: ExtractedYouTubeVideo) -> bool:
    changed = False
    for field_name in (
        "description",
        "channel_name",
        "publish_date",
        "playlist_id",
        "playlist_title",
    ):
        if getattr(item, field_name) is None:
            value = getattr(video, field_name)
            if value is not None:
                setattr(item, field_name, value)
                changed = True
    return changed


class YouTubeMetadataExtractor:
    def extract(self, url: str, *, max_results: int = 50) -> list[ExtractedYouTubeVideo]:
        source_url = _normalize_youtube_source_url(url)
        try:
            from yt_dlp import YoutubeDL
        except ImportError as exc:
            raise YouTubeMetadataError("yt-dlp is not installed in the backend environment.") from exc

        def extract_payload(*, extract_flat: bool) -> dict[str, Any] | None:
            options = {
                "quiet": True,
                "skip_download": True,
                "js_runtimes": {"node": {}},
                "extract_flat": extract_flat,
                "ignoreerrors": True,
                "noplaylist": False,
                "playlist_items": f"1:{max_results}",
            }
            try:
                with YoutubeDL(options) as ydl:
                    payload = ydl.extract_info(source_url, download=False)
            except Exception as exc:
                logger.warning(
                    "youtube_intake.extract_failed",
                    extra={"source_url": source_url, "extract_flat": extract_flat},
                )
                if extract_flat:
                    raise YouTubeMetadataError(f"Unable to fetch YouTube metadata: {exc}") from exc
                return None
            return payload if isinstance(payload, dict) else None

        payload = extract_payload(extract_flat=False)
        videos = (
            self._videos_from_payload(payload, source_url=source_url, hydrate_missing_entries=True)
            if payload
            else []
        )

        if not videos:
            fallback_payload = extract_payload(extract_flat=True)
            videos = (
                self._videos_from_payload(fallback_payload, source_url=source_url, hydrate_missing_entries=True)
                if fallback_payload
                else []
            )

        if not videos:
            raise YouTubeMetadataError("No videos were found for this YouTube URL.")
        return videos

    def _videos_from_payload(
        self,
        payload: dict[str, Any] | None,
        *,
        source_url: str,
        hydrate_missing_entries: bool,
    ) -> list[ExtractedYouTubeVideo]:
        if not payload:
            return []
        entries = payload.get("entries")
        if entries is not None:
            playlist_id = _clean_text(payload.get("id"))
            playlist_title = _clean_text(payload.get("title"))
            channel_name = _clean_text(payload.get("channel") or payload.get("uploader"))
            videos = [
                video
                for entry in entries
                if isinstance(entry, dict)
                for video in [
                    self._video_from_entry_with_optional_hydration(
                        entry,
                        source_url=source_url,
                        playlist_id=playlist_id,
                        playlist_title=playlist_title,
                        channel_name=channel_name,
                        hydrate_missing=hydrate_missing_entries,
                    )
                ]
                if video is not None
            ]
        else:
            video = _video_from_entry(payload, source_url=source_url)
            videos = [video] if video else []
        return videos

    def _video_from_entry_with_optional_hydration(
        self,
        entry: dict[str, Any],
        *,
        source_url: str,
        playlist_id: str | None,
        playlist_title: str | None,
        channel_name: str | None,
        hydrate_missing: bool,
    ) -> ExtractedYouTubeVideo | None:
        video = _video_from_entry(
            entry,
            source_url=source_url,
            playlist_id=playlist_id,
            playlist_title=playlist_title,
            channel_name=channel_name,
        )
        if video is None or not hydrate_missing:
            return video

        if video.description is not None and video.publish_date is not None:
            return video

        try:
            from yt_dlp import YoutubeDL

            with YoutubeDL(
                {"quiet": True, "skip_download": True, "js_runtimes": {"node": {}}, "noplaylist": True}
            ) as ydl:
                payload = ydl.extract_info(video.url, download=False)
        except Exception:
            logger.info(
                "youtube_intake.hydrate_flat_entry_failed",
                extra={"youtube_video_id": video.youtube_video_id},
            )
            return video

        if not isinstance(payload, dict):
            return video

        hydrated = _video_from_entry(
            payload,
            source_url=source_url,
            playlist_id=playlist_id,
            playlist_title=playlist_title,
            channel_name=channel_name,
        )
        return hydrated or video


def serialize_youtube_intake_item(item: YouTubeIntakeItem) -> YouTubeIntakeItemResponse:
    return YouTubeIntakeItemResponse(
        id=item.id,
        youtube_video_id=item.youtube_video_id,
        url=item.url,
        title=item.title,
        description=item.description,
        channel_name=item.channel_name,
        publish_date=item.publish_date,
        playlist_id=item.playlist_id,
        playlist_title=item.playlist_title,
        source_url=item.source_url,
        use_in_platform=item.use_in_platform,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


def _payload_from_create(body: YouTubeIntakeItemCreateRequest) -> dict[str, Any]:
    url = _validate_youtube_url(body.url)
    return {
        "youtube_video_id": _require_text("youtube_video_id", body.youtube_video_id),
        "url": url,
        "title": _require_text("title", body.title),
        "description": _clean_text(body.description),
        "channel_name": _clean_text(body.channel_name),
        "publish_date": body.publish_date,
        "playlist_id": _clean_text(body.playlist_id),
        "playlist_title": _clean_text(body.playlist_title),
        "source_url": _validate_http_url("source_url", body.source_url or url),
        "use_in_platform": body.use_in_platform,
    }


class YouTubeIntakeService:
    def __init__(
        self,
        db: AsyncSession,
        extractor: YouTubeMetadataExtractor | None = None,
    ) -> None:
        self.db = db
        self.extractor = extractor or YouTubeMetadataExtractor()

    async def import_url(self, url: str, *, max_results: int = 50) -> YouTubeIntakeImportResponse:
        source_url = _normalize_youtube_source_url(url)
        videos = self.extractor.extract(source_url, max_results=max_results)
        imported: list[YouTubeIntakeItem] = []
        skipped: list[YouTubeIntakeItem] = []
        errors: list[YouTubeIntakeImportError] = []
        enriched_existing = False

        existing_result = await self.db.scalars(
            select(YouTubeIntakeItem).where(
                YouTubeIntakeItem.youtube_video_id.in_([video.youtube_video_id for video in videos])
            )
        )
        existing = {item.youtube_video_id: item for item in existing_result.all()}

        for video in videos:
            existing_item = existing.get(video.youtube_video_id)
            if existing_item is not None:
                if _fill_missing_item_metadata(existing_item, video):
                    self.db.add(existing_item)
                    enriched_existing = True
                skipped.append(existing_item)
                continue
            item = YouTubeIntakeItem(
                youtube_video_id=video.youtube_video_id,
                url=video.url,
                title=video.title,
                description=video.description,
                channel_name=video.channel_name,
                publish_date=video.publish_date,
                playlist_id=video.playlist_id,
                playlist_title=video.playlist_title,
                source_url=video.source_url,
                use_in_platform=False,
            )
            self.db.add(item)
            imported.append(item)

        if imported or enriched_existing:
            await self.db.commit()
            for item in imported:
                await self.db.refresh(item)
            for item in skipped:
                await self.db.refresh(item)

        return YouTubeIntakeImportResponse(
            imported_count=len(imported),
            skipped_count=len(skipped),
            error_count=len(errors),
            errors=errors,
            items=[serialize_youtube_intake_item(item) for item in imported],
            skipped_items=[serialize_youtube_intake_item(item) for item in skipped],
        )

    async def list_items(
        self,
        *,
        q: str | None,
        use_in_platform: bool | None,
        page: int,
        size: int,
    ) -> YouTubeIntakeListResponse:
        query = select(YouTubeIntakeItem)
        count_query = select(func.count(YouTubeIntakeItem.id))

        filters = []
        if q:
            pattern = f"%{q.strip()}%"
            filters.append(
                or_(
                    YouTubeIntakeItem.title.ilike(pattern),
                    YouTubeIntakeItem.description.ilike(pattern),
                    YouTubeIntakeItem.channel_name.ilike(pattern),
                    YouTubeIntakeItem.url.ilike(pattern),
                )
            )
        if use_in_platform is not None:
            filters.append(YouTubeIntakeItem.use_in_platform.is_(use_in_platform))

        for filter_clause in filters:
            query = query.where(filter_clause)
            count_query = count_query.where(filter_clause)

        total = await self.db.scalar(count_query) or 0
        result = await self.db.scalars(
            query.order_by(YouTubeIntakeItem.created_at.desc(), YouTubeIntakeItem.id.desc())
            .offset((page - 1) * size)
            .limit(size)
        )
        return YouTubeIntakeListResponse(
            total=total,
            page=page,
            size=size,
            items=[serialize_youtube_intake_item(item) for item in result.all()],
        )

    async def create_item(
        self,
        body: YouTubeIntakeItemCreateRequest,
    ) -> YouTubeIntakeItemResponse:
        item = YouTubeIntakeItem(**_payload_from_create(body))
        self.db.add(item)
        try:
            await self.db.commit()
        except IntegrityError as exc:
            await self.db.rollback()
            raise ValueError("A YouTube intake record with this video ID already exists.") from exc
        await self.db.refresh(item)
        return serialize_youtube_intake_item(item)

    async def update_item(
        self,
        item_id: int,
        body: YouTubeIntakeItemUpdateRequest,
    ) -> YouTubeIntakeItemResponse | None:
        item = await self.db.get(YouTubeIntakeItem, item_id)
        if item is None:
            return None

        update_data = body.model_dump(exclude_unset=True)
        if "youtube_video_id" in update_data:
            update_data["youtube_video_id"] = _require_text(
                "youtube_video_id",
                update_data["youtube_video_id"],
            )
        if "url" in update_data:
            update_data["url"] = _validate_youtube_url(update_data["url"])
        if "title" in update_data:
            update_data["title"] = _require_text("title", update_data["title"])
        for field_name in ("description", "channel_name", "playlist_id", "playlist_title"):
            if field_name in update_data:
                update_data[field_name] = _clean_text(update_data[field_name])
        if "source_url" in update_data:
            update_data["source_url"] = _validate_http_url("source_url", update_data["source_url"])

        for key, value in update_data.items():
            setattr(item, key, value)

        try:
            await self.db.commit()
        except IntegrityError as exc:
            await self.db.rollback()
            raise ValueError("A YouTube intake record with this video ID already exists.") from exc
        await self.db.refresh(item)
        return serialize_youtube_intake_item(item)

    async def delete_item(self, item_id: int) -> bool:
        item = await self.db.get(YouTubeIntakeItem, item_id)
        if item is None:
            return False
        await self.db.delete(item)
        await self.db.commit()
        return True
