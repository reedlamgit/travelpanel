"""add custom thumbnail path

Revision ID: 20260407_0005
Revises: 20260407_0004
Create Date: 2026-04-07 00:10:00.000000
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op


revision = "20260407_0005"
down_revision = "20260407_0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "tp_travel_items",
        sa.Column("custom_thumbnail_path", sa.String(length=512), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("tp_travel_items", "custom_thumbnail_path")
