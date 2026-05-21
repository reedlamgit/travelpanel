"""add youtube title and script metadata fields

Revision ID: 20260501_0009
Revises: 20260424_0008
Create Date: 2026-05-01 12:00:00.000000
"""

from __future__ import annotations

from alembic import op
import sqlalchemy as sa


revision = "20260501_0009"
down_revision = "20260424_0008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("tp_travel_items", sa.Column("youtube_title", sa.String(length=255), nullable=True))
    op.add_column("tp_travel_items", sa.Column("script", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("tp_travel_items", "script")
    op.drop_column("tp_travel_items", "youtube_title")
