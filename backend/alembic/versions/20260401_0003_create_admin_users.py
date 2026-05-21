"""create tp_admin_users table

Revision ID: 20260401_0003
Revises: 20260401_0002
Create Date: 2026-04-01 12:00:00.000000
"""

from alembic import op
import sqlalchemy as sa


revision = "20260401_0003"
down_revision = "20260401_0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "tp_admin_users",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("hashed_password", sa.String(length=255), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_tp_admin_users")),
        sa.UniqueConstraint("email", name=op.f("uq_tp_admin_users_email")),
    )
    op.create_index("ix_tp_admin_users_email", "tp_admin_users", ["email"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_tp_admin_users_email", table_name="tp_admin_users")
    op.drop_table("tp_admin_users")
