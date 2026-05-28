import React, { useState, useCallback, useEffect, Component, ErrorInfo, ReactNode } from 'react';
import {
  Camera, Globe, TrendingUp, FileText, Settings,
} from 'lucide-react';
import * as api from './api/geodataApi';
import type {
  TabId,
  PhotoPoint,
  ProjectBBox,
  GeoJSONFeatureCollection,
  GeodataStatus,
  ElevationStats,
  TerrainProfile as TerrainProfileType,
  VisibilityResult,
} from './types';

// ── Error Boundary ─────────────────────────────────────────────────────────
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App crash:', error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 40, color: '#ef4444', fontFamily: 'Inter, sans-serif', background: '#020617', minHeight: '100vh' }}>
          <h2 style={{ color: '#f8fafc', marginBottom: 16 }}>Something went wrong</h2>
          <pre style={{ fontSize: 13, color: '#f59e0b', whiteSpace: 'pre-wrap' }}>
            {this.state.error.message}
          </pre>
          <pre style={{ fontSize: 11, color: '#94a3b8', whiteSpace: 'pre-wrap', marginTop: 12 }}>
            {this.state.error.stack}
          </pre>
          <button
            onClick={() => { this.setState({ error: null }); window.location.reload(); }}
            style={{ marginTop: 20, padding: '8px 16px', background: '#10b981', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ── Lazy-load heavy components ─────────────────────────────────────────────
const MapView = React.lazy(() => import('./components/MapView'));
const PhotoUpload = React.lazy(() => import('./components/PhotoUpload'));
const ProjectFileUpload = React.lazy(() => import('./components/ProjectFileUpload'));
const PVConfigPanel = React.lazy(() => import('./components/PVConfigPanel'));
const GeodataPanel = React.lazy(() => import('./components/GeodataPanel'));
const ManualOverride = React.lazy(() => import('./components/ManualOverride'));
const TerrainProfile = React.lazy(() => import('./components/TerrainProfile'));
const VisibilityResults = React.lazy(() => import('./components/VisibilityResults'));
const ReportSection = React.lazy(() => import('./components/ReportSection'));
const PhotomontagePage = React.lazy(() => import('./components/PhotomontagePage'));
const PhotoOverlayViewer = React.lazy(() => import('./components/PhotoOverlayViewer'));

const TABS: { id: TabId; label: string; icon: typeof Camera }[] = [
  { id: 'upload', label: 'Upload', icon: Camera },
  { id: 'config', label: 'PV Config', icon: Settings },
  { id: 'geodata', label: 'Geodata', icon: Globe },
  { id: 'analysis', label: 'Analysis', icon: TrendingUp },
  { id: 'report', label: 'Report', icon: FileText },
  { id: 'photomontage', label: 'Photomontage', icon: Camera },
];

function Loading() {
  return <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>Loading…</div>;
}

function AppInner() {
  const [activeTab, setActiveTab] = useState<TabId>('upload');
  const [backendOnline, setBackendOnline] = useState(false);

  // Data state
  const [photoPoints, setPhotoPoints] = useState<PhotoPoint[]>([]);
  const [kmlGeojson, setKmlGeojson] = useState<GeoJSONFeatureCollection | null>(null);
  const [kmlFeatureNames, setKmlFeatureNames] = useState<string[]>([]);
  const [projectBbox, setProjectBbox] = useState<ProjectBBox | null>(null);
  const [detectedState, setDetectedState] = useState<string | null>(null);
  const [geodataStatus, setGeodataStatus] = useState<GeodataStatus | null>(null);
  const [elevationStats, setElevationStats] = useState<ElevationStats | null>(null);
  const [terrainProfile, setTerrainProfile] = useState<TerrainProfileType | null>(null);
  const [visibilityResults, setVisibilityResults] = useState<VisibilityResult[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // WMS state
  const [wmsUrl, setWmsUrl] = useState<string | null>(null);
  const [wmsLayers, setWmsLayers] = useState<string[]>([]);
  const [wmsCrs, setWmsCrs] = useState('EPSG:25832');
  const [wmsAttribution, setWmsAttribution] = useState('');

  // Health check
  useEffect(() => {
    const check = () => api.healthCheck().then(setBackendOnline);
    check();
    const interval = setInterval(check, 15000);
    return () => clearInterval(interval);
  }, []);

  // ── Photo upload handler ─────────────────────────────────────────────────
  const handlePhotosUploaded = useCallback(async (points: PhotoPoint[], photoWarnings: string[]) => {
    setPhotoPoints(points);
    setWarnings(prev => [...prev, ...photoWarnings]);

    const gpsPoints = points.filter(p => p.has_gps);
    if (gpsPoints.length > 0) {
      try {
        const resp = await api.detectProject(points);
        if (resp.bbox) {
          setProjectBbox(resp.bbox);
          setDetectedState(resp.detected_state || null);
          setGeodataStatus(resp.status);
          setActiveTab('geodata');
        }
      } catch (err: any) {
        setWarnings(prev => [...prev, `Detection failed: ${err.message}`]);
      }
    }
  }, []);

  // ── KML/KMZ upload handler ───────────────────────────────────────────────
  const handleKmlUploaded = useCallback(async (geojson: GeoJSONFeatureCollection, bbox: any, featureNames: string[]) => {
    setKmlGeojson(geojson);
    setKmlFeatureNames(featureNames);
    
    // Auto-detect if we have photos + kml
    if (photoPoints.some(p => p.has_gps)) {
      try {
        const resp = await api.detectProject(photoPoints);
        if (resp.bbox) {
          setProjectBbox(resp.bbox);
          setDetectedState(resp.detected_state || null);
          setGeodataStatus(resp.status);
        }
      } catch { /* ignore */ }
    } else if (bbox) {
       setProjectBbox({
         ...bbox,
         centroid_lat: (bbox.min_lat + bbox.max_lat) / 2,
         centroid_lon: (bbox.min_lon + bbox.max_lon) / 2,
         epsg_code: 'EPSG:4326',
         buffer_m: 0,
         bbox_projected: null,
       });
    }
  }, [photoPoints]);

  const handleKmlGeometryUpdated = useCallback(async (newGeojson: GeoJSONFeatureCollection) => {
    setKmlGeojson(newGeojson);
    try {
      const resp = await api.updateProjectGeometry(newGeojson);
      if (resp.bbox) {
         setProjectBbox(resp.bbox);
      }
    } catch { /* ignore */ }
  }, []);

  // ── Fetch geodata ────────────────────────────────────────────────────────
  const handleFetchGeodata = useCallback(async () => {
    if (!projectBbox) return;
    setIsLoading(true);
    try {
      const resp = await api.fetchGeodata();
      setGeodataStatus(resp.status);

      if (resp.orthophoto?.wms_url) {
        setWmsUrl(resp.orthophoto.wms_url);
        setWmsLayers(resp.orthophoto.layers || []);
        setWmsCrs(resp.orthophoto.crs || 'EPSG:25832');
        setWmsAttribution(resp.orthophoto.attribution || '');
      }

      if (resp.elevation?.stats) {
        setElevationStats(resp.elevation.stats);
      }

      setWarnings(resp.warnings || []);

      const gpsPoints = photoPoints.filter(p => p.has_gps);
      if (gpsPoints.length > 0 && resp.elevation?.raster_path) {
        const firstPoint = gpsPoints[0];
        const profileResp = await api.getTerrainProfile(
          firstPoint.lat, firstPoint.lon,
          projectBbox.centroid_lat, projectBbox.centroid_lon,
        );
        setTerrainProfile(profileResp);

        const visResults: VisibilityResult[] = [];
        for (const pt of gpsPoints.slice(0, 10)) {
          try {
            const vis = await api.checkVisibility(
              pt.lat, pt.lon,
              projectBbox.centroid_lat, projectBbox.centroid_lon,
            );
            vis.camera_point = pt;
            visResults.push(vis);
          } catch { /* ignore */ }
        }
        setVisibilityResults(visResults);
      }
    } catch (err: any) {
      setWarnings(prev => [...prev, `Geodata fetch failed: ${err.message}`]);
    } finally {
      setIsLoading(false);
    }
  }, [projectBbox, photoPoints]);

  // ── Refresh ──────────────────────────────────────────────────────────────
  const handleRefresh = useCallback(async () => {
    if (photoPoints.some(p => p.has_gps)) {
      try {
        const resp = await api.detectProject(photoPoints);
        if (resp.bbox) {
          setProjectBbox(resp.bbox);
          setDetectedState(resp.detected_state || null);
          setGeodataStatus(resp.status);
        }
      } catch { /* ignore */ }
    }
  }, [photoPoints]);

  const handleClearCache = useCallback(async () => {
    try {
      await api.clearCache();
      setWarnings(prev => [...prev, 'Cache cleared.']);
    } catch { /* ignore */ }
  }, []);

  const handleOverrideChanged = useCallback(() => {
    handleFetchGeodata();
  }, [handleFetchGeodata]);

  return (
    <div className="app-layout">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <header className="app-header">
        <h1>
          <span className="accent-bar" />
          PV Geodata
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 11 }}>
          {detectedState && (
            <span className="badge badge-success">{detectedState}</span>
          )}
          {projectBbox && projectBbox.epsg_code && (
            <span className="badge badge-neutral">{projectBbox.epsg_code}</span>
          )}
        </div>
      </header>

      {/* ── Main ──────────────────────────────────────────────────────────── */}
      <div className="app-main">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="sidebar-tabs">
            {TABS.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  className={`sidebar-tab ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="sidebar-content">
            <React.Suspense fallback={<Loading />}>
              {activeTab === 'upload' && (
                <>
                  <PhotoUpload
                    photoPoints={photoPoints}
                    onPhotosUploaded={handlePhotosUploaded}
                    onClear={() => { setPhotoPoints([]); setProjectBbox(null); }}
                  />
                  <ProjectFileUpload 
                    geojson={kmlGeojson} 
                    featureNames={kmlFeatureNames}
                    onKmlUploaded={handleKmlUploaded} 
                    onClear={() => { setKmlGeojson(null); setKmlFeatureNames([]); api.clearProjectGeometry(); }}
                  />
                </>
              )}
              
              {activeTab === 'config' && (
                 <PVConfigPanel onConfigChanged={() => {}} />
              )}

              {activeTab === 'geodata' && (
                <>
                  <GeodataPanel
                    geodataStatus={geodataStatus}
                    elevationStats={elevationStats}
                    projectBbox={projectBbox}
                    detectedState={detectedState}
                    isLoading={isLoading}
                    onFetchGeodata={handleFetchGeodata}
                    onRefresh={handleRefresh}
                    onClearCache={handleClearCache}
                  />
                  <ManualOverride
                    overrideActive={geodataStatus?.override_active || false}
                    onOverrideChanged={handleOverrideChanged}
                  />
                </>
              )}

              {activeTab === 'analysis' && (
                <>
                  <TerrainProfile profile={terrainProfile} />
                  <VisibilityResults results={visibilityResults} />
                </>
              )}

              {activeTab === 'report' && (
                <ReportSection />
              )}
            </React.Suspense>
          </div>
        </aside>

        <main className="relative flex-1 bg-slate-900 overflow-hidden flex flex-col">
          {activeTab === 'photomontage' && (
            <div className="absolute inset-0 flex z-20 bg-slate-950">
              <React.Suspense fallback={<Loading />}>
                <PhotomontagePage photoPoints={photoPoints} />
              </React.Suspense>
            </div>
          )}
        </main>

        {/* Map */}
        <React.Suspense fallback={<div className="map-container" style={{ background: 'var(--bg-base)' }} />}>
          <MapView
            photoPoints={photoPoints}
            projectBbox={projectBbox}
            kmlGeojson={kmlGeojson}
            onKmlGeometryUpdated={handleKmlGeometryUpdated}
            wmsUrl={wmsUrl}
            wmsLayers={wmsLayers}
            wmsCrs={wmsCrs}
            wmsAttribution={wmsAttribution}
          />
        </React.Suspense>
      </div>

      {/* ── Status Bar ────────────────────────────────────────────────────── */}
      <div className="status-bar">
        <div className="status-item">
          <div className={`dot ${backendOnline ? 'connected' : 'disconnected'}`} />
          {backendOnline ? 'API Connected' : 'API Offline'}
        </div>
        {projectBbox && projectBbox.centroid_lat !== undefined && (
          <div className="status-item">
            {projectBbox.epsg_code || 'WGS84'} ·
            {projectBbox.centroid_lat.toFixed(4)}, {projectBbox.centroid_lon.toFixed(4)}
          </div>
        )}
        {photoPoints.length > 0 && (
          <div className="status-item">
            {photoPoints.filter(p => p.has_gps).length} / {photoPoints.length} photos with GPS
          </div>
        )}
        <div className="status-item" style={{ marginLeft: 'auto' }}>
          PV Geodata v1.0
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}
