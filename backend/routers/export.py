"""Export API for photomontage and blender."""

import json
from typing import Any
from fastapi import APIRouter
from models.camera_schemas import CameraModel, ProjectedPolygon

router = APIRouter(prefix="/api/export", tags=["export"])

@router.post("/blender-scene")
async def export_blender_scene(body: dict[str, Any]) -> dict[str, Any]:
    camera_data = body.get("camera", {})
    geometry_data = body.get("geometry", [])
    
    blender_json = {
        "scene": {
            "name": "PV_Photomontage",
            "render_engine": "CYCLES",
            "resolution_x": camera_data.get("image_width", 1920),
            "resolution_y": camera_data.get("image_height", 1080),
        },
        "camera": {
            "fov": camera_data.get("horizontal_fov_deg", 60),
            "focal_length": camera_data.get("focal_length_mm", 35),
            "location": [
                camera_data.get("x_project_crs", 0.0),
                camera_data.get("y_project_crs", 0.0),
                (camera_data.get("terrain_height_m") or 0.0) + camera_data.get("camera_height_above_ground_m", 1.5)
            ],
            "rotation_euler": [
                camera_data.get("pitch_deg", 0.0),
                camera_data.get("roll_deg", 0.0),
                camera_data.get("yaw_deg", 0.0)
            ]
        },
        "pv_tables": []
    }
    
    for geom in geometry_data:
        blender_json["pv_tables"].append({
            "id": geom.get("id"),
            "vertices_3d": geom.get("vertices_3d", []),
            "material": "PV_Module_Standard"
        })
        
    return {
        "success": True,
        "message": "Blender scene JSON generated.",
        "blender_data": blender_json
    }