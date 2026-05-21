from __future__ import annotations

from datetime import date, datetime, timezone

from fastapi.testclient import TestClient

from app.api.dependencies import get_current_admin, get_youtube_intake_service
from app.main import app
from app.schemas.youtube_intake import (
    YouTubeIntakeImportResponse,
    YouTubeIntakeItemResponse,
    YouTubeIntakeListResponse,
)


def _item(item_id: int = 1, *, use_in_platform: bool = False) -> YouTubeIntakeItemResponse:
    now = datetime(2026, 5, 19, tzinfo=timezone.utc)
    return YouTubeIntakeItemResponse(
        id=item_id,
        youtube_video_id=f"video{item_id:06d}",
        url=f"https://www.youtube.com/watch?v=video{item_id:06d}",
        title=f"Video {item_id}",
        description="Fetched description",
        channel_name="Travel Channel",
        publish_date=date(2026, 5, 1),
        playlist_id="PL123",
        playlist_title="Trip Playlist",
        source_url="https://www.youtube.com/playlist?list=PL123",
        use_in_platform=use_in_platform,
        created_at=now,
        updated_at=now,
    )


class FakeYouTubeIntakeService:
    async def import_url(self, url: str, *, max_results: int = 50) -> YouTubeIntakeImportResponse:
        assert url == "https://www.youtube.com/playlist?list=PL123"
        assert max_results == 25
        return YouTubeIntakeImportResponse(
            imported_count=1,
            skipped_count=1,
            error_count=0,
            errors=[],
            items=[_item(1)],
            skipped_items=[_item(2)],
        )

    async def list_items(
        self,
        *,
        q: str | None,
        use_in_platform: bool | None,
        page: int,
        size: int,
    ) -> YouTubeIntakeListResponse:
        assert q == "trip"
        assert use_in_platform is True
        return YouTubeIntakeListResponse(
            total=1,
            page=page,
            size=size,
            items=[_item(1, use_in_platform=True)],
        )

    async def create_item(self, body):
        assert body.title == "Manual Video"
        return _item(3)

    async def update_item(self, item_id: int, body):
        assert item_id == 1
        assert body.use_in_platform is True
        return _item(1, use_in_platform=True)

    async def delete_item(self, item_id: int) -> bool:
        return item_id == 1


def _override_admin():
    return object()


def _override_service() -> FakeYouTubeIntakeService:
    return FakeYouTubeIntakeService()


def _build_client() -> TestClient:
    app.dependency_overrides[get_current_admin] = _override_admin
    app.dependency_overrides[get_youtube_intake_service] = _override_service
    return TestClient(app)


def test_import_youtube_intake_endpoint() -> None:
    client = _build_client()

    response = client.post(
        "/api/admin/youtube-intake/import",
        json={"url": "https://www.youtube.com/playlist?list=PL123", "max_results": 25},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["imported_count"] == 1
    assert payload["skipped_count"] == 1
    assert payload["items"][0]["title"] == "Video 1"
    app.dependency_overrides.clear()


def test_list_youtube_intake_endpoint() -> None:
    client = _build_client()

    response = client.get(
        "/api/admin/youtube-intake/items",
        params={"q": "trip", "use_in_platform": "true", "page": 2, "size": 10},
    )

    assert response.status_code == 200
    assert response.json()["items"][0]["use_in_platform"] is True
    assert response.json()["page"] == 2
    app.dependency_overrides.clear()


def test_update_youtube_intake_endpoint() -> None:
    client = _build_client()

    response = client.put("/api/admin/youtube-intake/items/1", json={"use_in_platform": True})

    assert response.status_code == 200
    assert response.json()["use_in_platform"] is True
    app.dependency_overrides.clear()


def test_delete_youtube_intake_endpoint() -> None:
    client = _build_client()

    response = client.delete("/api/admin/youtube-intake/items/1")

    assert response.status_code == 204
    app.dependency_overrides.clear()


def test_youtube_intake_requires_auth() -> None:
    app.dependency_overrides.clear()
    client = TestClient(app)

    response = client.get("/api/admin/youtube-intake/items")

    assert response.status_code == 401
