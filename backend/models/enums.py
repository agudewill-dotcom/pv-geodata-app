"""Enumerations for the PV Geodata application."""

from enum import Enum


class FederalState(str, Enum):
    """German federal states (Bundesländer)."""
    SCHLESWIG_HOLSTEIN = "schleswig_holstein"
    HAMBURG = "hamburg"
    NIEDERSACHSEN = "niedersachsen"
    BREMEN = "bremen"
    NORDRHEIN_WESTFALEN = "nrw"
    HESSEN = "hessen"
    RHEINLAND_PFALZ = "rheinland_pfalz"
    BADEN_WUERTTEMBERG = "baden_wuerttemberg"
    BAYERN = "bayern"
    SAARLAND = "saarland"
    BERLIN = "berlin"
    BRANDENBURG = "brandenburg"
    MECKLENBURG_VORPOMMERN = "mecklenburg_vorpommern"
    SACHSEN = "sachsen"
    SACHSEN_ANHALT = "sachsen_anhalt"
    THUERINGEN = "thueringen"


class FetchStatus(str, Enum):
    """Status of a geodata fetch operation."""
    IDLE = "idle"
    FETCHING = "fetching"
    COMPLETE = "complete"
    ERROR = "error"
    CACHED = "cached"


class VisibilityClass(str, Enum):
    """Classification of terrain visibility / line-of-sight."""
    CLEAR = "clear"
    MAY_OBSTRUCT = "may_obstruct"
    OBSTRUCTED = "obstructed"
    INSUFFICIENT_DATA = "insufficient_data"
    LOW_CONFIDENCE = "low_confidence"


class DataSourceType(str, Enum):
    """Type of geodata source."""
    WMS = "wms"
    WMTS = "wmts"
    WCS = "wcs"
    COG = "cog"
    LOCAL_FILE = "local_file"
