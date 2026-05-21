# Travelpanel Cloud Run Deployment

This project now deploys as one Cloud Run service that serves:

- the FastAPI backend under `/api/*`
- the compiled frontend SPA under `/` and `/admin/*`
- GCS-backed thumbnail URLs for stored travel items

## Project

- Project ID: `travelpanel`
- Project Number: `77105470449`

## Required Google Cloud Resources

Create:

- one Artifact Registry repository
- one Neon PostgreSQL database or branch
- one GCS bucket for thumbnails
- one Cloud Run service account

Recommended IAM for the Cloud Run service account:

- `roles/storage.objectAdmin` on the thumbnail bucket

## Required Runtime Environment

Set these on the Cloud Run service:

```bash
ENVIRONMENT=production
DATABASE_URL=postgresql+asyncpg://NEON_USER:NEON_PASSWORD@NEON_HOST/neondb?ssl=require
SECRET_KEY=...
DEFAULT_ADMIN_EMAIL=admin@ethereal-traveler.com
DEFAULT_ADMIN_PASSWORD=...
GCS_BUCKET_NAME=travelpanel-thumbnails
GCS_THUMBNAIL_PREFIX=thumbnails
GCS_PUBLIC_BASE_URL=https://storage.googleapis.com/travelpanel-thumbnails
PORT=8080
```

`DATABASE_URL` must point to your accessible PostgreSQL database.
For Neon, use the SQLAlchemy async form with the `postgresql+asyncpg://` prefix and `ssl=require`.

The current deploy flow uses plain Cloud Run environment variables for:

- `DATABASE_URL`
- `SECRET_KEY`
- `DEFAULT_ADMIN_PASSWORD`

The app still uses standard env names, so moving these to Secret Manager later is just a deploy-command change.

## Local Docker Build And Push

The production flow is:

1. build the Docker image for `linux/amd64`
2. tag it for Artifact Registry
3. push it from your machine
4. deploy that pushed image to Cloud Run with the Neon runtime URL and no Cloud SQL attachment

The `Makefile` already includes defaults for this project:

```bash
PROJECT_ID=travelpanel
PROJECT_NUMBER=77105470449
REGION=asia-east1
REPOSITORY=travelpanel
IMAGE=travelpanel-web
PLATFORM=linux/amd64
SERVICE=travelpanel
```

First, authenticate Docker for Artifact Registry:

```bash
make prod-auth
```

Then build and push a Cloud Run-compatible image:

```bash
make prod-release
```

If you want a non-`latest` tag:

```bash
make prod-release TAG=2026-04-07
```

The `prod-release` target uses `docker buildx build --platform linux/amd64 --push` so Apple Silicon and other non-amd64 machines still produce a deployable Cloud Run image.

## Deploy

```bash
make prod-deploy \
  DATABASE_URL='your-db-url' \
  SECRET_KEY='your-app-secret' \
  ADMIN_PASSWORD='your-admin-password'
```

Use the asyncpg-compatible Neon URL form:

```bash
DATABASE_URL='postgresql+asyncpg://NEON_USER:NEON_PASSWORD@NEON_HOST/neondb?ssl=require'
```

Example with explicit overrides:

```bash
make prod-deploy \
  TAG=2026-04-07 \
  REGION=asia-east1 \
  DATABASE_URL='your-db-url' \
  SECRET_KEY='your-app-secret' \
  ADMIN_PASSWORD='your-admin-password' \
  THUMBNAIL_BUCKET=travelpanel-thumbnails
```

Useful helper:

```bash
make prod-print
```

That prints the resolved production variables before you run a push or deploy.

Current production note:
- the live service is running on Neon-backed `tp_*` tables and no longer uses a Cloud SQL attachment
- the active Cloud Run image tag as of April 11, 2026 is `2026-04-10-neon-amd64`

## Production Jobs

Run the bundled data import job:

```bash
make prod-seed
```

Run the thumbnail backfill job:

```bash
make prod-backfill
```

## Future Secret Manager Upgrade

When you want to adopt Secret Manager later, keep the same env var names and change only the deploy command:

- `DATABASE_URL`
- `SECRET_KEY`
- `DEFAULT_ADMIN_PASSWORD`

That keeps the application code unchanged.

## First Deploy Checklist

1. Create the Neon database or branch and run the first deploy so startup applies `alembic upgrade head`.
2. Confirm `/health`, `/api/items`, `/`, and `/admin/login` respond on the deployed URL.
3. Run the thumbnail backfill command for existing rows after the service is live.

Example backfill inside a one-off shell:

```bash
backfill-thumbnail-storage
```

Use `backfill-thumbnail-storage --force` to re-upload every thumbnail.

To regenerate responsive mobile/desktop variants for existing custom uploads, run:

```bash
backfill-thumbnail-storage --custom --force
```
