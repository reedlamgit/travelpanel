"""add phase 1 metadata fields to tp_travel_items

Revision ID: 20260424_0008
Revises: 20260415_0007
Create Date: 2026-04-24 00:00:00.000000
"""

from alembic import op
import sqlalchemy as sa


revision = "20260424_0008"
down_revision = "20260415_0007"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("tp_travel_items", sa.Column("youtube_channel_name", sa.String(length=255), nullable=True))
    op.add_column("tp_travel_items", sa.Column("youtube_publish_date", sa.Date(), nullable=True))
    op.add_column("tp_travel_items", sa.Column("catchtable_url", sa.String(length=512), nullable=True))
    op.add_column("tp_travel_items", sa.Column("google_map_pin_url", sa.String(length=512), nullable=True))
    op.add_column("tp_travel_items", sa.Column("naver_map_pin_url", sa.String(length=512), nullable=True))
    op.add_column("tp_travel_items", sa.Column("local_shop_name", sa.String(length=255), nullable=True))


def downgrade() -> None:
    op.drop_column("tp_travel_items", "local_shop_name")
    op.drop_column("tp_travel_items", "naver_map_pin_url")
    op.drop_column("tp_travel_items", "google_map_pin_url")
    op.drop_column("tp_travel_items", "catchtable_url")
    op.drop_column("tp_travel_items", "youtube_publish_date")
    op.drop_column("tp_travel_items", "youtube_channel_name")
