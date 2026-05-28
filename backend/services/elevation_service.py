""""Elevation data fetching, terrain profile, and line-of-sight analysis.

Supports:
- WCS from German state services
- Local SRTM .hgt files
- Copernicus DEM COG (fallback)
"""

from __future__ import annotations

import logging
import math
import struct
from pathlib import Path
from typing import Optional

import numpy as np
import rasterio
from rasterio.transform import from_bounds
from scipy.interpolate import RegularGridInterpolator

from models.enums import VisibilityClass
from models.schemas import (
    ElevationConfig,
    ElevationStats,
    ProjectBBox,
    StateGeoConfig,
    TerrainProfile,
    TerrainProfilePoint,
    VisibilityResult,
)
from services.cache_service import CacheService
from services.crs_service import reproject_point, wgs84_to_projected

logger = logging.getLogger(__name__)

# ââ SRTM helpers ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

_SRTM_TILE_SIZE = 3601  # SRTM GL1 (1 arc-second) = 3601Ã3601 samples per tile


def _srtm_tile_name(lat: float, lon: float) -> str:
    """Compute SRTM .hgt tile filename for a coordinate.

    E.g. N51E012.hgt for lat=51.3, lon=12.7
    """
    lat_int = int(math.floor(lat))
    lon_int = int(math.floor(lon))
    ns = "N" if lat_int >= 0 else "S"
    ew = "E" if lon_int >= 0 else "W"
    return f"{ns}{abs(lat_int):02d}{ew}{abs(lon_int):03d}.hgt"


def _read_srtm_tile(tile_path: Path) -> Optional[np.ndarray]:
    """Read a raw SRTM .hgt file into a numpy array."""
    if not tile_path.exists():
        return None

    file_size = tile_path.stat().st_size
    if file_size == _SRTM_TILE_SIZE * _SRTM_TILE_SIZE * 2:
        size = _SRTM_TILE_SIZE
    elif file_size == 1201 * 1201 * 2:  # SRTM3
        size = 1201
    else:
        logger.warning("Unexpected SRTM file size: %d for %s", file_size, tile_path)
        
<truncated 17235 bytes>