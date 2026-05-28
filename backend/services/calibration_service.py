import math
import numpy as np
import cv2
from backend.models.camera_schemas import CameraModel
from backend.services.crs_service import wgs84_to_projected

def extract_euler_from_rvec(rvec: np.ndarray) -> tuple[float, float, float]:
    """Convert OpenCV rotation vector to yaw, pitch, roll in degrees.
    
    Assumes OpenCV camera frame (X=Right, Y=Down, Z=Forward)
    and World frame (X=East, Y=North, Z=Up).
    """
    R, _ = cv2.Rodrigues(rvec)
    R_inv = R.T
    
    # Forward vector in world coordinates
    F = R_inv[:, 2]
    dx, dy, dz = F
    
    # Yaw: Compass bearing (0=North, 90=East)
    yaw_deg = math.degrees(math.atan2(dx, dy)) % 360.0
    
    # Pitch: Angle above horizon (+90=Up, -90=Down)
    pitch_deg = math.degrees(math.asin(max(min(dz, 1.0), -1.0)))
    
    # Roll: Rotation around Forward axis
    # Expected right vector (horizontal)
    R0 = np.cross(F, np.array([0.0, 0.0, 1.0]))
    norm_R0 = np.linalg.norm(R0)
    if norm_R0 < 1e-6:
        # Looking almost straight up or down
        R0 = np.array([1.0, 0.0, 0.0])
    else:
        R0 = R0 / norm_R0
        
    # Expected down vector (zero roll)
    D0 = np.cross(F, R0)
    D0 = D0 / np.linalg.norm(D0)
    
    # Actual down vector
    D_actual = R_inv[:, 1]
    
    # D_actual = cos(roll)*D0 + sin(roll)*R0
    sin_roll = np.dot(R0, D_actual)
    cos_roll = np.dot(D0, D_actual)
    roll_deg = math.degrees(math.atan2(sin_roll, cos_roll))
    
    return yaw_deg, pitch_deg, roll_deg

def build_camera_matrix(camera: CameraModel) -> np.ndarray:
    """Build the 3x3 camera matrix (intrinsics) from CameraModel."""
    w = camera.image_width
    h = camera.image_height
    cx = w / 2.0
    cy = h / 2.0
    
    if camera.focal_length_35mm:
        # 36mm is the width of 35mm film
        fx = (camera.focal_length_35mm / 36.0) * w
        fy = fx # Assume square pixels
    elif camera.horizontal_fov_deg:
        fx = (w / 2.0) / math.tan(math.radians(camera.horizontal_fov_deg) / 2.0)
        fy = fx
    else:
        # Guess 50mm equivalent as fallback
        fx = (50.0 / 36.0) * w
        fy = fx
        
    return np.array([
        [fx, 0, cx],
        [0, fy, cy],
        [0, 0, 1]
    ], dtype=np.float32)

def calibrate_camera(camera: CameraModel) -> CameraModel:
    """Calibrate camera extrinsics using ground control points."""
    if not camera.calibration_points or len(camera.calibration_points) < 4:
        raise ValueError("At least 4 calibration points are required for solvePnP.")
        
    obj_points = []
    img_points = []
    
    # We will need a common CRS for all points. Use the first point to detect the UTM zone.
    first_pt = camera.calibration_points[0]
    _, _, target_crs = wgs84_to_projected(first_pt.world_lat, first_pt.world_lon)
    
    for pt in camera.calibration_points:
        # Convert lat/lon to project CRS (X, Y)
        x, y, _ = wgs84_to_projected(pt.world_lat, pt.world_lon, target_crs)
        z = pt.world_alt_m if pt.world_alt_m is not None else 0.0
        
        obj_points.append([x, y, z])
        img_points.append([pt.pixel_x, pt.pixel_y])
        
    obj_points = np.array(obj_points, dtype=np.float32)
    img_points = np.array(img_points, dtype=np.float32)
    
    camera_matrix = build_camera_matrix(camera)
    dist_coeffs = np.zeros((4, 1), dtype=np.float32) # Assume zero distortion
    
    # Use solvePnP to find rotation and translation vectors
    success, rvec, tvec = cv2.solvePnP(
        obj_points, 
        img_points, 
        camera_matrix, 
        dist_coeffs,
        flags=cv2.SOLVEPNP_ITERATIVE
    )
    
    if not success:
        raise RuntimeError("cv2.solvePnP failed to find a solution.")
        
    # Extract Euler angles from rotation vector
    yaw_deg, pitch_deg, roll_deg = extract_euler_from_rvec(rvec)
    
    # Update camera model with new pose
    camera.yaw_deg = yaw_deg
    camera.pitch_deg = pitch_deg
    camera.roll_deg = roll_deg
    
    # Camera position in world coordinates: T_world = -R_inv * tvec
    R, _ = cv2.Rodrigues(rvec)
    R_inv = R.T
    cam_pos_world = -np.dot(R_inv, tvec).flatten()
    
    camera.x_project_crs = cam_pos_world[0]
    camera.y_project_crs = cam_pos_world[1]
    camera.z_project_crs = cam_pos_world[2]
    
    # Convert project CRS X, Y back to WGS84 for camera lat/lon
    from backend.services.crs_service import projected_to_wgs84
    lat, lon = projected_to_wgs84(cam_pos_world[0], cam_pos_world[1], target_crs)
    
    camera.latitude = lat
    camera.longitude = lon
    camera.altitude_m = cam_pos_world[2]
    camera.is_calibrated = True
    
    return camera
