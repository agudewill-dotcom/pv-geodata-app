"""Photomontage router."""

from typing import Any
from fastapi import APIRouter
from pydantic import BaseModel

from models.camera_schemas import CameraModel, PhotomontageResult
from models.pv_schemas import PVGeometry
from services.photo_projection_service import project_geometry
from services.pv_3d_service import generate_pv_geometry
from routers.project_files import _current_geojson
from routers.pv_config import _pv_config

router = APIRouter(prefix="/api/photomontage", tags=["photomontage"])

class ProjectionRequest(BaseModel):
    photo_id: str
    camera: CameraModel

@router.post("/project")
async def project_points(request: ProjectionRequest) -> PhotomontageResult:
    """Project 3D geometries onto a 2D camera image plane."""
    
    table_config = _pv_config.tables[_pv_config.active_table_index] if _pv_config and _pv_config.tables else None
    
    geometries = []
    if _current_geojson and table_config:
        features = _current_geojson.get("features", [])
        for i, feature in enumerate(features):
            geoms = generate_pv_geometry(feature, table_config, f"table_{i}")
            geometries.extend(geoms)
            
    projected_polygons = project_geometry(request.camera, geometries)
    
    return PhotomontageResult(
        photo_id=request.photo_id,
        camera=request.camera,
        polygons=projected_polygons,
        warnings=[] if geometries else ["No PV geometry available to project"]
    )
