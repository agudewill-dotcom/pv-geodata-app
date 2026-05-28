""""Orthophoto fetching via WMS/WMTS services.

Fetches map tiles from configured state geodata services and constructs
WMS URLs for the frontend to use as MapLibre raster tile sources.
"""

from __future__ import annotations

import logging
from typing import Optional

import httpx

from models.schemas import OrthophotoConfig, ProjectBBox, StateGeoConfig
from services.cache_service import CacheService
from services.crs_service import reproject_bbox

logger = logging.getLogger(__name__)


def build_wms_tile_url(config: OrthophotoConfig, bbox: ProjectBBox) -> str:
    """Build a WMS GetMap URL template for MapLibre raster tiles.

    MapLibre can consume a WMS URL with {bbox} placeholder.
    """
    layers = ",".join(config.layers) if config.layers else ""
    url = (
        f"{config.url}?"
        f"SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap"
        f"&LAYERS={layers}"
        f"&STYLES="
        f"&CRS={config.crs}"
        f"&SRS={config.crs}"
        f"&BBOX={{bbox-epsg-3857}}"
        f"&WIDTH=256&HEIGHT=256"
        f"&FORMAT={config.format}"
        f"&TRANSPARENT=true"
    )
    return url


def build_wms_getmap_url(
    config: OrthophotoConfig,
    bbox_projected: list[float],
    width: int = 2048,
    height: int = 2048,
) -> str:
    """Build a concrete WMS GetMap URL for a specific bbox and size."""
    layers = ",".join(config.layers) if config.layers else ""
    bbox_str = ",".join(str(v) for v in bbox_projected)
    return (
        f"{config.url}?"
        f"SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap"
        f"&LAYERS={layers}"
        f"&STYLES="
        f"&SRS={config.crs}"
        f"&BBOX={bbox_str}"
        f"&WIDTH={width}&HEIGHT={height}"
        f"&FORMAT={config.format}"
    )


async def fetch_orthophoto_tiles(
    bbox: ProjectBBox,
    state_config: StateGeoConfig,
    cache: CacheService,
) -> dict:
    """Fetch orthophoto data for the project bounding
<truncated 3366 bytes>