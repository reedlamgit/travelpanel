from __future__ import annotations

import io
from types import SimpleNamespace

import pytest
from PIL import Image

from app.services.thumbnails import (
    ThumbnailStorage,
    ThumbnailStorageError,
    build_public_thumbnail_url,
    build_responsive_thumbnail_urls,
    build_variant_thumbnail_path,
)


class _FakeBlob:
    def __init__(self, download_bytes: bytes | None = None) -> None:
        self.calls: list[tuple[bytes, str]] = []
        self.deleted = False
        self.download_bytes = download_bytes or b""

    def upload_from_string(self, data: bytes, content_type: str) -> None:
        self.calls.append((data, content_type))

    def delete(self, timeout: int | None = None) -> None:
        self.deleted = True

    def download_as_bytes(self, timeout: int | None = None) -> bytes:
        return self.download_bytes


class _FakeBucket:
    def __init__(self) -> None:
        self.blobs: dict[str, _FakeBlob] = {}
        self.requested_paths: list[str] = []

    def blob(self, path: str) -> _FakeBlob:
        self.requested_paths.append(path)
        return self.blobs.setdefault(path, _FakeBlob())


class _FakeClient:
    def __init__(self, bucket: _FakeBucket) -> None:
        self.bucket_instance = bucket
        self.bucket_name: str | None = None

    def bucket(self, name: str) -> _FakeBucket:
        self.bucket_name = name
        return self.bucket_instance


class _FakeResponse:
    def __init__(self, data: bytes, content_type: str = "image/jpeg") -> None:
        self._data = data
        self.headers = SimpleNamespace(get_content_type=lambda: content_type)

    def read(self) -> bytes:
        return self._data

    def __enter__(self) -> "_FakeResponse":
        return self

    def __exit__(self, exc_type, exc, tb) -> None:
        return None


def test_build_object_path() -> None:
    storage = ThumbnailStorage(bucket_name="travelpanel-thumbnails", thumbnail_prefix="thumbnails")
    assert storage.build_object_path("wNCOdyiJ_bE") == "thumbnails/wNCOdyiJ_bE.jpg"


def test_build_public_thumbnail_url_uses_bucket_url(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("app.services.thumbnails.settings.gcs_bucket_name", "travelpanel-thumbnails")
    assert (
        build_public_thumbnail_url("thumbnails/wNCOdyiJ_bE.jpg", "ignored")
        == "https://storage.googleapis.com/travelpanel-thumbnails/thumbnails/wNCOdyiJ_bE.jpg"
    )


def test_upload_youtube_thumbnail_uploads_to_bucket(monkeypatch: pytest.MonkeyPatch) -> None:
    fake_bucket = _FakeBucket()
    fake_client = _FakeClient(fake_bucket)
    storage = ThumbnailStorage(
        bucket_name="travelpanel-thumbnails",
        thumbnail_prefix="thumbnails",
        client=fake_client,
    )

    monkeypatch.setattr(
        "app.services.thumbnails.urllib.request.urlopen",
        lambda *args, **kwargs: _FakeResponse(b"thumbnail-bytes"),
    )

    object_path = storage.upload_youtube_thumbnail("wNCOdyiJ_bE")

    assert object_path == "thumbnails/wNCOdyiJ_bE.jpg"
    assert fake_client.bucket_name == "travelpanel-thumbnails"
    assert fake_bucket.requested_paths[-1] == "thumbnails/wNCOdyiJ_bE.jpg"
    assert fake_bucket.blobs["thumbnails/wNCOdyiJ_bE.jpg"].calls == [(b"thumbnail-bytes", "image/jpeg")]


def test_upload_youtube_thumbnail_raises_when_source_fetch_fails(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    storage = ThumbnailStorage(bucket_name="travelpanel-thumbnails")

    def _raise(*args, **kwargs):
        raise OSError("boom")

    monkeypatch.setattr("app.services.thumbnails.urllib.request.urlopen", _raise)

    with pytest.raises(ThumbnailStorageError, match="Unable to fetch thumbnail"):
        storage.upload_youtube_thumbnail("wNCOdyiJ_bE")


def test_build_variant_thumbnail_path() -> None:
    assert (
        build_variant_thumbnail_path("thumbnails/custom/example.jpg", "mobile")
        == "thumbnails/custom/example-mobile.jpg"
    )


def test_build_responsive_thumbnail_urls_for_custom_path(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("app.services.thumbnails.settings.gcs_bucket_name", "travelpanel-thumbnails")
    mobile_url, desktop_url = build_responsive_thumbnail_urls(
        "thumbnails/custom/example.jpg",
        "ignored",
    )

    assert mobile_url.endswith("/thumbnails/custom/example-mobile.jpg")
    assert desktop_url.endswith("/thumbnails/custom/example-desktop.jpg")


def test_upload_custom_thumbnail_creates_mobile_and_desktop_variants() -> None:
    fake_bucket = _FakeBucket()
    fake_client = _FakeClient(fake_bucket)
    storage = ThumbnailStorage(
        bucket_name="travelpanel-thumbnails",
        thumbnail_prefix="thumbnails",
        client=fake_client,
    )

    source = io.BytesIO()
    Image.new("RGB", (2400, 1800), "#88c0d0").save(source, format="JPEG", quality=95)

    object_path = storage.upload_custom_thumbnail(
        content=source.getvalue(),
        filename="sample.png",
        content_type="image/png",
    )

    mobile_path = build_variant_thumbnail_path(object_path, "mobile")
    desktop_path = build_variant_thumbnail_path(object_path, "desktop")

    assert object_path.startswith("thumbnails/custom/")
    assert object_path.endswith(".jpg")
    assert mobile_path in fake_bucket.blobs
    assert desktop_path in fake_bucket.blobs

    mobile_bytes, mobile_type = fake_bucket.blobs[mobile_path].calls[0]
    desktop_bytes, desktop_type = fake_bucket.blobs[desktop_path].calls[0]

    assert mobile_type == "image/jpeg"
    assert desktop_type == "image/jpeg"

    with Image.open(io.BytesIO(mobile_bytes)) as mobile_image:
        assert mobile_image.width == 640
        assert mobile_image.height == 480

    with Image.open(io.BytesIO(desktop_bytes)) as desktop_image:
        assert desktop_image.width == 960
        assert desktop_image.height == 720


def test_regenerate_custom_thumbnail_variants_uses_existing_original() -> None:
    fake_bucket = _FakeBucket()
    fake_client = _FakeClient(fake_bucket)
    storage = ThumbnailStorage(
        bucket_name="travelpanel-thumbnails",
        thumbnail_prefix="thumbnails",
        client=fake_client,
    )

    source = io.BytesIO()
    Image.new("RGB", (1800, 1400), "#d08770").save(source, format="JPEG", quality=95)
    original_path = "thumbnails/custom/existing.jpg"
    fake_bucket.blobs[original_path] = _FakeBlob(download_bytes=source.getvalue())

    mobile_path, desktop_path = storage.regenerate_custom_thumbnail_variants(original_path)

    assert mobile_path == "thumbnails/custom/existing-mobile.jpg"
    assert desktop_path == "thumbnails/custom/existing-desktop.jpg"
    assert mobile_path in fake_bucket.blobs
    assert desktop_path in fake_bucket.blobs

    mobile_bytes, _mobile_type = fake_bucket.blobs[mobile_path].calls[0]
    desktop_bytes, _desktop_type = fake_bucket.blobs[desktop_path].calls[0]

    with Image.open(io.BytesIO(mobile_bytes)) as mobile_image:
        assert mobile_image.width == 640
        assert mobile_image.height == 480

    with Image.open(io.BytesIO(desktop_bytes)) as desktop_image:
        assert desktop_image.width == 960
        assert desktop_image.height == 720
