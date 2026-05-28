""""DXF/DWG CAD file parsing service.

Uses ezdxf to extract geometry extents and detect georeferencing.
For DWG files, attempts conversion via ODA File Converter or ezdxf's
odafc addon. Falls back with a clear error if conversion is unavailable.
"""

from __future__ import annotations

import io
import logging
import math
import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Optional

import ezdxf

from models.schemas import CadExtent

logger = logging.getLogger(__name__)

# Coordinate magnitude thresholds for georeferencing detection
# UTM coordinates in Germany are typically 200_000â900_000 easting, 5_000_000â6_200_000 northing
_UTM_EASTING_MIN = 100_000
_UTM_NORTHING_MIN = 4_000_000
_UTM_NORTHING_MAX = 7_000_000


def _is_likely_georeferenced(min_x: float, min_y: float, max_x: float, max_y: float) -> bool:
    """Heuristic: check if coordinates look like UTM or geographic."""
    # Check for UTM-like coordinates
    if (_UTM_EASTING_MIN < min_x < 1_000_000 and
            _UTM_NORTHING_MIN < min_y < _UTM_NORTHING_MAX):
        return True

    # Check for geographic coordinates (lat/lon range)
    if (-180 <= min_x <= 180 and -90 <= min_y <= 90 and
            -180 <= max_x <= 180 and -90 <= max_y <= 90):
        # Only if the extent is reasonable (not the entire world)
        if (max_x - min_x) < 5 and (max_y - min_y) < 5:
            return True

    return False


def _detect_crs_from_header(doc: ezdxf.document.Drawing) -> Optional[str]:
    """Try to detect CRS from DXF header variables."""
    try:
        # Check for $PROJNAME or custom variables
        header = doc.header
        # AutoCAD GIS uses CSTYPE header variable
        for var_name in ("$CSTYPE", "$PROJNAME"):
            try:
                val = header[var_name]
                if val:
                    return str(val)
            except (ezdxf.DXFKeyError, KeyError):
                continue
    excep
<truncated 7464 bytes>