from __future__ import annotations

from datetime import date, datetime, timezone
from types import SimpleNamespace

import pytest

from app.models.youtube_intake import YouTubeIntakeItem
from app.services.youtube_intake import (
    ExtractedYouTubeVideo,
    _fill_missing_item_metadata,
    _normalize_youtube_source_url,
    _parse_upload_date,
    _parse_timestamp,
    _validate_youtube_url,
    serialize_youtube_intake_item,
)


def test_youtube_intake_model_has_expected_table_name() -> None:
    assert YouTubeIntakeItem.__tablename__ == "tp_youtube_intake_items"
    assert "youtube_video_id" in YouTubeIntakeItem.__table__.columns
    assert "use_in_platform" in YouTubeIntakeItem.__table__.columns


def test_validate_youtube_url_accepts_video_and_playlist_urls() -> None:
    assert _validate_youtube_url("https://www.youtube.com/watch?v=wNCOdyiJ_bE")
    assert _validate_youtube_url("https://www.youtube.com/playlist?list=PL123")
    assert _validate_youtube_url("https://youtu.be/wNCOdyiJ_bE")
    assert _validate_youtube_url("https://www.youtube.com/@soydaily0529")


def test_validate_youtube_url_rejects_non_youtube_urls() -> None:
    with pytest.raises(ValueError):
        _validate_youtube_url("https://example.com/watch?v=wNCOdyiJ_bE")


def test_normalize_youtube_source_url_targets_channel_videos_tab() -> None:
    assert _normalize_youtube_source_url("https://www.youtube.com/@soydaily0529") == (
        "https://www.youtube.com/@soydaily0529/videos"
    )
    assert _normalize_youtube_source_url("https://www.youtube.com/@soydaily0529/videos") == (
        "https://www.youtube.com/@soydaily0529/videos"
    )


def test_parse_upload_date_supports_yt_dlp_format() -> None:
    assert _parse_upload_date("20260519") == date(2026, 5, 19)
    assert _parse_upload_date("2026-05-19") == date(2026, 5, 19)
    assert _parse_upload_date("bad") is None


def test_parse_timestamp_supports_yt_dlp_timestamp() -> None:
    assert _parse_timestamp(1752490832) == date(2025, 7, 14)
    assert _parse_timestamp("bad") is None


def test_fill_missing_item_metadata_backfills_duplicate_rows() -> None:
    item = SimpleNamespace(
        description=None,
        channel_name=None,
        publish_date=None,
        playlist_id=None,
        playlist_title=None,
    )
    video = ExtractedYouTubeVideo(
        youtube_video_id="wNCOdyiJ_bE",
        url="https://www.youtube.com/watch?v=wNCOdyiJ_bE",
        title="Walkthrough",
        description="A full description",
        channel_name="Travel Channel",
        publish_date=date(2026, 5, 1),
        playlist_id="PL123",
        playlist_title="Best Trips",
        source_url="https://www.youtube.com/playlist?list=PL123",
    )

    assert _fill_missing_item_metadata(item, video) is True
    assert item.description == "A full description"
    assert item.publish_date == date(2026, 5, 1)


def test_serialize_youtube_intake_item() -> None:
    now = datetime(2026, 5, 19, tzinfo=timezone.utc)
    item = SimpleNamespace(
        id=1,
        youtube_video_id="wNCOdyiJ_bE",
        url="https://www.youtube.com/watch?v=wNCOdyiJ_bE",
        title="Walkthrough",
        description="A long description",
        channel_name="Travel Channel",
        publish_date=date(2026, 5, 1),
        playlist_id="PL123",
        playlist_title="Best Trips",
        source_url="https://www.youtube.com/playlist?list=PL123",
        use_in_platform=True,
        created_at=now,
        updated_at=now,
    )

    response = serialize_youtube_intake_item(item)

    assert response.id == 1
    assert response.youtube_video_id == "wNCOdyiJ_bE"
    assert response.use_in_platform is True
    assert response.playlist_title == "Best Trips"


def test_extracted_youtube_video_dataclass() -> None:
    video = ExtractedYouTubeVideo(
        youtube_video_id="wNCOdyiJ_bE",
        url="https://www.youtube.com/watch?v=wNCOdyiJ_bE",
        title="Walkthrough",
        description=None,
        channel_name=None,
        publish_date=None,
        playlist_id=None,
        playlist_title=None,
        source_url="https://www.youtube.com/watch?v=wNCOdyiJ_bE",
    )

    assert video.title == "Walkthrough"
