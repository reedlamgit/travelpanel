from html import escape
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles

from app.api.dependencies import get_travel_item_service
from app.api.routes.health import router as health_router
from app.api.routes.items import router as items_router
from app.api.routes.admin_auth import router as admin_auth_router
from app.api.routes.admin_items import router as admin_items_router
from app.api.routes.admin_taxonomy import router as admin_taxonomy_router
from app.api.routes.admin_youtube_intake import router as admin_youtube_intake_router
from app.core.config import settings
from app.schemas.items import TravelItemResponse

from fastapi.middleware.cors import CORSMiddleware

from app.core.logging import RequestContextMiddleware, configure_logging
from app.services.travel_items import TravelItemService


def _frontend_dist_available() -> bool:
    return settings.serve_frontend and settings.frontend_index_path.exists()


def _safe_frontend_file(relative_path: str) -> Path | None:
    requested_path = (settings.frontend_dist_path / relative_path).resolve()
    root_path = settings.frontend_dist_path.resolve()
    if root_path in requested_path.parents or requested_path == root_path:
        return requested_path
    return None


def _frontend_index_html() -> str:
    if settings.frontend_index_path.exists():
        return settings.frontend_index_path.read_text(encoding="utf-8")
    return """<!doctype html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Travelpanel</title></head><body><div id="root"></div></body></html>"""


def _build_public_item_url(request: Request, item_id: int) -> str:
    base_url = settings.public_site_url.strip().rstrip("/")
    if not base_url:
        base_url = str(request.base_url).rstrip("/")
    return f"{base_url}/items/{item_id}"


def _select_og_image(item: TravelItemResponse) -> str:
    return (
        item.custom_thumbnail_url
        or item.thumbnail_desktop_url
        or item.thumbnail_url
    )


def _render_item_html(request: Request, item: TravelItemResponse) -> HTMLResponse:
    html = _frontend_index_html()
    title = escape(item.name)
    description = escape(item.remark)
    og_url = escape(_build_public_item_url(request, item.id))
    og_image = escape(_select_og_image(item))
    metadata = "\n".join(
        [
            f"<title>{title}</title>",
            f'<link rel="canonical" href="{og_url}" />',
            f'<meta property="og:title" content="{title}" />',
            f'<meta property="og:description" content="{description}" />',
            f'<meta property="og:image" content="{og_image}" />',
            f'<meta property="og:url" content="{og_url}" />',
            '<meta property="og:type" content="article" />',
            '<meta name="twitter:card" content="summary_large_image" />',
            f'<meta name="twitter:title" content="{title}" />',
            f'<meta name="twitter:description" content="{description}" />',
            f'<meta name="twitter:image" content="{og_image}" />',
        ]
    )

    if "</head>" in html:
        html = html.replace("</head>", f"{metadata}\n</head>", 1)
    else:
        html = f"{metadata}\n{html}"

    return HTMLResponse(content=html)


def create_app() -> FastAPI:
    configure_logging()

    app = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        openapi_url=f"{settings.api_v1_prefix}/openapi.json",
        docs_url="/docs",
        redoc_url="/redoc",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(RequestContextMiddleware)

    app.include_router(health_router)
    app.include_router(items_router, prefix=settings.api_v1_prefix)
    app.include_router(admin_auth_router, prefix=settings.api_v1_prefix)
    app.include_router(admin_items_router, prefix=settings.api_v1_prefix)
    app.include_router(admin_taxonomy_router, prefix=settings.api_v1_prefix)
    app.include_router(admin_youtube_intake_router, prefix=settings.api_v1_prefix)

    @app.get("/items/{item_id}", include_in_schema=False)
    async def serve_public_item(
        item_id: int,
        request: Request,
        service: TravelItemService = Depends(get_travel_item_service),
    ) -> HTMLResponse:
        item = await service.get_item(item_id)
        if item is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
        return _render_item_html(request, item)

    if _frontend_dist_available():
        assets_path = settings.frontend_dist_path / "assets"
        if assets_path.exists():
            app.mount("/assets", StaticFiles(directory=assets_path), name="assets")

        @app.get("/", include_in_schema=False)
        async def serve_frontend_root() -> FileResponse:
            return FileResponse(settings.frontend_index_path)

        @app.get("/{full_path:path}", include_in_schema=False)
        async def serve_frontend(full_path: str) -> FileResponse:
            if full_path.startswith("api/") or full_path in {
                "health",
                "docs",
                "redoc",
                "openapi.json",
            }:
                raise HTTPException(status_code=404, detail="Not found")

            candidate = _safe_frontend_file(full_path)
            if candidate is not None and candidate.is_file():
                return FileResponse(candidate)
            return FileResponse(settings.frontend_index_path)
    return app


app = create_app()
