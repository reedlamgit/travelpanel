from __future__ import annotations

import logging

from sqlalchemy import Select, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.logging import log_timing
from app.importers.travel_items import load_category_normalization
from app.models.category import Category
from app.models.travel_item import TravelItem
from app.schemas.filters import CategoryFilterOption, FilterMetadataResponse, GeoFilterOption
from app.schemas.items import ItemListResponse, TravelItemResponse
from app.services.thumbnails import (
    build_public_thumbnail_url,
    build_responsive_thumbnail_urls,
    build_youtube_thumbnail_url,
)

_NA = "NA"
logger = logging.getLogger(__name__)


def build_thumbnail_url(youtube_video_id: str) -> str:
    return build_youtube_thumbnail_url(youtube_video_id)


def _na(value: str | None) -> str:
    """Return value or 'NA' sentinel for nullable string columns."""
    return value if value is not None else _NA


def serialize_travel_item(item: TravelItem) -> TravelItemResponse:
    thumbnail_source_path = item.custom_thumbnail_path or item.thumbnail_path
    thumbnail_mobile_url, thumbnail_desktop_url = build_responsive_thumbnail_urls(
        thumbnail_source_path,
        item.youtube_video_id,
    )
    custom_thumbnail_url = thumbnail_desktop_url if item.custom_thumbnail_path else None
    return TravelItemResponse(
        id=item.id,
        name=item.name,
        category_raw=item.category_raw,
        category_normalized=item.category_normalized,
        price=item.price,
        remark=item.remark,
        shop_name=item.shop_name,
        source=item.source,
        ytlink=item.ytlink,
        thumbnail_url=thumbnail_desktop_url,
        thumbnail_mobile_url=thumbnail_mobile_url,
        thumbnail_desktop_url=thumbnail_desktop_url,
        custom_thumbnail_url=custom_thumbnail_url,
        has_custom_thumbnail=bool(item.custom_thumbnail_path),
        youtube_channel_name=item.youtube_channel_name,
        youtube_title=item.youtube_title,
        youtube_publish_date=item.youtube_publish_date,
        script=item.script,
        catchtable_url=item.catchtable_url,
        google_map_pin_url=item.google_map_pin_url,
        naver_map_pin_url=item.naver_map_pin_url,
        local_shop_name=item.local_shop_name,
        # new v2 fields
        rating=str(item.rating) if item.rating is not None else _NA,
        location_summary=_na(item.location_summary),
        continent=_na(item.continent),
        country=_na(item.country),
        region=_na(item.region),
        district=_na(item.district),
        is_favorited=item.is_favorited,
    )


class TravelItemService:
    def __init__(self, db_session: AsyncSession) -> None:
        self.db_session = db_session

    async def _apply_category_filter(
        self,
        query: Select[tuple[TravelItem]],
        categories: list[str] | None,
        category: str | None,
    ) -> Select[tuple[TravelItem]]:
        normalized_categories = [value.strip() for value in categories or [] if value and value.strip()]
        if category and category.strip() and category.strip() not in normalized_categories:
            normalized_categories.append(category.strip())

        if not normalized_categories:
            return query

        category_rows = (
            await self.db_session.execute(select(Category).where(Category.slug.in_(normalized_categories)))
        ).scalars().all()
        raw_labels = [row.label for row in category_rows]
        normalized_only = [
            value for value in normalized_categories if value not in {row.slug for row in category_rows}
        ]

        predicates = []
        if raw_labels:
            predicates.append(TravelItem.category_raw.in_(raw_labels))
        if normalized_only:
            predicates.append(TravelItem.category_normalized.in_(normalized_only))

        if not predicates:
            return query

        return query.where(or_(*predicates))

    def _base_query(
        self,
        *,
        q: str | None,
        shop: str | None,
        continent: str | None = None,
        country: str | None = None,
        region: str | None = None,
        district: str | None = None,
    ) -> Select[tuple[TravelItem]]:
        query = select(TravelItem)

        if q:
            search_term = f"%{q.strip()}%"
            query = query.where(
                or_(
                    TravelItem.name.ilike(search_term),
                    TravelItem.shop_name.ilike(search_term),
                    TravelItem.remark.ilike(search_term),
                    TravelItem.source.ilike(search_term),
                )
            )

        if shop:
            shop_term = f"%{shop.strip()}%"
            query = query.where(TravelItem.shop_name.ilike(shop_term))

        if continent:
            query = query.where(TravelItem.continent == continent.strip())

        if country:
            query = query.where(TravelItem.country == country.strip())

        if region:
            query = query.where(TravelItem.region == region.strip())

        if district:
            query = query.where(TravelItem.district == district.strip())

        return query

    async def list_items(
        self,
        *,
        q: str | None,
        categories: list[str] | None,
        category: str | None,
        shop: str | None,
        continent: str | None = None,
        country: str | None = None,
        region: str | None = None,
        district: str | None = None,
        page: int,
        size: int,
    ) -> ItemListResponse:
        with log_timing(logger, "travel_items.list_items_timing"):
            base_query = self._base_query(
                q=q,
                shop=shop,
                continent=continent,
                country=country,
                region=region,
                district=district,
            )
            base_query = await self._apply_category_filter(base_query, categories, category)
            count_query = select(func.count()).select_from(base_query.subquery())
            total = await self.db_session.scalar(count_query)

            offset = (page - 1) * size
            query = base_query.order_by(TravelItem.id.asc()).offset(offset).limit(size)
            result = await self.db_session.scalars(query)
            items = [serialize_travel_item(item) for item in result.all()]

        logger.info(
            "travel_items.list_items_completed",
            extra={
                "outcome": "success",
                "fields": [
                    key
                    for key, value in {
                        "q": q,
                        "categories": ",".join(categories or []),
                        "category": category,
                        "shop": shop,
                        "continent": continent,
                        "country": country,
                        "region": region,
                        "district": district,
                    }.items()
                    if value
                ],
            },
        )

        return ItemListResponse(
            total=total or 0,
            page=page,
            size=size,
            items=items,
        )

    async def get_item(self, item_id: int) -> TravelItemResponse | None:
        item = await self.db_session.get(TravelItem, item_id)
        if item is None:
            logger.warning("travel_items.get_item_missing", extra={"item_id": item_id})
            return None
        logger.info("travel_items.get_item_completed", extra={"item_id": item_id, "outcome": "success"})
        return serialize_travel_item(item)

    async def set_favorite(self, item_id: int, *, is_favorited: bool) -> TravelItem | None:
        item = await self.db_session.get(TravelItem, item_id)
        if item is None:
            logger.warning("travel_items.set_favorite_missing", extra={"item_id": item_id})
            return None
        item.is_favorited = is_favorited
        await self.db_session.commit()
        await self.db_session.refresh(item)
        logger.info("travel_items.set_favorite_completed", extra={"item_id": item_id, "outcome": "success"})
        return item

    async def get_filters(self) -> FilterMetadataResponse:
        # ----- categories -----
        category_rows = (
            await self.db_session.execute(select(Category).order_by(Category.label.asc()))
        ).scalars().all()
        cat_result = await self.db_session.execute(
            select(TravelItem.category_raw, func.count(TravelItem.id)).group_by(TravelItem.category_raw)
        )
        counts = dict(cat_result.all())
        normalization = load_category_normalization(settings.category_normalization_path)
        zh_by_slug = {category.slug: category.label_zh_hant for category in normalization.categories}
        categories = [
            CategoryFilterOption(
                slug=category.slug,
                label=category.label,
                label_zh_hant=zh_by_slug.get(category.slug, category.label),
                count=counts.get(category.label, 0),
            )
            for category in category_rows
        ]

        # ----- geo distinct values -----
        async def _geo_options(column: object) -> list[GeoFilterOption]:
            result = await self.db_session.execute(
                select(column, func.count(TravelItem.id))
                .where(column.isnot(None))  # type: ignore[union-attr]
                .group_by(column)
                .order_by(column)
            )
            return [
                GeoFilterOption(slug=slug, label=slug.replace("-", " ").title(), count=cnt)
                for slug, cnt in result.all()
                if slug
            ]

        return FilterMetadataResponse(
            categories=categories,
            continents=await _geo_options(TravelItem.continent),
            countries=await _geo_options(TravelItem.country),
            regions=await _geo_options(TravelItem.region),
            districts=await _geo_options(TravelItem.district),
        )
