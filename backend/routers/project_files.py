""""KML/KMZ file upload and project boundary endpoints."""

from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, File, UploadFile

from services.kml_service import parse_project_file

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/project", tags=["project"])

# In-memory store for current project geometry
_current_geojson: dict | None = None
_current_bbox: dict | None = None


@router.post("/upload-kml")
async def upload_kml(file: UploadFile = File(...)) -> dict[str, Any]:
    global _current_geojson, _current_bbox

    content = await file.read()
    filename = file.filename or "unknown.kml"

    result = parse_project_file(content, filename)

    if result.get("feature_count", 0) > 0:
        _current_geojson = result.get("geojson")
        _current_bbox = result.get("bbox")

    return {
        "success": result.get("feature_count", 0) > 0,
        "geojson": result.get("geojson"),
        "bbox": result.get("bbox"),
        "feature_count": result.get("feature_count", 0),
        "feature_names": result.get("feature_names", []),
        "message": (
            f"Loaded {result.get('feature_count')} features from {filename}"
            if result.get("feature_count", 0) > 0
            else "No features found in file."
        ),
        "warnings": result.get("warnings", []),
    }


@router.get("/geojson")
async def get_project_geojson() -> dict[str, Any]:
    return {
        "geojson": _current_geojson or {"type": "FeatureCollection", "features": []},
        "bbox": _current_bbox,
    }


@router.post("/update-geometry")
async def update_geometry(body: dict[str, Any]) -> dict[str, Any]:
    global _current_geojson
    _current_geojson = body.get("geojson")
    return {"success": True}