from __future__ import annotations

import argparse
import asyncio

from sqlalchemy import select

from app.db.session import AsyncSessionFactory
from app.models.travel_item import TravelItem
from app.services.thumbnails import ThumbnailStorage, ThumbnailStorageError


async def backfill_thumbnails(*, force: bool) -> int:
    storage = ThumbnailStorage()
    if not storage.is_enabled:
        raise RuntimeError("GCS_BUCKET_NAME must be set before running thumbnail backfill")

    updated = 0
    uploaded_by_video_id: dict[str, str] = {}

    async with AsyncSessionFactory() as session:
        query = select(TravelItem).where(TravelItem.youtube_video_id.isnot(None))
        if not force:
            query = query.where(TravelItem.thumbnail_path.is_(None))

        result = await session.scalars(query.order_by(TravelItem.id.asc()))
        for item in result.all():
            if not item.youtube_video_id:
                continue
            cached_path = uploaded_by_video_id.get(item.youtube_video_id)
            if cached_path:
                item.thumbnail_path = cached_path
                updated += 1
                continue
            try:
                item.thumbnail_path = await asyncio.to_thread(
                    storage.upload_youtube_thumbnail,
                    item.youtube_video_id,
                )
                if item.thumbnail_path:
                    uploaded_by_video_id[item.youtube_video_id] = item.thumbnail_path
                updated += 1
            except ThumbnailStorageError as exc:
                print(f"Skipping item {item.id}: {exc}")
        await session.commit()

    return updated


async def backfill_custom_thumbnail_variants(*, force: bool) -> int:
    storage = ThumbnailStorage()
    if not storage.is_enabled:
        raise RuntimeError("GCS_BUCKET_NAME must be set before running thumbnail backfill")

    updated = 0

    async with AsyncSessionFactory() as session:
        query = select(TravelItem).where(TravelItem.custom_thumbnail_path.isnot(None))
        result = await session.scalars(query.order_by(TravelItem.id.asc()))

        for item in result.all():
            if not item.custom_thumbnail_path:
                continue

            if not force:
                # Without a manifest column, regeneration is idempotent but still rewrites objects.
                # Keeping the default non-force path explicit prevents accidental full-bucket churn.
                continue

            try:
                await asyncio.to_thread(
                    storage.regenerate_custom_thumbnail_variants,
                    item.custom_thumbnail_path,
                )
                updated += 1
            except ThumbnailStorageError as exc:
                print(f"Skipping custom thumbnail for item {item.id}: {exc}")

    return updated


async def run_backfill(*, youtube: bool, custom: bool, force: bool) -> tuple[int, int]:
    youtube_updated = 0
    custom_updated = 0

    if youtube:
        youtube_updated = await backfill_thumbnails(force=force)
    if custom:
        custom_updated = await backfill_custom_thumbnail_variants(force=force)

    return youtube_updated, custom_updated


def main() -> None:
    parser = argparse.ArgumentParser(description="Backfill GCS-backed thumbnail objects")
    parser.add_argument("--force", action="store_true", help="Re-upload thumbnails even if present")
    parser.add_argument(
        "--youtube",
        action="store_true",
        help="Backfill YouTube-derived stored thumbnails",
    )
    parser.add_argument(
        "--custom",
        action="store_true",
        help="Regenerate mobile/desktop variants for uploaded custom thumbnails",
    )
    args = parser.parse_args()

    youtube = args.youtube or not args.custom
    custom = args.custom

    if custom and not args.force:
        raise SystemExit("--custom requires --force to avoid accidental full variant rewrites")

    youtube_updated, custom_updated = asyncio.run(
        run_backfill(youtube=youtube, custom=custom, force=args.force)
    )
    print(
        f"Backfilled youtube={youtube_updated} item(s), custom_variant_regenerated={custom_updated} item(s)"
    )


if __name__ == "__main__":
    main()
