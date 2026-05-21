"""add travel item thumbnail path

Revision ID: 20260407_0004
Revises: 20260401_0003
Create Date: 2026-04-07 00:00:00.000000
"""

from __future__ import annotations

from alembic import op
import sqlalchemy as sa


revision = "20260407_0004"
down_revision = "20260401_0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("tp_travel_items", sa.Column("thumbnail_path", sa.String(length=512), nullable=True))


def downgrade() -> None:
    op.drop_column("tp_travel_items", "thumbnail_path")
