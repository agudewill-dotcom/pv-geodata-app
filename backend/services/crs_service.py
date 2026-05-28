""""CRS detection, transformation, and UTM zone helpers."""

from __future__ import annotations

import logging
from typing import Optional

from pyproj import Transformer

logger = logging.getLogger(__name__)

# Pre-built transformers (cached by pyproj internally)
_transformers: dict[tuple[str, str], Transformer] = {}


def _get_transformer(from_crs: str, to_crs: str) -> Transformer:
    """Get or create a cached pyproj Transformer."""
    key = (from_crs, to_crs)
    if key not in _transformers:
        _transformers[key] = Transformer.from_crs(
            from_crs, to_crs, always_xy=True
        )
    return _transformers[key]


def detect_utm_zone(lon: float) -> str:
    """Return the appropriate ETRS89/UTM EPSG code for a longitude in Germany.

    Germany spans UTM zones 32N (6Â°â12Â°E) and 33N (12Â°â15Â°E).
    Threshold at 12Â°E.
    """
    if lon >= 12.0:
        return "EPSG:25833"
    return "EPSG:25832"


def reproject_point(
    x: float, y: float, from_crs: str, to_crs: str
) -> tuple[float, float]:
    """Reproject a single point between CRS.

    Args:
        x, y: Input coordinates (lon/lat for geographic, easting/northing for projected).
        from_crs, to_crs: EPSG strings, e.g. 'EPSG:4326'.

    Returns:
        (x, y) in the target CRS.
    """
    if from_crs == to_crs:
        return x, y
    t = _get_transformer(from_crs, to_crs)
    return t.transform(x, y)


def reproject_bbox(
    min_x: float, min_y: float, max_x: float, max_y: float,
    from_crs: str, to_crs: str,
) -> tuple[float, float, float, float]:
    """Reproject a bounding box, transforming all four corners and taking the envelope.

    Returns: (min_x, min_y, max_x, max_y) in the target CRS.
    """
    if from_crs == to_crs:
        return min_x, min_y, max_x, max_y

    t = _get_transformer(from_crs, to_crs)

    corners = [
        (min_x, min_y),
        (max_x, min_y),
        (max_x, max_y),
        (min_x,
<truncated 846 bytes>