# Travel Portal Backend

Phase 2 backend foundation for the Travel Portal project.

## Scope

This package currently includes:
- FastAPI application bootstrap
- async SQLAlchemy database setup
- configuration via environment variables
- initial `tp_travel_items` model
- Alembic migration scaffolding
- CSV import and seed command

## Quick Start

1. Create a virtual environment
2. Install dependencies
3. Copy `.env.example` to `.env`
4. Run Alembic migrations
5. Start the FastAPI app

Example commands:
```bash
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload
```

Quality commands:
```bash
ruff check .
pytest
```

## Seed Data

The Phase 3 importer uses the project CSV and category normalization config by default.

Run:
```bash
seed-travel-data
```

Behavior:
- reads `../imports/Travel Content farm 332c8f319e9380d7b6e9f90e7ccddc05_all.csv`
- reads `../config/category_normalization.v1.json`
- validates required fields and category mappings
- parses `youtube_video_id`
- replaces existing `tp_travel_items` rows before inserting fresh data
- resets the identity counter in `replace` mode so import order stays aligned with ascending `id`
- prints a JSON import report with row counts and any skipped rows

Example with explicit paths:
```bash
seed-travel-data \
  --csv ../imports/Travel\ Content\ farm\ 332c8f319e9380d7b6e9f90e7ccddc05_all.csv \
  --normalization ../config/category_normalization.v1.json \
  --mode replace
```

Optional malformed-row handling:
```bash
seed-travel-data --invalid-row-policy skip
```

Policies:
- `fail-fast`: stop on the first invalid row
- `skip`: continue importing valid rows and include skipped-row details in the JSON summary

## Docker Notes

When using `docker compose up --build` from the repository root:
- PostgreSQL is health-checked before the app starts
- the app applies Alembic migrations on container startup
- the default admin user is seeded idempotently on container startup
- the compiled frontend is served by FastAPI from the same container

## Thumbnail Storage

To enable Google Cloud Storage-backed thumbnails, set:

```bash
GCS_BUCKET_NAME=travelpanel-thumbnails
GCS_THUMBNAIL_PREFIX=thumbnails
GCS_PUBLIC_BASE_URL=https://storage.googleapis.com/travelpanel-thumbnails
```

Existing rows can be backfilled after deployment with:

```bash
backfill-thumbnail-storage
```

To regenerate the new responsive variants for already-uploaded custom thumbnails:

```bash
backfill-thumbnail-storage --custom --force
```

## YouTube Intake

The admin app includes a YouTube Intake page at `/admin/youtube-intake`.

Behavior:
- accepts a YouTube video or playlist URL
- uses `yt-dlp` on the backend for metadata-only extraction
- does not download audio or video
- stores fetched records in `tp_youtube_intake_items`, separate from `tp_travel_items`
- lets admins edit metadata and mark `use_in_platform` as a curation flag

The `use_in_platform` flag is only a candidate marker. Intake records are not shown on the
public site and do not automatically create travel items.
