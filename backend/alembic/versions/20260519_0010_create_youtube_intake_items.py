"""create youtube intake items table

Revision ID: 20260519_0010
Revises: 20260501_0009
Create Date: 2026-05-19 00:00:00.000000
"""

from __future__ import annotations

from alembic import op
import sqlalchemy as sa


revision = "20260519_0010"
down_revision = "20260501_0009"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "tp_youtube_intake_items",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("youtube_video_id", sa.String(length=32), nullable=False),
        sa.Column("url", sa.String(length=512), nullable=False),
        sa.Column("title", sa.String(length=500), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("channel_name", sa.String(length=255), nullable=True),
        sa.Column("publish_date", sa.Date(), nullable=True),
        sa.Column("playlist_id", sa.String(length=128), nullable=True),
        sa.Column("playlist_title", sa.String(length=500), nullable=True),
        sa.Column("source_url", sa.String(length=512), nullable=False),
        sa.Column("use_in_platform", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_tp_youtube_intake_items")),
        sa.UniqueConstraint(
            "youtube_video_id",
            name=op.f("uq_tp_youtube_intake_items_youtube_video_id"),
        ),
    )
    op.create_index(
        "ix_tp_youtube_intake_items_title",
        "tp_youtube_intake_items",
        ["title"],
        unique=False,
    )
    op.create_index(
        "ix_tp_youtube_intake_items_channel_name",
        "tp_youtube_intake_items",
        ["channel_name"],
        unique=False,
    )
    op.create_index(
        "ix_tp_youtube_intake_items_use_in_platform",
        "tp_youtube_intake_items",
        ["use_in_platform"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_tp_youtube_intake_items_use_in_platform", table_name="tp_youtube_intake_items")
    op.drop_index("ix_tp_youtube_intake_items_channel_name", table_name="tp_youtube_intake_items")
    op.drop_index("ix_tp_youtube_intake_items_title", table_name="tp_youtube_intake_items")
    op.drop_table("tp_youtube_intake_items")
