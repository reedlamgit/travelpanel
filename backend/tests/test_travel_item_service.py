from types import SimpleNamespace

from app.services.thumbnails import build_responsive_thumbnail_urls
from app.services.travel_items import build_thumbnail_url, serialize_travel_item


def test_build_thumbnail_url() -> None:
    assert (
        build_thumbnail_url("wNCOdyiJ_bE")
        == "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg"
    )


def test_serialize_travel_item() -> None:
    item = SimpleNamespace(
        id=1,
        name="醬油蟹醬 (Ganjang Gejang)",
        category_raw="美食料理",
        category_normalized="food-dining",
        price="約 30,000 - 50,000 韓元",
        remark="被譽為偷飯賊。",
        shop_name="花蟹世界 (Kkotge Segye)",
        source="一隻阿圓推薦第一餐",
        ytlink="https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=312s",
        youtube_video_id="wNCOdyiJ_bE",
        thumbnail_path=None,
        custom_thumbnail_path=None,
        youtube_channel_name="Travel Channel",
        youtube_title="Paris Walkthrough",
        youtube_publish_date=None,
        script="Opening line\nSecond line",
        catchtable_url="https://www.catchtable.net/demo",
        google_map_pin_url="https://maps.google.com/?q=demo",
        naver_map_pin_url="https://map.naver.com/demo",
        local_shop_name="꽃게세계",
        rating=None,
        location_summary=None,
        continent=None,
        country=None,
        region=None,
        district=None,
        is_favorited=False,
    )

    response = serialize_travel_item(item)

    assert response.id == 1
    assert response.category_normalized == "food-dining"
    assert response.thumbnail_url.endswith("/wNCOdyiJ_bE/hqdefault.jpg")
    assert response.thumbnail_mobile_url.endswith("/wNCOdyiJ_bE/hqdefault.jpg")
    assert response.thumbnail_desktop_url.endswith("/wNCOdyiJ_bE/hqdefault.jpg")
    assert response.youtube_channel_name == "Travel Channel"
    assert response.youtube_title == "Paris Walkthrough"
    assert response.script == "Opening line\nSecond line"
    assert response.catchtable_url == "https://www.catchtable.net/demo"
    assert response.google_map_pin_url == "https://maps.google.com/?q=demo"
    assert response.naver_map_pin_url == "https://map.naver.com/demo"
    assert response.local_shop_name == "꽃게세계"
    assert response.rating == "NA"
    assert response.location_summary == "NA"
    assert response.country == "NA"
    assert response.is_favorited is False


def test_serialize_travel_item_prefers_custom_thumbnail_path(monkeypatch) -> None:
    monkeypatch.setattr(
        "app.services.thumbnails.settings.gcs_bucket_name",
        "travelpanel-thumbnails",
    )

    item = SimpleNamespace(
        id=2,
        name="Stored Thumbnail Item",
        category_raw="美食料理",
        category_normalized="food-dining",
        price="",
        remark="",
        shop_name="",
        source="",
        ytlink="https://www.youtube.com/watch?v=wNCOdyiJ_bE",
        youtube_video_id="wNCOdyiJ_bE",
        thumbnail_path="thumbnails/wNCOdyiJ_bE.jpg",
        custom_thumbnail_path="thumbnails/custom/custom-thumb.jpg",
        youtube_channel_name=None,
        youtube_title=None,
        youtube_publish_date=None,
        script=None,
        catchtable_url=None,
        google_map_pin_url=None,
        naver_map_pin_url=None,
        local_shop_name=None,
        rating=None,
        location_summary=None,
        continent=None,
        country=None,
        region=None,
        district=None,
        is_favorited=False,
    )

    response = serialize_travel_item(item)

    expected_mobile_url, expected_desktop_url = build_responsive_thumbnail_urls(
        "thumbnails/custom/custom-thumb.jpg",
        "wNCOdyiJ_bE",
    )

    assert response.thumbnail_url == expected_desktop_url
    assert response.thumbnail_mobile_url == expected_mobile_url
    assert response.thumbnail_desktop_url == expected_desktop_url
    assert response.custom_thumbnail_url == expected_desktop_url
    assert response.has_custom_thumbnail is True


def test_serialize_travel_item_uses_generated_thumbnail_when_no_custom(monkeypatch) -> None:
    monkeypatch.setattr(
        "app.services.thumbnails.settings.gcs_bucket_name",
        "travelpanel-thumbnails",
    )

    item = SimpleNamespace(
        id=3,
        name="Generated Thumbnail Item",
        category_raw="美食料理",
        category_normalized="food-dining",
        price="",
        remark="",
        shop_name="",
        source="",
        ytlink="https://www.youtube.com/watch?v=wNCOdyiJ_bE",
        youtube_video_id="wNCOdyiJ_bE",
        thumbnail_path="thumbnails/wNCOdyiJ_bE.jpg",
        custom_thumbnail_path=None,
        youtube_channel_name=None,
        youtube_title=None,
        youtube_publish_date=None,
        script=None,
        catchtable_url=None,
        google_map_pin_url=None,
        naver_map_pin_url=None,
        local_shop_name=None,
        rating=None,
        location_summary=None,
        continent=None,
        country=None,
        region=None,
        district=None,
        is_favorited=False,
    )

    response = serialize_travel_item(item)

    expected_mobile_url, expected_desktop_url = build_responsive_thumbnail_urls(
        "thumbnails/wNCOdyiJ_bE.jpg",
        "wNCOdyiJ_bE",
    )

    assert response.thumbnail_url == expected_desktop_url
    assert response.thumbnail_mobile_url == expected_mobile_url
    assert response.thumbnail_desktop_url == expected_desktop_url
    assert response.custom_thumbnail_url is None
    assert response.has_custom_thumbnail is False
