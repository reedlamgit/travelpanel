#!/bin/sh
set -eu

cd /app/backend

alembic upgrade head
python -m app.cli.seed_admin
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8080}"
