from __future__ import annotations

from datetime import date

import pytest

from app.services.admin_items import _clean_optional_text, _normalize_item_fields, _validate_optional_url


def test_clean_optional_text_trims_and_nulls_blank() -> None:
    assert _clean_optional_text("  hello  ") == "hello"
    assert _clean_optional_text("   ") is None
    assert _clean_optional_text(None) is None


def test_validate_optional_url_accepts_http_and_https() -> None:
    assert _validate_optional_url("google_map_pin_url", "https://maps.google.com/?q=test") == (
        "https://maps.google.com/?q=test"
    )
    assert _validate_optional_url("catchtable_url", "http://example.com/demo") == (
        "http://example.com/demo"
    )


def test_validate_optional_url_rejects_invalid_scheme() -> None:
    with pytest.raises(ValueError):
        _validate_optional_url("naver_map_pin_url", "ftp://map.naver.com/demo")


def test_normalize_item_fields_trims_supported_fields() -> None:
    payload = _normalize_item_fields(
        {
            "youtube_channel_name": "  Travel Channel  ",
            "youtube_title": "  Paris Walkthrough  ",
            "script": "  Opening line\nSecond line  ",
            "local_shop_name": "  꽃게세계  ",
            "location_summary": "  Seoul  ",
            "catchtable_url": "https://www.catchtable.net/demo",
            "google_map_pin_url": "https://maps.google.com/?q=demo",
            "naver_map_pin_url": "https://map.naver.com/demo",
            "youtube_publish_date": date(2026, 4, 24),
        }
    )

    assert payload["youtube_channel_name"] == "Travel Channel"
    assert payload["youtube_title"] == "Paris Walkthrough"
    assert payload["script"] == "Opening line\nSecond line"
    assert payload["local_shop_name"] == "꽃게세계"
    assert payload["location_summary"] == "Seoul"
    assert payload["youtube_publish_date"] == date(2026, 4, 24)
