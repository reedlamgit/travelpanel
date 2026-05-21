"""Create country taxonomy reference table.

Revision ID: 20260415_0007
Revises: 20260414_0006
Create Date: 2026-04-15
"""

from alembic import op
import sqlalchemy as sa

revision = "20260415_0007"
down_revision = "20260414_0006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "tp_countries",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("label", sa.String(length=64), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_tp_countries")),
        sa.UniqueConstraint("label", name=op.f("uq_tp_countries_label")),
    )


def downgrade() -> None:
    op.drop_table("tp_countries")
