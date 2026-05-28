"""Service for projecting 3D points into a 2D camera image."""

import math
import numpy as np
import cv2
from models.camera_schemas import CameraModel, ProjectedPolygon
from models.pv_schemas import PVGeometry

def project_geometry(camera: CameraModel, geometries: list[PVGeometry]) -> list[ProjectedPolygon]:
    """Project a list of PV geometries onto the camera view using OpenCV."""
    if not geometries:
        return []

    w = camera.image_width
    h = camera.image_height
    fov_rad = math.radians(camera.horizontal_fov_deg)
    f = (w / 2) / math.tan(fov_rad / 2)
    cx = w / 2
    cy = h / 2
    K = np.array([
        [f, 0, cx],
        [0, f, cy],
        [0, 0, 1]
    ], dtype=np.float32)

    dist_coeffs = np.zeros((4, 1))

    # Camera orientation
    # EXIF Yaw: 0 = North, 90 = East, 180 = South, 270 = West
    # Pitch: Positive usually means looking up or down? Let's assume + looking down, - looking up.
    # Roll: bank left/right.
    yaw = math.radians(camera.yaw_deg)
    pitch = math.radians(camera.pitch_deg)
    roll = math.radians(camera.roll_deg)
    
    # R_base: World (X=East, Y=North, Z=Up) to Camera base (X=Right, Y=Down, Z=Forward)
    # When facing North (yaw=0): Forward=Y, Right=X, Down=-Z
    R_base = np.array([
        [ 1,  0,  0],
        [ 0,  0, -1],
        [ 0,  1,  0]
    ], dtype=np.float32)
    
    # Rotations
    # Yaw: rotate around world Z (up) axis. Positive yaw = clockwise = East = X
    R_yaw = np.array([
        [math.cos(yaw), -math.sin(yaw), 0],
        [math.sin(yaw),  math.cos(yaw), 0],
        [0, 0, 1]
    ], dtype=np.float32)
    
    # Apply yaw to base to get rotated camera axes
    # Actually, it's easier to build extrinsic: X_cam = R * (X_world - T_world)
    # R is the rotation from world to camera.
    # If camera rotates by yaw around Z, the world relative to camera rotates by -yaw.
    R_yaw_inv = np.array([
        [ math.cos(yaw), math.sin(yaw), 0],
        [-math.sin(yaw), math.cos(yaw), 0],
        [0, 0, 1]
    ], dtype=np.float32)
    
    # Pitch around camera X axis
    R_pitch = np.array([
        [1, 0, 0],
        [0, math.cos(pitch), -math.sin(pitch)],
        [0, math.sin(pitch),  math.cos(pitch)]
    ], dtype=np.float32)
    
    # Roll around camera Z axis
    R_roll = np.array([
        [ math.cos(roll), math.sin(roll), 0],
        [-math.sin(roll), math.cos(roll), 0],
        [0, 0, 1]
    ], dtype=np.float32)
    
    R = R_roll @ R_pitch @ R_base @ R_yaw_inv
    rvec, _ = cv2.Rodrigues(R)
    
    tvec = np.array([0, 0, 0], dtype=np.float32)
    
    camera_alt = (camera.terrain_height_m or 0.0) + camera.camera_height_above_ground_m
    lat_scale = 111111.0
    lon_scale = 111111.0 * math.cos(math.radians(camera.latitude))

    projected_polygons = []
    
    for geom in geometries:
        if not geom.vertices_3d:
            continue
            
        obj_pts = []
        for v in geom.vertices_3d:
            # v = [lat, lon, alt]
            dx = (v[1] - camera.longitude) * lon_scale
            dy = (v[0] - camera.latitude) * lat_scale
            dz = v[2] - camera_alt
            obj_pts.append([dx, dy, dz])
            
        obj_pts_np = np.array(obj_pts, dtype=np.float32)
        
        # calculate distances
        dist = np.mean(np.linalg.norm(obj_pts_np, axis=1))
        
        img_pts, _ = cv2.projectPoints(obj_pts_np, rvec, tvec, K, dist_coeffs)
        
        screen_coords = []
        valid = True
        for i, pt in enumerate(img_pts):
            u, v = pt[0]
            # check if point is behind camera
            # X_cam = R * X_world
            p_world = obj_pts_np[i]
            p_cam = R @ p_world
            if p_cam[2] <= 0: # behind camera
                valid = False
            screen_coords.append([float(u), float(v)])
            
        if not valid:
            continue
            
        projected_polygons.append(
            ProjectedPolygon(
                id=geom.id,
                is_visible=True,
                distance_to_camera_m=float(dist),
                z_order=1,
                screen_coordinates=screen_coords
            )
        )
        
    return projected_polygons
