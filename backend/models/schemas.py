""""Pydantic v2 schemas for the PV Geodata application."""

from __future__ import annotations

from datetime import datetime
from typing import Optional, Any

from pydantic import BaseModel, Field

from .enums import DataSourceType, FederalState, FetchStatus, VisibilityClass


class PhotoPoint(BaseModel):
    lat: float = Field(..., description="Latitude in WGS84")
    lon: float = Field(..., description="Longitude in WGS84")
    altitude_m: Optional[float] = Field(None, description="Altitude in metres (from EXIF)")
    filename: str
    timestamp: Optional[datetime] = None
    has_gps: bool = True

class CadExtent(BaseModel):
    min_x: float
    min_y: float
    max_x: float
    max_y: float
    crs: Optional[str] = None
    is_georeferenced: bool = False
    entity_count: int = 0
    filename: str = ""

class ProjectBBox(BaseModel):
    min_lat: float
    min_lon: float
    max_lat: float
    max_lon: float
    buffer_m: float = 2000.0
    centroid_lat: float
    centroid_lon: float
    epsg_code: str = "EPSG:25832"
    bbox_projected: Optional[list[float]] = Field(None)

class OrthophotoConfig(BaseModel):
    type: str = "wms"
    url: str
    layers: list[str] = []
    crs: str = "EPSG:25832"
    max_width: int = 4096
    max_height: int = 4096
    format: str = "image/png"
    attribution: str = ""

class ElevationConfig(BaseModel):
    type: str = "wcs"
    url: str
    coverage_id: str = ""
    crs: str = "EPSG:25832"
    resolution_m: float = 1.0
    format: str = "image/tiff"
    attribution: str = ""

class StateGeoConfig(BaseModel):
    state_id: str
    name: str
    orthophoto: OrthophotoConfig
    elevation: ElevationConfig

class CacheStatus(BaseModel):
    file_count: int
    total_size_mb: float
    categories: dict[str, int]

class GeodataStatus(BaseModel):
    detected_state: Optional[str] = None
    detected_state_enum: Optional[str] = None
    orthophoto_source: Optional[str] = None
    orthophoto_url: Optional[str] = None
    elevation_source: Optional[str] = None
    elevation_url: Optional[str] = None
    resolution_m: Optional[float] = None
    crs: str
    fetch_status: FetchStatus
    cache_status: CacheStatus
    warnings: list[str] = []
    override_active: bool = False
    orthophoto_attribution: str = ""
    elevation_attribution: str = ""

class ElevationStats(BaseModel):
    min_height: float
    max_height: float
    mean_height: float
    std_height: float
    resolution_m: float
    crs: str
    source: str

class TerrainProfilePoint(BaseModel):
    distance_m: float
    elevation_m: float
    lat: float
    lon: float

class TerrainProfile(BaseModel):
    points: list[TerrainProfilePoint]
    total_distance_m: float
    min_elevation: float
    max_elevation: float

class VisibilityResult(BaseModel):
    classification: VisibilityClass
    profile: Optional[TerrainProfile] = None
    confidence: float
    obstruction_distance_m: Optional[float] = None
    max_terrain_angle_deg: Optional[float] = None
    camera_point: Optional[PhotoPoint] = None
    target_lat: float
    target_lon: float
    camera_height_m: float
    target_height_m: float

class GeodataReportSection(BaseModel):
    orthophoto_source: str
    elevation_source: str
    resolution_m: Optional[float] = None
    crs: str
    access_date: Optional[str] = None
    warnings: list[str] = []
    disclaimer: str

class GeoJSONFeatureCollection(BaseModel):
    type: str = "FeatureCollection"
    features: list[Any] = []

class GeoJSONFeature(BaseModel):
    type: str = "Feature"
    geometry: dict[str, Any]
    properties: dict[str, Any]

class PhotoUploadResponse(BaseModel):
    points: list[PhotoPoint]
    total: int
    with_gps: int
    without_gps: int
    warnings: list[str]

class KmlUploadResponse(BaseModel):
    success: bool
    geojson: GeoJSONFeatureCollection
    bbox: ProjectBBox
    feature_count: int
    feature_names: list[str]
    message: str
    warnings: list[str]

class DetectRequest(BaseModel):
    photo_points: Optional[list[PhotoPoint]] = None
    cad_extent: Optional[CadExtent] = None

class DetectResponse(BaseModel):
    bbox: Optional[ProjectBBox] = None
    detected_state: Optional[str] = None
    detected_state_enum: Optional[str] = None
    status: GeodataStatus
    error: Optional[str] = None

class FetchGeodataResponse(BaseModel):
    status: GeodataStatus
    orthophoto: dict[str, Any]
    elevation: dict[str, Any]
    warnings: list[str]