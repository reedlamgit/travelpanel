"""create tp_travel_items table

Revision ID: 20260329_0001
Revises:
Create Date: 2026-03-29 00:00:00.000000
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "20260329_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "tp_travel_items",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("category_raw", sa.String(length=255), nullable=False),
        sa.Column("category_normalized", sa.String(length=64), nullable=False),
        sa.Column("price", sa.String(length=255), nullable=False),
        sa.Column("remark", sa.Text(), nullable=False),
        sa.Column("shop_name", sa.String(length=255), nullable=False),
        sa.Column("source", sa.String(length=255), nullable=False),
        sa.Column("ytlink", sa.String(length=512), nullable=False),
        sa.Column("youtube_video_id", sa.String(length=16), nullable=False),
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
        sa.PrimaryKeyConstraint("id", name=op.f("pk_tp_travel_items")),
    )
    op.create_index(
        "ix_tp_travel_items_category_normalized",
        "tp_travel_items",
        ["category_normalized"],
        unique=False,
    )
    op.create_index(
        "ix_tp_travel_items_shop_name",
        "tp_travel_items",
        ["shop_name"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_tp_travel_items_shop_name", table_name="tp_travel_items")
    op.drop_index("ix_tp_travel_items_category_normalized", table_name="tp_travel_items")
    op.drop_table("tp_travel_items")
