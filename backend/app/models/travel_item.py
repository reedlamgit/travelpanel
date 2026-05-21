from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, Float, Index, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class TravelItem(Base):
    __tablename__ = "tp_travel_items"
    __table_args__ = (
        Index("ix_tp_travel_items_category_normalized", "category_normalized"),
        Index("ix_tp_travel_items_shop_name", "shop_name"),
        Index("ix_tp_travel_items_continent", "continent"),
        Index("ix_tp_travel_items_country", "country"),
        Index("ix_tp_travel_items_region", "region"),
        Index("ix_tp_travel_items_district", "district"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    category_raw: Mapped[str] = mapped_column(String(255), nullable=False)
    category_normalized: Mapped[str] = mapped_column(String(64), nullable=False)
    price: Mapped[str] = mapped_column(String(255), nullable=False)
    remark: Mapped[str] = mapped_column(Text, nullable=False)
    shop_name: Mapped[str] = mapped_column(String(255), nullable=False)
    source: Mapped[str] = mapped_column(String(255), nullable=False)
    ytlink: Mapped[str] = mapped_column(String(512), nullable=False)
    youtube_video_id: Mapped[str] = mapped_column(String(16), nullable=False)
    thumbnail_path: Mapped[str | None] = mapped_column(String(512), nullable=True)
    custom_thumbnail_path: Mapped[str | None] = mapped_column(String(512), nullable=True)
    youtube_channel_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    youtube_title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    youtube_publish_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    script: Mapped[str | None] = mapped_column(Text, nullable=True)
    catchtable_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    google_map_pin_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    naver_map_pin_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    local_shop_name: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # --- new fields (v2) ---
    rating: Mapped[float | None] = mapped_column(Float, nullable=True)
    location_summary: Mapped[str | None] = mapped_column(String(255), nullable=True)
    continent: Mapped[str | None] = mapped_column(String(64), nullable=True)
    country: Mapped[str | None] = mapped_column(String(64), nullable=True)
    region: Mapped[str | None] = mapped_column(String(64), nullable=True)
    district: Mapped[str | None] = mapped_column(String(64), nullable=True)
    is_favorited: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )
