""""CAD/DXF file upload and extent extraction endpoints."""

from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, File, UploadFile
from pydantic import BaseModel

from services.cad_service import parse_dxf

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/cad", tags=["cad"])

# In-memory store for current CAD extent
_current_extent: dict | None = None


class ManualExtent(BaseModel):
    """Manually provided georeferenced extent."""
    min_x: float
    min_y: float
    max_x: float
    max_y: float
    crs: str = "EPSG:25832"


@router.post("/upload")
async def upload_cad(file: UploadFile = File(...)) -> dict[str, Any]:
    """Upload a DXF file and extract its geometric extent.

    Returns extent info and georeferencing status.
    """
    global _current_extent

    content = await file.read()
    filename = file.filename or "unknown.dxf"

    extent = parse_dxf(content, filename)

    if extent is None:
        return {
            "success": False,
            "message": f"Could not parse geometry from {filename}",
            "extent": None,
        }

    _current_extent = extent.model_dump()

    return {
        "success": True,
        "extent": extent.model_dump(),
        "is_georeferenced": extent.is_georeferenced,
        "entity_count": extent.entity_count,
        "crs": extent.crs,
        "message": (
            "Georeferenced CAD file detected."
            if extent.is_georeferenced
            else "CAD file is not georeferenced. Upload geotagged photos or provide manual extent."
        ),
    }


@router.post("/georeferenced-extent")
async def set_georeferenced_extent(extent: ManualExtent) -> dict[str, Any]:
    """Manually provide a georeferenced extent for a CAD file.

    Use this when the CAD file was not auto-detected as georeferenced
    and the user has manually placed it on the map.
  
<truncated 653 bytes>