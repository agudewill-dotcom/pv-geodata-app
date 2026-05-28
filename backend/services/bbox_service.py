""""Bounding-box calculation from photo points and CAD extents."""

from __future__ import annotations

import logging
from typing import Optional

from models.schemas import CadExtent, PhotoPoint, ProjectBBox
from services.crs_service import (
    detect_utm_zone,
    projected_to_wgs84,
    reproject_bbox,
    wgs84_to_projected,
)

logger = logging.getLogger(__name__)


def build_project_bbox(
    photo_points: list[PhotoPoint],
    cad_extent: Optional[CadExtent] = None,
    buffer_m: float = 2000.0,
    project_crs: Optional[str] = None,
) -> ProjectBBox:
    """Build a project bounding box from photo GPS points and optional CAD extent.

    The bbox is computed in a projected CRS (UTM), buffered, then converted
    back to WGS84 for storage. Both WGS84 and projected coordinates are returned.

    Args:
        photo_points: GPS-bearing photo points.
        cad_extent: Optional CAD file extent (may or may not be georeferenced).
        buffer_m: Buffer to add around the combined extent, in metres.
        project_crs: Force a specific CRS; otherwise auto-detected from centroid.

    Returns:
        ProjectBBox with WGS84 and projected coordinates.
    """
    gps_points = [p for p in photo_points if p.has_gps]

    if not gps_points and (cad_extent is None or not cad_extent.is_georeferenced):
        raise ValueError(
            "Cannot build bounding box: no GPS-bearing photos and no georeferenced CAD."
        )

    # ââ Collect all WGS84 points ââââââââââââââââââââââââââââââââââââââââââ
    lats: list[float] = []
    lons: list[float] = []

    for p in gps_points:
        lats.append(p.lat)
        lons.append(p.lon)

    # Include CAD extent if georeferenced
    if cad_extent and cad_extent.is_georeferenced and cad_extent.crs:
        # Reproject CAD corners to WGS84
        cad_min_lon, cad_min_lat, cad_max_lon, cad_max_lat = reproject_bbox(

<truncated 2179 bytes>