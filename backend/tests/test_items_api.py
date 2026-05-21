from fastapi.testclient import TestClient

from app.api.dependencies import get_travel_item_service
from app.main import app
from app.schemas.filters import CategoryFilterOption, FilterMetadataResponse
from app.schemas.items import FavoriteStatusResponse, ItemListResponse, TravelItemResponse


class FakeTravelItemService:
    def __init__(self) -> None:
        self.favorite_calls: list[tuple[int, bool]] = []

    async def list_items(
        self,
        *,
        q: str | None,
        categories: list[str] | None,
        category: str | None,
        shop: str | None,
        continent: str | None,
        country: str | None,
        region: str | None,
        district: str | None,
        page: int,
        size: int,
    ) -> ItemListResponse:
        assert q == "crab"
        assert categories == ["food-dining", "beauty-wellness"]
        assert category == "food-dining"
        assert shop == "花蟹世界"
        assert continent == "asia"
        assert country == "japan"
        assert region == "kanto"
        assert district == "ginza"
        return ItemListResponse(
            total=1,
            page=page,
            size=size,
            items=[
                TravelItemResponse(
                    id=1,
                    name="醬油蟹醬 (Ganjang Gejang)",
                    category_raw="美食料理",
                    category_normalized="food-dining",
                    price="約 30,000 - 50,000 韓元",
                    remark="被譽為偷飯賊。",
                    shop_name="花蟹世界 (Kkotge Segye)",
                    source="一隻阿圓推薦第一餐",
                    ytlink="https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=312s",
                    thumbnail_url="https://storage.googleapis.com/travelpanel-thumbnails/thumbnails/wNCOdyiJ_bE.jpg",
                    youtube_channel_name="Travel Channel",
                    youtube_title="Paris Walkthrough",
                    script="Opening line\nSecond line",
                    catchtable_url="https://www.catchtable.net/demo",
                    google_map_pin_url="https://maps.google.com/?q=demo",
                    naver_map_pin_url="https://map.naver.com/demo",
                    local_shop_name="꽃게세계",
                    continent="asia",
                    country="japan",
                    region="kanto",
                    district="ginza",
                )
            ],
        )

    async def get_item(self, item_id: int) -> TravelItemResponse | None:
        if item_id == 1:
            return TravelItemResponse(
                id=1,
                name="醬油蟹醬 (Ganjang Gejang)",
                category_raw="美食料理",
                category_normalized="food-dining",
                price="約 30,000 - 50,000 韓元",
                remark="被譽為偷飯賊。",
                shop_name="花蟹世界 (Kkotge Segye)",
                source="一隻阿圓推薦第一餐",
                ytlink="https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=312s",
                thumbnail_url="https://storage.googleapis.com/travelpanel-thumbnails/thumbnails/wNCOdyiJ_bE.jpg",
                youtube_channel_name="Travel Channel",
                youtube_title="Paris Walkthrough",
                script="Opening line\nSecond line",
                catchtable_url="https://www.catchtable.net/demo",
                google_map_pin_url="https://maps.google.com/?q=demo",
                naver_map_pin_url="https://map.naver.com/demo",
                local_shop_name="꽃게세계",
                continent="asia",
                country="japan",
                region="kanto",
                district="ginza",
            )
        return None

    async def get_filters(self) -> FilterMetadataResponse:
        return FilterMetadataResponse(
            categories=[
                CategoryFilterOption(
                    slug="food-dining",
                    label="Food & Dining",
                    label_zh_hant="美食餐飲",
                    count=12,
                )
            ]
        )

    async def set_favorite(
        self,
        item_id: int,
        *,
        is_favorited: bool,
    ) -> FavoriteStatusResponse | None:
        self.favorite_calls.append((item_id, is_favorited))
        if item_id == 1:
            return FavoriteStatusResponse(status="success", is_favorited=is_favorited)
        return None


_fake_service = FakeTravelItemService()


def _override_service() -> FakeTravelItemService:
    return _fake_service


def _build_client() -> TestClient:
    app.dependency_overrides[get_travel_item_service] = _override_service
    return TestClient(app)


def test_list_items_endpoint() -> None:
    client = _build_client()

    response = client.get(
        "/api/items",
        params={
            "q": "crab",
            "categories": ["food-dining", "beauty-wellness"],
            "category": "food-dining",
            "shop": "花蟹世界",
            "continent": "asia",
            "country": "japan",
            "region": "kanto",
            "district": "ginza",
            "page": 1,
            "size": 20,
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] == 1
    assert payload["items"][0]["thumbnail_url"].endswith("/thumbnails/wNCOdyiJ_bE.jpg")
    assert payload["items"][0]["youtube_channel_name"] == "Travel Channel"
    assert payload["items"][0]["youtube_title"] == "Paris Walkthrough"
    assert payload["items"][0]["script"] == "Opening line\nSecond line"
    assert payload["items"][0]["local_shop_name"] == "꽃게세계"

    app.dependency_overrides.clear()


def test_get_item_endpoint_returns_404_when_missing() -> None:
    client = _build_client()

    response = client.get("/api/items/999")

    assert response.status_code == 404
    assert response.json() == {"detail": "Item not found"}

    app.dependency_overrides.clear()


def test_get_filters_endpoint() -> None:
    client = _build_client()

    response = client.get("/api/filters")

    assert response.status_code == 200
    assert response.json() == {
        "categories": [
            {
                "slug": "food-dining",
                "label": "Food & Dining",
                "label_zh_hant": "美食餐飲",
                "count": 12,
            }
        ],
        "continents": [],
        "countries": [],
        "regions": [],
        "districts": [],
    }

    app.dependency_overrides.clear()


def test_get_item_endpoint_returns_item() -> None:
    client = _build_client()

    response = client.get("/api/items/1")

    assert response.status_code == 200
    assert response.json()["id"] == 1
    assert response.json()["country"] == "japan"
    assert response.json()["youtube_title"] == "Paris Walkthrough"

    app.dependency_overrides.clear()


def test_public_item_page_includes_og_metadata() -> None:
    client = _build_client()

    response = client.get("/items/1")

    assert response.status_code == 200
    assert '<meta property="og:title" content="醬油蟹醬 (Ganjang Gejang)" />' in response.text
    assert '<meta property="og:description" content="被譽為偷飯賊。" />' in response.text
    assert '<meta property="og:url" content="http://testserver/items/1" />' in response.text
    assert '<meta name="twitter:card" content="summary_large_image" />' in response.text

    app.dependency_overrides.clear()


def test_public_item_page_returns_404_when_missing() -> None:
    client = _build_client()

    response = client.get("/items/999")

    assert response.status_code == 404
    assert response.json() == {"detail": "Item not found"}

    app.dependency_overrides.clear()


def test_add_favorite_endpoint() -> None:
    client = _build_client()
    _fake_service.favorite_calls.clear()

    response = client.post("/api/items/1/favorite")

    assert response.status_code == 200
    assert response.json() == {"status": "success", "is_favorited": True}
    assert _fake_service.favorite_calls == [(1, True)]

    app.dependency_overrides.clear()


def test_remove_favorite_endpoint_returns_404_when_missing() -> None:
    client = _build_client()
    _fake_service.favorite_calls.clear()

    response = client.delete("/api/items/999/favorite")

    assert response.status_code == 404
    assert response.json() == {"detail": "Item not found"}
    assert _fake_service.favorite_calls == [(999, False)]

    app.dependency_overrides.clear()
