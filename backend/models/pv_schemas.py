""""PV module geometry and configuration schemas."""

from __future__ import annotations
from typing import Optional, Any
from pydantic import BaseModel

class PVTableConfig(BaseModel):
    name: str = "Table 1"
    azimuth_deg: float = 180.0
    table_width_m: float = 5.63
    front_height_m: float = 2.1
    back_height_m: float = 3.8
    modules_per_table_cols: int = 5
    modules_per_table_rows: int = 10
    row_spacing_m: float = 3.0
    ground_clearance_m: float = 0.11
    front_overhang_m: float = 0.16
    post_spacing_m: float = 3.0
    post_embedment_m: float = 0.16
    tilt_deg: Optional[float] = None
    gcr: Optional[float] = None

class PVProjectConfig(BaseModel):
    tables: list[PVTableConfig] = [PVTableConfig()]
    active_table_index: int = 0

class PVConfigUpdateRequest(BaseModel):
    table_index: int
    config: PVTableConfig

class PVGeometry(BaseModel):
    id: str
    type: str = "panel" # "panel" or "post"
    vertices_3d: list[list[float]] = []