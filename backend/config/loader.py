""""Load and parse the YAML geodata source configuration."""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Optional

import yaml

from models.schemas import ElevationConfig, OrthophotoConfig, StateGeoConfig

logger = logging.getLogger(__name__)

_CONFIG_PATH = Path(__file__).parent / "state_geodata_sources.yaml"


class GeoConfigRegistry:
    """Registry holding all state geodata configurations."""

    def __init__(self) -> None:
        self.states: dict[str, StateGeoConfig] = {}
        self.fallback: Optional[StateGeoConfig] = None
        self.srtm_local_dir: Optional[str] = None
        self.defaults: dict = {}

    def get_state_config(self, state_key: str) -> Optional[StateGeoConfig]:
        """Return config for a state key, e.g. 'nrw'."""
        return self.states.get(state_key)

    def get_fallback(self) -> Optional[StateGeoConfig]:
        """Return the fallback (Copernicus / SRTM) config."""
        return self.fallback

    def list_states(self) -> list[str]:
        """Return all configured state keys."""
        return list(self.states.keys())


def _parse_orthophoto(data: dict) -> OrthophotoConfig:
    return OrthophotoConfig(
        type=data.get("type", "wms"),
        url=data.get("url", ""),
        layers=data.get("layers", []),
        crs=data.get("crs", "EPSG:25832"),
        max_width=data.get("max_width", 4096),
        max_height=data.get("max_height", 4096),
        format=data.get("format", "image/png"),
        attribution=data.get("attribution", ""),
    )


def _parse_elevation(data: dict) -> ElevationConfig:
    return ElevationConfig(
        type=data.get("type", "wcs"),
        url=data.get("url", ""),
        coverage_id=data.get("coverage_id", ""),
        crs=data.get("crs", "EPSG:25832"),
        resolution_m=data.get("resolution_m", 1.0),
        format=data.get("format", "image/tiff"),
        attribution=data.get("attribution", ""),
    )


def load_config(path: Path = _CONFIG_PATH) -> GeoConfigRegistry:
    """Load config from YAML."""
    registry = GeoConfigRegistry()

    if not path.exists():
        logger.warning(f"Config file not found at {path}. Using empty registry.")
        return registry

    with open(path, "r", encoding="utf-8") as f:
        data = yaml.safe_load(f)

    if not data:
        return registry

    registry.defaults = data.get("defaults", {})
    registry.srtm_local_dir = data.get("global_fallback", {}).get("srtm_local_dir")

    fb_data = data.get("global_fallback", {})
    if fb_data:
        registry.fallback = StateGeoConfig(
            state_id="fallback",
            name="Global Fallback",
            orthophoto=_parse_orthophoto(fb_data.get("orthophoto", {})),
            elevation=_parse_elevation(fb_data.get("elevation", {})),
        )

    states_data = data.get("states", {})
    for state_id, s_data in states_data.items():
        registry.states[state_id] = StateGeoConfig(
            state_id=state_id,
            name=s_data.get("name", state_id),
            orthophoto=_parse_orthophoto(s_data.get("orthophoto", {})),
            elevation=_parse_elevation(s_data.get("elevation", {})),
        )

    return registry