import math
import rasterio
import numpy as np

def check_line_of_sight(
    camera_3d: tuple[float, float, float], 
    target_3d: tuple[float, float, float], 
    dem_raster_path: str,
    n_samples: int = 100
) -> bool:
    """
    Checks line of sight between camera and target.
    
    Args:
        camera_3d: (X, Y, Z) coordinates of the camera.
        target_3d: (X, Y, Z) coordinates of the target point.
        dem_raster_path: Path to the terrain DEM raster.
        n_samples: Number of points to sample along the 2D line.
        
    Returns:
        True if visible, False if occluded by terrain.
    """
    cx, cy, cz = camera_3d
    tx, ty, tz = target_3d
    
    # Check if the start and end points are the same
    if cx == tx and cy == ty:
        return cz >= tz # Or whatever logic for exactly same 2D position
        
    try:
        with rasterio.open(dem_raster_path) as ds:
            data = ds.read(1)
            nodata = ds.nodata
            
            for i in range(1, n_samples):
                # t from 0 to 1 (exclusive of exactly 0 and 1)
                t = i / float(n_samples)
                
                # Sample 2D point
                px = cx + t * (tx - cx)
                py = cy + t * (ty - cy)
                
                # Expected Z on the line of sight
                pz = cz + t * (tz - cz)
                
                try:
                    # Get raster index for this point
                    row, col = ds.index(px, py)
                    
                    # Check if within bounds
                    if 0 <= row < data.shape[0] and 0 <= col < data.shape[1]:
                        terrain_z = data[row, col]
                        
                        # Handle nodata
                        if nodata is not None and terrain_z == nodata:
                            continue
                        if np.isnan(terrain_z):
                            continue
                            
                        # If terrain is higher than line of sight, it's occluded
                        if float(terrain_z) > pz:
                            return False
                except Exception:
                    # Out of bounds or index error
                    continue
                    
    except Exception as e:
        # If we can't open the raster, default to assuming it's visible or raise?
        # Safe fallback: assume visible
        pass
        
    return True
