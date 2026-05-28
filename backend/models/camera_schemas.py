""""Camera model and photomontage schemas."""

from __future__ import annotations
from typing import Optional, Any
from pydantic import BaseModel

class CalibrationPoint(BaseModel):
    id: str = "point"
    pixel_x: float
    pixel_y: float
    world_lat: float
    world_lon: float
    world_alt_m: Optional[float] = None

class CameraModel(BaseModel):
    photo_id: str
    latitude: float
    longitude: float
    camera_height_above_ground_m: float = 1.5
    yaw_deg: float = 0.0
    pitch_deg: float = 0.0
    roll_deg: float = 0.0
    image_width: int
    image_height: int
    focal_length_mm: float = 35.0
    horizontal_fov_deg: float = 60.0
    is_calibrated: bool = False
    calibration_points: list[CalibrationPoint] = []
    
    x_project_crs: Optional[float] = None
    y_project_crs: Optional[float] = None
    terrain_height_m: Optional[float] = None

class ProjectedPolygon(BaseModel):
    id: str
    is_visible: bool
    distance_to_camera_m: float
    z_order: int
    screen_coordinates: list[list[float]]

class PhotomontageResult(BaseModel):
    photo_id: str
    camera: CameraModel
    polygons: list[ProjectedPolygon]
    warnings: list[str] = []