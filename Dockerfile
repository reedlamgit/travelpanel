FROM node:20-alpine AS frontend-build

WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
RUN printf "VITE_API_BASE_URL=\nVITE_ENABLE_MOCK_DATA=false\n" > /app/frontend/.env.production
RUN npm run build

FROM python:3.11-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

RUN apt-get update \
  && apt-get install -y --no-install-recommends nodejs ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY backend /app/backend
COPY config /app/config
COPY imports /app/imports
COPY --from=frontend-build /app/frontend/dist /app/frontend_dist

WORKDIR /app/backend

RUN pip install --no-cache-dir --upgrade pip \
  && pip install --no-cache-dir -e .

COPY docker/start.sh /app/docker/start.sh
RUN chmod +x /app/docker/start.sh

ENV PORT=8080

EXPOSE 8080

CMD ["/app/docker/start.sh"]
