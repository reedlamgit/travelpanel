"""Create taxonomy reference tables (regions, categories, districts).

Revision ID: 20260414_0006
Revises: 20260407_0005_add_custom_thumbnail_path
Create Date: 2026-04-14
"""

from alembic import op
import sqlalchemy as sa

revision = "20260414_0006"
down_revision = "20260407_0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "tp_regions",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("label", sa.String(length=64), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_tp_regions")),
        sa.UniqueConstraint("label", name=op.f("uq_tp_regions_label")),
    )

    op.create_table(
        "tp_categories",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("label", sa.String(length=255), nullable=False),
        sa.Column("slug", sa.String(length=64), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_tp_categories")),
        sa.UniqueConstraint("label", name=op.f("uq_tp_categories_label")),
        sa.UniqueConstraint("slug", name=op.f("uq_tp_categories_slug")),
    )

    op.create_table(
        "tp_districts",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("label", sa.String(length=64), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_tp_districts")),
        sa.UniqueConstraint("label", name=op.f("uq_tp_districts_label")),
    )


def downgrade() -> None:
    op.drop_table("tp_districts")
    op.drop_table("tp_categories")
    op.drop_table("tp_regions")
