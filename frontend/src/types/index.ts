/* TypeScript interfaces mirroring backend Pydantic models. */

export interface PhotoPoint {
  lat: number;
  lon: number;
  altitude_m: number | null;
  filename: string;
  timestamp: string | null;
  has_gps: boolean;
}

export interface CadExtent {
  min_x: number;
  min_y: number;
  max_x: number;
  max_y: number;
  crs: string | null;
  is_georeferenced: boolean;
  entity_count: number;
  filename: string;
}

export interface PVTableConfig {
  name: string;
  azimuth_deg: number;
  table_width_m: number;
  front_height_m: number;
  back_height_m: number;
  modules_per_table_cols: number;
  modules_per_table_rows: number;
  row_spacing_m: number;
  ground_clearance_m: number;
  front_overhang_m: number;
  post_spacing_m: number;
  post_embedment_m: number;
  tilt_deg: number | null;
  gcr: number | null;
}

export interface PVProjectConfig {
  tables: PVTableConfig[];
  active_table_index: number;
}

export interface ProjectBBox {
  min_lat: number;
  min_lon: number;
  max_lat: number;
  max_lon: number;
  buffer_m: number;
  centroid_lat: number;
  centroid_lon: number;
  epsg_code: string;
  bbox_projected: number[] | null;
}

export interface CacheStatus {
  file_count: number;
  total_size_mb: number;
  categories: Record<string, number>;
}

export interface GeodataStatus {
  detected_state: string | null;
  detected_state_enum: string | null;
  orthophoto_source: string | null;
  orthophoto_url: string | null;
  elevation_source: string | null;
  elevation_url: string | null;
  resolution_m: number | null;
  crs: string;
  fetch_status: FetchStatus;
  cache_status: CacheStatus;
  warnings: string[];
  override_active: boolean;
  orthophoto_attribution: string;
  elevation_attribution: string;
}

export interface ElevationStats {
  min_height: number;
  max_height: number;
  mean_height: number;
  std_height: number;
  resolution_m: number;
  crs: string;
  source: string;
}

export interface TerrainProfilePoint {
  distance_m: number;
  elevation_m: number;
  lat: number;
  lon: number;
}

export interface TerrainProfile {
  points: TerrainProfilePoint[];
  total_distance_m: number;
  min_elevation: number;
  max_elevation: number;
}

export interface VisibilityResult {
  classification: VisibilityClass;
  profile: TerrainProfile | null;
  confidence: number;
  obstruction_distance_m: number | null;
  max_terrain_angle_deg: number | null;
  camera_point: PhotoPoint | null;
  target_lat: number;
  target_lon: number;
  camera_height_m: number;
  target_height_m: number;
}

export interface GeodataReportSection {
  orthophoto_source: string;
  elevation_source: string;
  resolution_m: number | null;
  crs: string;
  access_date: string | null;
  warnings: string[];
  disclaimer: string;
}

export interface GeoJSONFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJSONFeature[];
}

export interface GeoJSONFeature {
  type: 'Feature';
  geometry: {
    type: string;
    coordinates: number[] | number[][] | number[][][];
  };
  properties: Record<string, unknown>;
}

/* ── Enums ────────────────────────────────────────────────────────────────── */

export enum FetchStatus {
  IDLE = 'idle',
  FETCHING = 'fetching',
  COMPLETE = 'complete',
  ERROR = 'error',
  CACHED = 'cached',
}

export enum VisibilityClass {
  CLEAR = 'clear',
  MAY_OBSTRUCT = 'may_obstruct',
  OBSTRUCTED = 'obstructed',
  INSUFFICIENT_DATA = 'insufficient_data',
  LOW_CONFIDENCE = 'low_confidence',
}

/* ── API Response Wrappers ───────────────────────────────────────────────── */

export interface PhotoUploadResponse {
  points: PhotoPoint[];
  total: number;
  with_gps: number;
  without_gps: number;
  warnings: string[];
}

export interface KmlUploadResponse {
  success: boolean;
  geojson: GeoJSONFeatureCollection;
  bbox: ProjectBBox;
  feature_count: number;
  feature_names: string[];
  message: string;
  warnings: string[];
}

export interface DetectResponse {
  bbox: ProjectBBox | null;
  detected_state: string | null;
  detected_state_enum: string | null;
  status: GeodataStatus;
  error?: string;
}

export interface FetchGeodataResponse {
  status: GeodataStatus;
  orthophoto: {
    wms_url: string | null;
    tile_url_template: string | null;
    attribution: string;
    layers: string[];
    crs: string;
  };
  elevation: {
    raster_path: string | null;
    stats: ElevationStats | null;
    source: string;
    is_fallback: boolean;
  };
  warnings: string[];
}

export interface CalibrationPoint {
  id: string;
  pixel_x: number;
  pixel_y: number;
  world_lat: number;
  world_lon: number;
  world_alt_m: number | null;
}

export interface CameraModel {
  photo_id: string;
  latitude: number;
  longitude: number;
  camera_height_above_ground_m: number;
  yaw_deg: number;
  pitch_deg: number;
  roll_deg: number;
  image_width: number;
  image_height: number;
  focal_length_mm: number;
  horizontal_fov_deg: number;
  is_calibrated: boolean;
  calibration_points: CalibrationPoint[];
  
  x_project_crs?: number;
  y_project_crs?: number;
  terrain_height_m?: number;
}

export interface ProjectedPolygon {
  id: string;
  is_visible: boolean;
  distance_to_camera_m: number;
  z_order: number;
  screen_coordinates: number[][];
}

export interface PhotomontageResult {
  photo_id: string;
  camera: CameraModel;
  polygons: ProjectedPolygon[];
  warnings: string[];
}

/* ── App State ───────────────────────────────────────────────────────────── */

export type TabId = 'upload' | 'config' | 'geodata' | 'analysis' | 'report' | 'photomontage';

export interface AppState {
  photoPoints: PhotoPoint[];
  projectBbox: ProjectBBox | null;
  kmlGeojson: GeoJSONFeatureCollection | null;
  kmlFeatureNames: string[];
  pvConfig: PVProjectConfig | null;
  detectedState: string | null;
  geodataStatus: GeodataStatus | null;
  elevationStats: ElevationStats | null;
  terrainProfile: TerrainProfile | null;
  visibilityResults: VisibilityResult[];
  wmsOverlayUrl: string | null;
  wmsLayers: string[];
  wmsCrs: string;
  wmsAttribution: string;
  isLoading: boolean;
  errors: string[];
  warnings: string[];
}
