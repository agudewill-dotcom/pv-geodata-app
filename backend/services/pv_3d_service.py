""""3D PV geometry generation service."""

import math
from typing import Optional, Any
from models.pv_schemas import PVTableConfig, PVGeometry

def generate_pv_geometry(
    feature: dict[str, Any],
    config: PVTableConfig,
    feature_id: str
) -> list[PVGeometry]:
    """
    Generate 3D vertices for a PV table and its posts.
    Approximates coordinates in meters relative to center, then converts to lat/lon offsets.
    """
    geom = feature.get("geometry", {})
    geom_type = geom.get("type")
    coords = geom.get("coordinates", [])
    
    if not coords:
        return []
        
    # Find a center point based on geometry
    if geom_type == "Point":
        center_lon, center_lat = coords
    elif geom_type == "LineString":
        center_lon, center_lat = coords[0]
    elif geom_type == "Polygon":
        center_lon, center_lat = coords[0][0]
    else:
        return []

    center_alt = 0.0 # Will be populated by elevation service later

    heading_deg = 180.0 + config.azimuth_deg
    heading_rad = math.radians(heading_deg)
    
    W = config.table_width_m
    slope_length = config.modules_per_table_rows * 1.05
    delta_h = config.back_height_m - config.front_height_m
    if slope_length > delta_h:
        D = math.sqrt(slope_length**2 - delta_h**2)
    else:
        D = 10.0
    
    corners_local = [
        (-W/2, -D/2, config.front_height_m),
        ( W/2, -D/2, config.front_height_m),
        ( W/2,  D/2, config.back_height_m),
        (-W/2,  D/2, config.back_height_m)
    ]
    
    front_post_y = -D/2 + config.front_overhang_m
    back_post_y = D/2 - config.front_overhang_m
    
    def get_z_at_y(y: float) -> float:
        t = (y - (-D/2)) / D
        return config.front_height_m + t * (config.back_height_m - config.front_height_m)
        
    front_z = get_z_at_y(front_post_y)
    back_z = get_z_at_y(back_post_y)
    
    num_posts = max(2, int(W / config.post_spacing_m) + 1)
    if num_posts == 2:
        x_positions = [-config.post_spacing_m/2, config.post_spacing_m/2]
    else:
        start_x = -config.post_spacing_m * (num_posts-1) / 2
        x_positions = [start_x + i * config.post_spacing_m for i in range(num_posts)]
        
    posts_local = []
    for x in x_positions:
        posts_local.append([(x, front_post_y, 0.0), (x, front_post_y, front_z)])
        posts_local.append([(x, back_post_y, 0.0), (x, back_post_y, back_z)])
        
    rot_rad = math.radians(config.azimuth_deg)
    cos_r = math.cos(-rot_rad) 
    sin_r = math.sin(-rot_rad)
    
    lat_scale = 111111.0
    lon_scale = 111111.0 * math.cos(math.radians(center_lat))
    
    def transform(x, y, z):
        rx = x * cos_r - y * sin_r
        ry = x * sin_r + y * cos_r
        glat = center_lat + (ry / lat_scale)
        glon = center_lon + (rx / lon_scale)
        galt = center_alt + z
        return [glat, glon, galt]
        
    panel_global = [transform(x, y, z) for x, y, z in corners_local]
    
    geometries = []
    geometries.append(PVGeometry(
        id=f"{feature_id}_panel",
        type="panel",
        vertices_3d=panel_global
    ))
    
    for i, post_line in enumerate(posts_local):
        geometries.append(PVGeometry(
            id=f"{feature_id}_post_{i}",
            type="post",
            vertices_3d=[transform(x, y, z) for x, y, z in post_line]
        ))
        
    return geometries