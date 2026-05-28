/**
 * Typed API client for the PV Geodata backend.
 * All calls go through the Vite proxy (/api → localhost:8100).
 */

import axios from 'axios';
import type {
  PhotoUploadResponse,
  KmlUploadResponse,
  PVTableConfig,
  PVProjectConfig,
  DetectResponse,
  FetchGeodataResponse,
  GeodataStatus,
  ElevationStats,
  TerrainProfile,
  VisibilityResult,
  GeodataReportSection,
  GeoJSONFeatureCollection,
} from '../types';

const baseURL = import.meta.env.VITE_API_URL || '/api';
const api = axios.create({ baseURL, timeout: 120_000 });

/* ── Photos ──────────────────────────────────────────────────────────────── */

export async function uploadPhotos(files: File[]): Promise<PhotoUploadResponse> {
  const form = new FormData();
  files.forEach((f) => form.append('files', f));
  const { data } = await api.post<PhotoUploadResponse>('/photos/upload', form);
  return data;
}

export async function getPhotoPointsGeoJSON(): Promise<GeoJSONFeatureCollection> {
  const { data } = await api.get<GeoJSONFeatureCollection>('/photos/points');
  return data;
}

/* ── Project Files (KML/KMZ) ─────────────────────────────────────────────── */

export async function uploadKml(file: File): Promise<KmlUploadResponse> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post<KmlUploadResponse>('/project/upload-kml', form);
  return data;
}

export async function updateProjectGeometry(geojson: GeoJSONFeatureCollection): Promise<{ success: boolean; bbox: any }> {
  const { data } = await api.post('/project/update-geometry', { geojson });
  return data;
}

export async function clearProjectGeometry(): Promise<{ message: string }> {
  const { data } = await api.delete('/project/clear');
  return data;
}

/* ── PV Configuration ────────────────────────────────────────────────────── */

export async function getPVConfig(): Promise<PVProjectConfig> {
  const { data } = await api.get<PVProjectConfig>('/pv/config');
  return data;
}

export async function savePVConfig(tableIndex: number, config: PVTableConfig): Promise<{ success: boolean; config: PVProjectConfig; message: string }> {
  const { data } = await api.post('/pv/config', { table_index: tableIndex, config });
  return data;
}

/* ── Geodata ─────────────────────────────────────────────────────────────── */

export async function detectProject(
  photoPoints: unknown[],
  bufferM: number = 2000,
  projectCrs?: string,
): Promise<DetectResponse> {
  const { data } = await api.post<DetectResponse>('/geodata/detect', {
    photo_points: photoPoints,
    buffer_m: bufferM,
    project_crs: projectCrs || null,
  });
  return data;
}

export async function fetchGeodata(): Promise<FetchGeodataResponse> {
  const { data } = await api.post<FetchGeodataResponse>('/geodata/fetch');
  return data;
}

export async function getGeodataStatus(): Promise<GeodataStatus> {
  const { data } = await api.get<GeodataStatus>('/geodata/status');
  return data;
}

export async function setCustomWms(
  url: string, layers: string[], crs: string = 'EPSG:25832',
): Promise<{ success: boolean; message: string }> {
  const { data } = await api.post('/geodata/override/wms', { url, layers, crs });
  return data;
}

export async function uploadCustomElevation(file: File): Promise<{ success: boolean; message: string }> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post('/geodata/override/elevation', form);
  return data;
}

export async function clearCache(): Promise<{ cleared: number; message: string }> {
  const { data } = await api.delete('/geodata/cache');
  return data;
}

export async function getReportData(): Promise<GeodataReportSection> {
  const { data } = await api.get<GeodataReportSection>('/geodata/report');
  return data;
}

/* ── Elevation ───────────────────────────────────────────────────────────── */

export async function getElevationStats(): Promise<ElevationStats> {
  const { data } = await api.get<ElevationStats>('/elevation/stats');
  return data;
}

export async function getTerrainProfile(
  startLat: number, startLon: number,
  endLat: number, endLon: number,
): Promise<TerrainProfile> {
  const { data } = await api.post<TerrainProfile>('/elevation/profile', {
    start_lat: startLat, start_lon: startLon,
    end_lat: endLat, end_lon: endLon,
  });
  return data;
}

export async function checkVisibility(
  cameraLat: number, cameraLon: number,
  targetLat: number, targetLon: number,
  cameraHeight: number = 1.5,
  targetHeight: number = 3.0,
): Promise<VisibilityResult> {
  const { data } = await api.post<VisibilityResult>('/elevation/visibility', {
    camera_lat: cameraLat, camera_lon: cameraLon,
    target_lat: targetLat, target_lon: targetLon,
    camera_height_m: cameraHeight,
    target_height_m: targetHeight,
  });
  return data;
}

/* ── Health ───────────────────────────────────────────────────────────────── */

export async function healthCheck(): Promise<boolean> {
  try {
    const { data } = await api.get('/health');
    return data?.status === 'ok';
  } catch {
    return false;
  }
}

export async function projectPhotomontage(photoId: string, camera: any): Promise<any> {
  const { data } = await api.post('/photomontage/project', {
    photo_id: photoId,
    camera: camera
  });
  return data;
}
