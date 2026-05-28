""""KML/KMZ file parsing service."""

from __future__ import annotations

import io
import logging
import zipfile
import xml.etree.ElementTree as ET
from typing import Optional

from services.layer_classification_service import classify_layer

logger = logging.getLogger(__name__)

_KML_NS = "{http://www.opengis.net/kml/2.2}"
_KML_NS_ALT = "{http://earth.google.com/kml/2.1}"


def _find_any_ns(element: ET.Element, tag: str) -> Optional[ET.Element]:
    for ns in (_KML_NS, _KML_NS_ALT, ""):
        found = element.find(f"{ns}{tag}")
        if found is not None:
            return found
    return None

def _parse_coordinates(coord_text: str) -> list[list[float]]:
    coords = []
    for entry in coord_text.strip().split():
        parts = entry.strip().split(",")
        if len(parts) >= 2:
            try:
                coords.append([float(parts[0]), float(parts[1])])
            except ValueError:
                continue
    return coords

def _extract_geometry(placemark: ET.Element) -> Optional[dict]:
    # Try Polygon
    poly = _find_any_ns(placemark, "Polygon")
    if poly is not None:
        outer = _find_any_ns(poly, "outerBoundaryIs")
        if outer is not None:
            lr = _find_any_ns(outer, "LinearRing")
            if lr is not None:
                coord = _find_any_ns(lr, "coordinates")
                if coord is not None and coord.text:
                    return {"type": "Polygon", "coordinates": [_parse_coordinates(coord.text)]}
    
    # Try LineString
    line = _find_any_ns(placemark, "LineString")
    if line is not None:
        coord = _find_any_ns(line, "coordinates")
        if coord is not None and coord.text:
            return {"type": "LineString", "coordinates": _parse_coordinates(coord.text)}

    # Try Point
    point = _find_any_ns(placemark, "Point")
    if point is not None:
        coord = _find_any_ns(point, "coordinates")
        if coord is not None and coord.text:
            coords = _parse_coordinates(coord.text)
            if coords:
                return {"type": "Point", "coordinates": coords[0]}
                
    return None

def _walk_kml(node: ET.Element, folder_path: str, features: list, feature_names: set):
    tag_clean = node.tag.split("}")[-1]
    
    if tag_clean == "Folder":
        name_el = _find_any_ns(node, "name")
        folder_name = name_el.text.strip() if name_el is not None and name_el.text else "Folder"
        new_path = f"{folder_path}/{folder_name}" if folder_path else folder_name
        for child in node:
            _walk_kml(child, new_path, features, feature_names)
            
    elif tag_clean == "Document":
        for child in node:
            _walk_kml(child, folder_path, features, feature_names)
            
    elif tag_clean == "Placemark":
        geom = _extract_geometry(node)
        if geom:
            name_el = _find_any_ns(node, "name")
            desc_el = _find_any_ns(node, "description")
            style_el = _find_any_ns(node, "styleUrl")
            
            name = name_el.text.strip() if name_el is not None and name_el.text else "Unnamed"
            desc = desc_el.text.strip() if desc_el is not None and desc_el.text else ""
            style = style_el.text.strip() if style_el is not None and style_el.text else ""
            
            # Simple layer classification
            layer_type = classify_layer(name, folder_path, desc)
            
            props = {
                "name": name,
                "folder_path": folder_path,
                "description": desc,
                "style_id": style,
                "assigned_layer_type": layer_type
            }
            
            features.append({
                "type": "Feature",
                "geometry": geom,
                "properties": props
            })
            feature_names.add(name)
            
    else:
        for child in node:
            _walk_kml(child, folder_path, features, feature_names)

def parse_project_file(content: bytes, filename: str) -> dict:
    is_kmz = filename.lower().endswith(".kmz") or content[:4] == b"PK\x03\x04"
    kml_bytes = content

    if is_kmz:
        try:
            with zipfile.ZipFile(io.BytesIO(content)) as zf:
                kml_files = [n for n in zf.namelist() if n.lower().endswith(".kml")]
                if kml_files:
                    kml_bytes = zf.read(kml_files[0])
        except zipfile.BadZipFile:
            return {"feature_count": 0, "warnings": ["Invalid KMZ file"]}

    features = []
    names = set()
    warnings = []
    
    try:
        tree = ET.fromstring(kml_bytes)
        _walk_kml(tree, "", features, names)
    except ET.ParseError as e:
        warnings.append(f"KML XML parse error: {e}")

    # compute bbox
    min_lon, min_lat, max_lon, max_lat = 180.0, 90.0, -180.0, -90.0
    for f in features:
        geom_type = f["geometry"]["type"]
        coords = f["geometry"]["coordinates"]
        
        points_to_check = []
        if geom_type == "Polygon":
            for ring in coords:
                points_to_check.extend(ring)
        elif geom_type == "LineString":
            points_to_check.extend(coords)
        elif geom_type == "Point":
            points_to_check.append(coords)
            
        for lon, lat in points_to_check:
            min_lon = min(min_lon, lon)
            min_lat = min(min_lat, lat)
            max_lon = max(max_lon, lon)
            max_lat = max(max_lat, lat)
                    
    if min_lon > max_lon:
        bbox = None
    else:
        bbox = {
            "min_lat": min_lat, "min_lon": min_lon,
            "max_lat": max_lat, "max_lon": max_lon,
            "buffer_m": 0,
            "centroid_lat": (min_lat + max_lat)/2,
            "centroid_lon": (min_lon + max_lon)/2,
            "epsg_code": "EPSG:25832",
            "bbox_projected": None
        }

    return {
        "geojson": {"type": "FeatureCollection", "features": features},
        "bbox": bbox,
        "feature_count": len(features),
        "feature_names": list(names),
        "warnings": warnings,
    }