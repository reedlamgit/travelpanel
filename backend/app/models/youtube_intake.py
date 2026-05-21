from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, Index, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class YouTubeIntakeItem(Base):
    __tablename__ = "tp_youtube_intake_items"
    __table_args__ = (
        UniqueConstraint("youtube_video_id", name="uq_tp_youtube_intake_items_youtube_video_id"),
        Index("ix_tp_youtube_intake_items_title", "title"),
        Index("ix_tp_youtube_intake_items_channel_name", "channel_name"),
        Index("ix_tp_youtube_intake_items_use_in_platform", "use_in_platform"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    youtube_video_id: Mapped[str] = mapped_column(String(32), nullable=False)
    url: Mapped[str] = mapped_column(String(512), nullable=False)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    channel_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    publish_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    playlist_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    playlist_title: Mapped[str | None] = mapped_column(String(500), nullable=True)
    source_url: Mapped[str] = mapped_column(String(512), nullable=False)
    use_in_platform: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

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
