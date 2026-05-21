# Local Development and Deployment

This document captures the current local-dev and deployment path for the single-service Cloud Run stack.

## Services

- `postgres`: PostgreSQL 16
- `app`: one container that serves FastAPI under `/api/*` and the built frontend SPA on port `8080`

## Local Docker Workflow

From the repository root:

```bash
docker compose up --build
```

Expected URLs:
- Web app: `http://localhost:8080`
- Backend API: `http://localhost:8080/api`
- Backend docs: `http://localhost:8080/docs`

Compose behavior:
- `postgres` uses a readiness health check
- `app` waits for PostgreSQL, runs `alembic upgrade head`, seeds the default admin, then starts Uvicorn
- the compiled frontend is served by the same FastAPI process

## Seeding Data

After the database is available, seed data from the backend container or local backend environment:

```bash
docker compose exec app seed-travel-data
```

If you want the importer to continue past malformed rows while still reporting them:

```bash
docker compose exec app seed-travel-data --invalid-row-policy skip
```

Equivalent local backend flow:

```bash
cd backend
cp .env.example .env
alembic upgrade head
seed-travel-data
```

## Deployment Direction

Recommended production shape:
- Application: one Google Cloud Run service
- Database: Neon PostgreSQL shared database using Travelpanel-owned `tp_*` tables
- Thumbnails: Google Cloud Storage bucket

Production release flow:
- build the Docker image for `linux/amd64`
- push it to Artifact Registry from your machine
- deploy the pushed image to Cloud Run with `make prod-deploy`

Current production baseline:
- Cloud Run service: `travelpanel`
- Database: Neon shared database `neondb`
- Travelpanel-owned tables: `tp_travel_items`, `tp_admin_users`, `tp_alembic_version`
- Cloud SQL attachment removed from the service

## Environment Variables

Backend:
- `DATABASE_URL`
- `APP_NAME`
- `API_V1_PREFIX`
- `CATEGORY_NORMALIZATION_PATH` if you choose to externalize config later
- `SECRET_KEY`
- `DEFAULT_ADMIN_EMAIL`
- `DEFAULT_ADMIN_PASSWORD`
- `GCS_BUCKET_NAME`
- `GCS_THUMBNAIL_PREFIX`
- `GCS_PUBLIC_BASE_URL`

Frontend:
- `VITE_API_BASE_URL`
- `VITE_ENABLE_MOCK_DATA`

Production note:
- the Docker/Cloud Run build leaves `VITE_API_BASE_URL` empty so the frontend uses the same origin as the API
- the current production deploy passes runtime secrets as plain Cloud Run env vars, but the env names are compatible with a later Secret Manager migration

## Current Limitations

- Backend tests require Python dependencies from `backend/pyproject.toml`
- Frontend build, lint, and test commands require installing Node dependencies first when running outside Docker
- Existing database rows need a separate `backfill-thumbnail-storage` run after first deploy if you want stored GCS thumbnails for older items
