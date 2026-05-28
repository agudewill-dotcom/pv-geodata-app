"""Service for extracting camera parameters from EXIF."""

import os
from typing import Optional
import exifread
from models.camera_schemas import CameraModel

def extract_camera_model(photo_path: str, photo_id: str) -> CameraModel:
    """Extract EXIF data and generate a basic CameraModel."""
    lat, lon, alt = 0.0, 0.0, 1.5
    yaw_deg = 180.0
    focal_length = 35.0
    width, height = 1920, 1080
    
    if os.path.exists(photo_path):
        with open(photo_path, 'rb') as f:
            tags = exifread.process_file(f, details=False)
            
            # Simple fallback extraction, more robust extraction in exif_service
            # This is an MVP stub for CameraModel specifically
            if 'Image ImageWidth' in tags:
                width = int(str(tags['Image ImageWidth']))
            elif 'EXIF ExifImageWidth' in tags:
                width = int(str(tags['EXIF ExifImageWidth']))
                
            if 'Image ImageLength' in tags:
                height = int(str(tags['Image ImageLength']))
            elif 'EXIF ExifImageLength' in tags:
                height = int(str(tags['EXIF ExifImageLength']))
                
            if 'GPS GPSImgDirection' in tags:
                try:
                    val = tags['GPS GPSImgDirection'].values[0]
                    yaw_deg = float(val.num) / float(val.den) if val.den != 0 else float(val.num)
                except Exception:
                    pass
                    
            if 'EXIF FocalLength' in tags:
                try:
                    val = tags['EXIF FocalLength'].values[0]
                    focal_length = float(val.num) / float(val.den) if val.den != 0 else float(val.num)
                except Exception:
                    pass

    return CameraModel(
        photo_id=photo_id,
        latitude=lat,
        longitude=lon,
        camera_height_above_ground_m=alt,
        yaw_deg=yaw_deg,
        pitch_deg=0.0,
        roll_deg=0.0,
        image_width=width,
        image_height=height,
        focal_length_mm=focal_length,
        horizontal_fov_deg=60.0,
        is_calibrated=False,
        calibration_points=[]
    )
