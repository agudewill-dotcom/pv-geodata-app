""""Photo upload and GPS extraction endpoints."""

from __future__ import annotations

import logging
import os
from typing import Any

from fastapi import APIRouter, File, UploadFile
from fastapi.responses import FileResponse

from services.exif_service import extract_gps_from_photos

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/photos", tags=["photos"])

# In-memory store for current session's photo points
_current_points: list[dict] = []
# Dummy mapping from filename to path
_uploaded_files: dict[str, str] = {}


@router.post("/upload")
async def upload_photos(files: list[UploadFile] = File(...)) -> dict[str, Any]:
    global _current_points

    file_data: list[tuple[str, bytes]] = []
    for f in files:
        content = await f.read()
        file_data.append((f.filename or "unknown", content))
        
        # Save locally for /view endpoint
        os.makedirs("cache/photos", exist_ok=True)
        path = f"cache/photos/{f.filename}"
        with open(path, "wb") as out:
            out.write(content)
        _uploaded_files[f.filename] = path

    points, warnings = await extract_gps_from_photos(file_data)
    _current_points = [p.model_dump() for p in points]

    gps_count = sum(1 for p in points if p.has_gps)

    return {
        "points": [p.model_dump() for p in points],
        "total": len(points),
        "with_gps": gps_count,
        "without_gps": len(points) - gps_count,
        "warnings": warnings,
    }


@router.get("/points")
async def get_photo_points() -> dict[str, Any]:
    features = []
    for pt in _current_points:
        if pt.get("has_gps"):
            features.append({
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": [pt["lon"], pt["lat"]],
                },
                "properties": {
                    "filename": pt.get("filename", ""),
                    "altitude_m": pt.get("altitude_m"),
                    "timestamp": str(pt.get("timestamp", ""))
                }
            })
            
    return {
        "type": "FeatureCollection",
        "features": features
    }

@router.get("/{filename}/view")
async def view_photo(filename: str):
    path = _uploaded_files.get(filename)
    if path and os.path.exists(path):
        return FileResponse(path)
    # Stub or fallback
    return {"error": "File not found"}