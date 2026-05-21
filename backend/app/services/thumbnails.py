from __future__ import annotations

import io
import mimetypes
import os
import urllib.request
import uuid

from google.cloud import storage
from PIL import Image, ImageOps

from app.core.config import settings


THUMBNAIL_ASPECT_RATIO = (4, 3)
THUMBNAIL_MOBILE_WIDTH = 640
THUMBNAIL_DESKTOP_WIDTH = 960
THUMBNAIL_QUALITY = 76


class ThumbnailStorageError(RuntimeError):
    """Raised when thumbnail download or upload fails."""


def build_youtube_thumbnail_url(youtube_video_id: str) -> str:
    return f"https://img.youtube.com/vi/{youtube_video_id}/hqdefault.jpg"


def build_variant_thumbnail_path(thumbnail_path: str, variant: str) -> str:
    base, _ext = os.path.splitext(thumbnail_path)
    return f"{base}-{variant}.jpg"


def build_public_thumbnail_url(
    thumbnail_path: str | None,
    youtube_video_id: str,
) -> str:
    if thumbnail_path:
        base_url = (
            settings.gcs_public_base_url.strip().rstrip("/")
            if settings.gcs_public_base_url.strip()
            else f"https://storage.googleapis.com/{settings.gcs_bucket_name.strip()}"
            if settings.gcs_bucket_name.strip()
            else ""
        )
        if base_url:
            return f"{base_url}/{thumbnail_path.lstrip('/')}"
    return build_youtube_thumbnail_url(youtube_video_id)


def build_responsive_thumbnail_urls(
    thumbnail_path: str | None,
    youtube_video_id: str,
) -> tuple[str, str]:
    if thumbnail_path:
        mobile_path = build_variant_thumbnail_path(thumbnail_path, "mobile")
        desktop_path = build_variant_thumbnail_path(thumbnail_path, "desktop")
        return (
            build_public_thumbnail_url(mobile_path, youtube_video_id),
            build_public_thumbnail_url(desktop_path, youtube_video_id),
        )

    youtube_url = build_youtube_thumbnail_url(youtube_video_id)
    return youtube_url, youtube_url


class ThumbnailStorage:
    def __init__(
        self,
        *,
        bucket_name: str | None = None,
        thumbnail_prefix: str | None = None,
        public_base_url: str | None = None,
        client: storage.Client | None = None,
        timeout: int = 15,
    ) -> None:
        self.bucket_name = (bucket_name or settings.gcs_bucket_name).strip()
        self.thumbnail_prefix = (
            thumbnail_prefix or settings.normalized_gcs_thumbnail_prefix
        ).strip("/ ")
        self.public_base_url = (public_base_url or settings.gcs_public_base_url).strip()
        self.timeout = timeout
        self._client = client

    @property
    def is_enabled(self) -> bool:
        return bool(self.bucket_name)

    def build_object_path(self, youtube_video_id: str) -> str:
        filename = f"{youtube_video_id}.jpg"
        if not self.thumbnail_prefix:
            return filename
        return f"{self.thumbnail_prefix}/{filename}"

    def build_public_url(self, thumbnail_path: str) -> str:
        base_url = self.public_base_url.rstrip("/")
        if not base_url:
            base_url = f"https://storage.googleapis.com/{self.bucket_name}"
        return f"{base_url}/{thumbnail_path.lstrip('/')}"

    def build_custom_object_path(self, filename: str | None) -> str:
        raw_name = filename or "thumbnail.jpg"
        base_prefix = self.thumbnail_prefix or "thumbnails"
        return f"{base_prefix}/custom/{uuid.uuid4().hex}.jpg"

    def _save_blob(self, object_path: str, data: bytes, content_type: str) -> None:
        blob = self._get_client().bucket(self.bucket_name).blob(object_path)
        blob.upload_from_string(data, content_type=content_type)

    def _download_blob(self, object_path: str) -> bytes:
        blob = self._get_client().bucket(self.bucket_name).blob(object_path)
        return blob.download_as_bytes(timeout=self.timeout)

    def _optimized_thumbnail_bytes(self, content: bytes, *, target_width: int) -> bytes:
        try:
            with Image.open(io.BytesIO(content)) as image:
                image = ImageOps.exif_transpose(image)

                if image.mode not in ("RGB", "L"):
                    background = Image.new("RGB", image.size, (255, 255, 255))
                    alpha = image.getchannel("A") if "A" in image.getbands() else None
                    background.paste(image, mask=alpha)
                    image = background
                elif image.mode == "L":
                    image = image.convert("RGB")

                width, height = image.size
                aspect_w, aspect_h = THUMBNAIL_ASPECT_RATIO
                target_ratio = aspect_w / aspect_h
                current_ratio = width / height if height else target_ratio

                if current_ratio > target_ratio:
                    crop_width = int(round(height * target_ratio))
                    left = max((width - crop_width) // 2, 0)
                    image = image.crop((left, 0, left + crop_width, height))
                elif current_ratio < target_ratio:
                    crop_height = int(round(width / target_ratio))
                    top = max((height - crop_height) // 2, 0)
                    image = image.crop((0, top, width, top + crop_height))

                resized_width = min(target_width, image.width)
                resized_height = max(int(round(resized_width / target_ratio)), 1)
                if image.width != resized_width:
                    image = image.resize(
                        (resized_width, resized_height),
                        Image.Resampling.LANCZOS,
                    )

                output = io.BytesIO()
                image.save(
                    output,
                    format="JPEG",
                    quality=THUMBNAIL_QUALITY,
                    optimize=True,
                    progressive=True,
                )
        except Exception as exc:
            raise ThumbnailStorageError("Unable to process thumbnail image") from exc

        return output.getvalue()

    def _get_client(self) -> storage.Client:
        if self._client is None:
            self._client = storage.Client()
        return self._client

    def upload_youtube_thumbnail(self, youtube_video_id: str) -> str:
        if not self.is_enabled:
            raise ThumbnailStorageError("GCS bucket is not configured")

        source_url = build_youtube_thumbnail_url(youtube_video_id)
        object_path = self.build_object_path(youtube_video_id)

        try:
            with urllib.request.urlopen(source_url, timeout=self.timeout) as response:
                data = response.read()
                content_type = response.headers.get_content_type()
        except Exception as exc:  # pragma: no cover - network path varies
            raise ThumbnailStorageError(
                f"Unable to fetch thumbnail for video '{youtube_video_id}'"
            ) from exc

        if not data:
            raise ThumbnailStorageError(f"Thumbnail source returned no data for '{youtube_video_id}'")

        blob = self._get_client().bucket(self.bucket_name).blob(object_path)
        try:
            blob.upload_from_string(
                data,
                content_type=content_type or mimetypes.guess_type(object_path)[0] or "image/jpeg",
            )
        except Exception as exc:  # pragma: no cover - cloud provider behavior varies
            raise ThumbnailStorageError(
                f"Unable to upload thumbnail for video '{youtube_video_id}'"
            ) from exc
        return object_path

    def upload_custom_thumbnail(
        self,
        *,
        content: bytes,
        filename: str | None,
        content_type: str | None,
    ) -> str:
        if not self.is_enabled:
            raise ThumbnailStorageError("GCS bucket is not configured")
        if not content:
            raise ThumbnailStorageError("Thumbnail upload was empty")

        object_path = self.build_custom_object_path(filename)
        mobile_bytes = self._optimized_thumbnail_bytes(
            content,
            target_width=THUMBNAIL_MOBILE_WIDTH,
        )
        desktop_bytes = self._optimized_thumbnail_bytes(
            content,
            target_width=THUMBNAIL_DESKTOP_WIDTH,
        )

        try:
            self._save_blob(
                build_variant_thumbnail_path(object_path, "mobile"),
                mobile_bytes,
                "image/jpeg",
            )
            self._save_blob(
                build_variant_thumbnail_path(object_path, "desktop"),
                desktop_bytes,
                "image/jpeg",
            )
        except Exception as exc:  # pragma: no cover - cloud provider behavior varies
            raise ThumbnailStorageError("Unable to upload custom thumbnail") from exc
        return object_path

    def regenerate_custom_thumbnail_variants(self, object_path: str) -> tuple[str, str]:
        if not self.is_enabled:
            raise ThumbnailStorageError("GCS bucket is not configured")
        if not object_path:
            raise ThumbnailStorageError("Custom thumbnail path is required")

        try:
            original_bytes = self._download_blob(object_path)
        except Exception as exc:  # pragma: no cover - cloud provider behavior varies
            raise ThumbnailStorageError("Unable to download custom thumbnail") from exc

        mobile_bytes = self._optimized_thumbnail_bytes(
            original_bytes,
            target_width=THUMBNAIL_MOBILE_WIDTH,
        )
        desktop_bytes = self._optimized_thumbnail_bytes(
            original_bytes,
            target_width=THUMBNAIL_DESKTOP_WIDTH,
        )

        mobile_path = build_variant_thumbnail_path(object_path, "mobile")
        desktop_path = build_variant_thumbnail_path(object_path, "desktop")

        try:
            self._save_blob(mobile_path, mobile_bytes, "image/jpeg")
            self._save_blob(desktop_path, desktop_bytes, "image/jpeg")
        except Exception as exc:  # pragma: no cover - cloud provider behavior varies
            raise ThumbnailStorageError("Unable to upload custom thumbnail variants") from exc

        return mobile_path, desktop_path

    def delete_object(self, object_path: str) -> None:
        """Delete a blob from GCS. Silently ignores if not found."""
        if not self.is_enabled or not object_path:
            return
        try:
            bucket = self._get_client().bucket(self.bucket_name)
            for path in (
                object_path,
                build_variant_thumbnail_path(object_path, "mobile"),
                build_variant_thumbnail_path(object_path, "desktop"),
            ):
                blob = bucket.blob(path)
                blob.delete(timeout=self.timeout)
        except Exception:  # pragma: no cover - best effort cleanup
            pass
