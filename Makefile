.PHONY: help up down restart build logs shell-app db-shell ps \
	build-no-cache up-build logs-app logs-db install-backend install-frontend dev-backend dev-frontend \
	prod-print prod-auth prod-build prod-push prod-release prod-deploy prod-seed prod-backfill

.DEFAULT_GOAL := help

# Variables
DOCKER_COMPOSE = docker-compose
PROJECT_ID ?= travelpanel
PROJECT_NUMBER ?= 77105470449
REGION ?= asia-east1
REPOSITORY ?= travelpanel
IMAGE ?= travelpanel-web
TAG ?= latest
PLATFORM ?= linux/amd64
SERVICE ?= travelpanel
SERVICE_ACCOUNT ?= travelpanel-cloud-run@$(PROJECT_ID).iam.gserviceaccount.com
THUMBNAIL_BUCKET ?= travelpanel-thumbnails
ADMIN_EMAIL ?= admin@ethereal-traveler.com
DB_USER ?= travelpanel_app
DB_NAME ?= travel_portal
DB_PASSWORD ?=
SECRET_KEY ?=
ADMIN_PASSWORD ?=
PORT ?= 8080
IMAGE_URI = $(REGION)-docker.pkg.dev/$(PROJECT_ID)/$(REPOSITORY)/$(IMAGE):$(TAG)
DATABASE_URL ?=

help: ## Show this help
	@echo "Usage: make [target]"
	@echo ""
	@echo "Targets:"
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-20s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

up: ## Start all Docker services in background
	$(DOCKER_COMPOSE) up -d

down: ## Stop and remove all Docker services
	$(DOCKER_COMPOSE) down

down-volumes: ## Stop and remove all Docker services AND volumes
	$(DOCKER_COMPOSE) down -v

restart: down up ## Restart all Docker services

build: ## Build all Docker images
	$(DOCKER_COMPOSE) build

build-no-cache: ## Build all Docker images without cache
	$(DOCKER_COMPOSE) build --no-cache

up-build: ## Build and start all Docker services
	$(DOCKER_COMPOSE) up --build -d

logs: ## Follow logs for all services
	$(DOCKER_COMPOSE) logs -f

logs-app: ## Follow logs for app service
	$(DOCKER_COMPOSE) logs -f app

logs-db: ## Follow logs for postgres service
	$(DOCKER_COMPOSE) logs -f postgres

shell-app: ## Enter the app container shell
	$(DOCKER_COMPOSE) exec app bash || $(DOCKER_COMPOSE) exec app sh

db-shell: ## Enter the Postgres database shell
	$(DOCKER_COMPOSE) exec postgres psql -U postgres -d travel_portal

ps: ## List running services
	$(DOCKER_COMPOSE) ps

## Local Development (without Docker for apps, requires local python/node)
install-backend: ## Install backend dependencies locally
	cd backend && python -m pip install ".[dev]"

install-frontend: ## Install frontend dependencies locally
	cd frontend && npm install

dev-backend: ## Run backend locally
	cd backend && uvicorn app.main:app --reload

dev-frontend: ## Run frontend locally
	cd frontend && npm run dev

prod-print: ## Print production deployment variables
	@echo "PROJECT_ID=$(PROJECT_ID)"
	@echo "PROJECT_NUMBER=$(PROJECT_NUMBER)"
	@echo "REGION=$(REGION)"
	@echo "REPOSITORY=$(REPOSITORY)"
	@echo "IMAGE=$(IMAGE)"
	@echo "TAG=$(TAG)"
	@echo "PLATFORM=$(PLATFORM)"
	@echo "SERVICE=$(SERVICE)"
	@echo "SERVICE_ACCOUNT=$(SERVICE_ACCOUNT)"
	@echo "THUMBNAIL_BUCKET=$(THUMBNAIL_BUCKET)"
	@echo "IMAGE_URI=$(IMAGE_URI)"
	@echo "DB_USER=$(DB_USER)"
	@echo "DB_NAME=$(DB_NAME)"

prod-auth: ## Configure Docker auth for Artifact Registry
	gcloud auth configure-docker "$(REGION)-docker.pkg.dev"

prod-build: ## Build the production Docker image locally for Cloud Run compatibility
	docker buildx build --platform "$(PLATFORM)" --load -t "$(IMAGE_URI)" .

prod-push: ## Push the production Docker image to Artifact Registry
	docker push "$(IMAGE_URI)"

prod-release: ## Build and push the production image for Cloud Run
	docker buildx build --platform "$(PLATFORM)" --push -t "$(IMAGE_URI)" .

prod-deploy: ## Deploy the pushed image to Cloud Run using Neon and no Cloud SQL attachment
	@test -n "$(DATABASE_URL)" || (echo "DATABASE_URL is required"; exit 1)
	@test -n "$(SECRET_KEY)" || (echo "SECRET_KEY is required"; exit 1)
	@test -n "$(ADMIN_PASSWORD)" || (echo "ADMIN_PASSWORD is required"; exit 1)
	gcloud run deploy "$(SERVICE)" \
		--project "$(PROJECT_ID)" \
		--region "$(REGION)" \
		--image "$(IMAGE_URI)" \
		--service-account "$(SERVICE_ACCOUNT)" \
		--allow-unauthenticated \
		--port "$(PORT)" \
		--min-instances 0 \
		--clear-cloudsql-instances \
		--set-env-vars "ENVIRONMENT=production,DEFAULT_ADMIN_EMAIL=$(ADMIN_EMAIL),DEFAULT_ADMIN_PASSWORD=$(ADMIN_PASSWORD),SECRET_KEY=$(SECRET_KEY),DATABASE_URL=$(DATABASE_URL),GCS_BUCKET_NAME=$(THUMBNAIL_BUCKET),GCS_THUMBNAIL_PREFIX=thumbnails,GCS_PUBLIC_BASE_URL=https://storage.googleapis.com/$(THUMBNAIL_BUCKET)"

prod-seed: ## Execute the production seed Cloud Run job
	gcloud run jobs execute "$(SERVICE)-seed" \
		--project "$(PROJECT_ID)" \
		--region "$(REGION)" \
		--wait

prod-backfill: ## Execute the production thumbnail backfill Cloud Run job
	gcloud run jobs execute "$(SERVICE)-backfill-thumbnails" \
		--project "$(PROJECT_ID)" \
		--region "$(REGION)" \
		--wait
