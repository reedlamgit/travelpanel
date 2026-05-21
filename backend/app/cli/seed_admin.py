"""Seed or verify the default admin user."""
from __future__ import annotations

import asyncio

from sqlalchemy import select

from app.core.config import settings
from app.db.session import AsyncSessionFactory
from app.models.admin_user import AdminUser
from app.services.auth import hash_password


async def seed_admin() -> None:
    async with AsyncSessionFactory() as session:
        result = await session.execute(
            select(AdminUser).where(AdminUser.email == settings.default_admin_email)
        )
        existing = result.scalar_one_or_none()
        if existing:
            print(f"Admin user already exists: {existing.email}")
            return

        admin = AdminUser(
            email=settings.default_admin_email,
            hashed_password=hash_password(settings.default_admin_password),
            is_active=True,
        )
        session.add(admin)
        await session.commit()
        print(f"Created admin user: {admin.email}")


def main() -> None:
    asyncio.run(seed_admin())


if __name__ == "__main__":
    main()
