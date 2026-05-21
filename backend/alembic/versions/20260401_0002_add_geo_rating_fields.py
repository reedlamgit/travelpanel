"""add geo and rating fields to tp_travel_items

Revision ID: 20260401_0002
Revises: 20260329_0001
Create Date: 2026-04-01 00:00:00.000000
"""

from alembic import op
import sqlalchemy as sa


revision = "20260401_0002"
down_revision = "20260329_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("tp_travel_items", sa.Column("rating", sa.Float(), nullable=True))
    op.add_column("tp_travel_items", sa.Column("location_summary", sa.String(length=255), nullable=True))
    op.add_column("tp_travel_items", sa.Column("continent", sa.String(length=64), nullable=True))
    op.add_column("tp_travel_items", sa.Column("country", sa.String(length=64), nullable=True))
    op.add_column("tp_travel_items", sa.Column("region", sa.String(length=64), nullable=True))
    op.add_column("tp_travel_items", sa.Column("district", sa.String(length=64), nullable=True))
    op.add_column(
        "tp_travel_items",
        sa.Column("is_favorited", sa.Boolean(), nullable=False, server_default=sa.false()),
    )

    op.create_index("ix_tp_travel_items_continent", "tp_travel_items", ["continent"], unique=False)
    op.create_index("ix_tp_travel_items_country", "tp_travel_items", ["country"], unique=False)
    op.create_index("ix_tp_travel_items_region", "tp_travel_items", ["region"], unique=False)
    op.create_index("ix_tp_travel_items_district", "tp_travel_items", ["district"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_tp_travel_items_district", table_name="tp_travel_items")
    op.drop_index("ix_tp_travel_items_region", table_name="tp_travel_items")
    op.drop_index("ix_tp_travel_items_country", table_name="tp_travel_items")
    op.drop_index("ix_tp_travel_items_continent", table_name="tp_travel_items")

    op.drop_column("tp_travel_items", "is_favorited")
    op.drop_column("tp_travel_items", "district")
    op.drop_column("tp_travel_items", "region")
    op.drop_column("tp_travel_items", "country")
    op.drop_column("tp_travel_items", "continent")
    op.drop_column("tp_travel_items", "location_summary")
    op.drop_column("tp_travel_items", "rating")
