"""PV Geodata API — FastAPI application entry point."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config.loader import load_config
from services.cache_service import CacheService
from routers import photos, geodata, elevation, project_files, pv_config, photomontage, export

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown."""
    logger.info("Loading geodata configuration…")
    registry = load_config()
    app.state.registry = registry

    cache_dir = registry.defaults.get("cache_dir", "./cache")
    app.state.cache = CacheService(base_dir=cache_dir)

    logger.info(
        "PV Geodata API ready — %d states configured, SRTM dir: %s",
        len(registry.states),
        registry.srtm_local_dir,
    )
    yield
    logger.info("Shutting down PV Geodata API.")


app = FastAPI(
    title="PV Geodata API",
    description=(
        "Backend for the PV Geodata Visualization App. "
        "Fetches aerial imagery and elevation data for PV project areas in Germany."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS ──────────────────────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────

app.include_router(photos.router)
app.include_router(project_files.router)
app.include_router(pv_config.router)
app.include_router(geodata.router)
app.include_router(elevation.router)
app.include_router(photomontage.router)
app.include_router(export.router)

# ── Global exception handler ─────────────────────────────────────────────────

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled error: %s", exc, exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "detail": str(exc),
        },
    )


# ── Health check ──────────────────────────────────────────────────────────────

@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "pv-geodata-api"}

# ── Frontend SPA Mounting ─────────────────────────────────────────────────────

import os
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))
if os.path.exists(frontend_dist):
    # Mount assets folder explicitly so it doesn't fall through to the SPA catch-all
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")
        
    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        # Prevent accessing parent directories
        if ".." in full_path:
            return JSONResponse(status_code=403, content={"detail": "Forbidden"})
            
        file_path = os.path.join(frontend_dist, full_path)
        if full_path and os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
            
        # Fallback to index.html for React Router
        return FileResponse(os.path.join(frontend_dist, "index.html"))


# ── Run ───────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8100, reload=True)