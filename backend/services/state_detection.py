""""Detect the German federal state from geographic coordinates.

Uses a bundled simplified GeoJSON of state boundaries.
"""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Optional

from shapely.geometry import Point, shape

from models.enums import FederalState

logger = logging.getLogger(__name__)

_GEOJSON_PATH = Path(__file__).parent.parent / "data" / "german_states.geojson"

# Map GeoJSON name â FederalState enum
_NAME_MAP: dict[str, FederalState] = {
    "Schleswig-Holstein": FederalState.SCHLESWIG_HOLSTEIN,
    "Hamburg": FederalState.HAMBURG,
    "Niedersachsen": FederalState.NIEDERSACHSEN,
    "Bremen": FederalState.BREMEN,
    "Nordrhein-Westfalen": FederalState.NORDRHEIN_WESTFALEN,
    "Hessen": FederalState.HESSEN,
    "Rheinland-Pfalz": FederalState.RHEINLAND_PFALZ,
    "Baden-WÃ¼rttemberg": FederalState.BADEN_WUERTTEMBERG,
    "Bayern": FederalState.BAYERN,
    "Saarland": FederalState.SAARLAND,
    "Berlin": FederalState.BERLIN,
    "Brandenburg": FederalState.BRANDENBURG,
    "Mecklenburg-Vorpommern": FederalState.MECKLENBURG_VORPOMMERN,
    "Sachsen": FederalState.SACHSEN,
    "Sachsen-Anhalt": FederalState.SACHSEN_ANHALT,
    "ThÃ¼ringen": FederalState.THUERINGEN,
}

# Loaded features (cached on first call)
_features: Optional[list] = None


def _load_features() -> list:
    global _features
    if _features is not None:
        return _features

    if not _GEOJSON_PATH.exists():
        logger.warning("German states GeoJSON not found at %s", _GEOJSON_PATH)
        _features = []
        return _features

    with open(_GEOJSON_PATH, "r", encoding="utf-8") as fh:
        geojson = json.load(fh)

    _features = geojson.get("features", [])
    logger.info("Loaded %d German state polygons", len(_features))
    return _features


def detect_state_from_coordinates(lat: float, lon: float) -> Optional[FederalState]:
    ""<truncated 1264 bytes>