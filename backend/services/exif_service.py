""""Extract GPS coordinates from photo EXIF metadata."""

from __future__ import annotations

import io
import logging
from datetime import datetime
from typing import Optional

import exifread

from models.schemas import PhotoPoint

logger = logging.getLogger(__name__)


def _dms_to_decimal(dms_values, ref: str) -> Optional[float]:
    try:
        d = float(dms_values[0])
        m = float(dms_values[1])
        s = float(dms_values[2])
        decimal = d + m / 60.0 + s / 3600.0
        if ref in ("S", "W"):
            decimal = -decimal
        return decimal
    except (IndexError, ValueError, TypeError):
        return None


def _extract_exif_gps(file_bytes: bytes) -> dict:
    tags = exifread.process_file(io.BytesIO(file_bytes), details=False)

    lat = lon = alt = None
    timestamp = None

    lat_tag = tags.get("GPS GPSLatitude")
    lat_ref = tags.get("GPS GPSLatitudeRef")
    if lat_tag and lat_ref:
        lat = _dms_to_decimal(lat_tag.values, str(lat_ref))

    lon_tag = tags.get("GPS GPSLongitude")
    lon_ref = tags.get("GPS GPSLongitudeRef")
    if lon_tag and lon_ref:
        lon = _dms_to_decimal(lon_tag.values, str(lon_ref))

    alt_tag = tags.get("GPS GPSAltitude")
    if alt_tag:
        try:
            alt = float(alt_tag.values[0])
            alt_ref = tags.get("GPS GPSAltitudeRef")
            if alt_ref and int(str(alt_ref)) == 1:
                alt = -alt
        except Exception:
            pass

    date_tag = tags.get("EXIF DateTimeOriginal")
    if date_tag:
        try:
            timestamp = datetime.strptime(str(date_tag), "%Y:%m:%d %H:%M:%S")
        except ValueError:
            pass

    return {"lat": lat, "lon": lon, "alt": alt, "timestamp": timestamp}


async def extract_gps_from_photos(file_data: list[tuple[str, bytes]]) -> tuple[list[PhotoPoint], list[str]]:
    points = []
    warnings = []

    for filename, content in file_data:
        try:
            data = _extract_exif_gps(content)
            if data["lat"] is not None and data["lon"] is not None:
                points.append(
                    PhotoPoint(
                        lat=data["lat"],
                        lon=data["lon"],
                        altitude_m=data["alt"],
                        filename=filename,
                        timestamp=data["timestamp"],
                        has_gps=True,
                    )
                )
            else:
                points.append(
                    PhotoPoint(
                        lat=0.0,
                        lon=0.0,
                        altitude_m=None,
                        filename=filename,
                        timestamp=None,
                        has_gps=False,
                    )
                )
                warnings.append(f"No GPS data found in {filename}")
        except Exception as e:
            logger.error(f"Error parsing EXIF for {filename}: {e}")
            warnings.append(f"Could not parse EXIF for {filename}")
            points.append(
                PhotoPoint(
                    lat=0.0,
                    lon=0.0,
                    altitude_m=None,
                    filename=filename,
                    timestamp=None,
                    has_gps=False,
                )
            )

    return points, warnings