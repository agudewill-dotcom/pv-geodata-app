import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { PhotoPoint, ProjectBBox, GeoJSONFeatureCollection } from '../types';

interface Props {
  photoPoints: PhotoPoint[];
  projectBbox: ProjectBBox | null;
  kmlGeojson?: GeoJSONFeatureCollection | null;
  onKmlGeometryUpdated?: (geojson: GeoJSONFeatureCollection) => void;
  wmsUrl: string | null;
  wmsLayers: string[];
  wmsCrs: string;
  wmsAttribution: string;
}

export default function MapView({
  photoPoints,
  projectBbox,
  kmlGeojson,
  onKmlGeometryUpdated,
  wmsUrl,
  wmsLayers,
  wmsCrs,
  wmsAttribution,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const kmlGeojsonRef = useRef<GeoJSONFeatureCollection | null>(null);
  
  // Keep ref updated for keydown handler
  useEffect(() => {
    kmlGeojsonRef.current = kmlGeojson || null;
  }, [kmlGeojson]);

  // Initialize map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      preserveDrawingBuffer: true,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxzoom: 19,
          },
        },
        layers: [
          {
            id: 'osm-tiles',
            type: 'raster',
            source: 'osm',
            minzoom: 0,
            maxzoom: 19,
          },
        ],
      },
      center: [10.4, 51.1],
      zoom: 5.5,
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

    // Arrow key movement handler
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!kmlGeojsonRef.current || !onKmlGeometryUpdated) return;
      
      const step = 0.00001; // Approx 1.1 meters at equator
      let dLon = 0;
      let dLat = 0;
      
      if (e.key === 'ArrowUp') dLat = step;
      else if (e.key === 'ArrowDown') dLat = -step;
      else if (e.key === 'ArrowLeft') dLon = -step;
      else if (e.key === 'ArrowRight') dLon = step;
      else return;
      
      e.preventDefault(); // Prevent page scroll
      
      // Deep clone and shift
      const shifted = JSON.parse(JSON.stringify(kmlGeojsonRef.current)) as GeoJSONFeatureCollection;
      
      const shiftCoords = (coords: any[]) => {
        if (typeof coords[0] === 'number') {
          coords[0] += dLon;
          coords[1] += dLat;
        } else {
          coords.forEach(shiftCoords);
        }
      };
      
      shifted.features.forEach(f => {
        if (f.geometry && f.geometry.coordinates) {
          shiftCoords(f.geometry.coordinates);
        }
      });
      
      onKmlGeometryUpdated(shifted);
    };

    map.getContainer().addEventListener('keydown', handleKeyDown);
    // Make map focusable to receive key events
    map.getContainer().tabIndex = 0;

    mapRef.current = map;

    return () => {
      map.getContainer().removeEventListener('keydown', handleKeyDown);
      map.remove();
      mapRef.current = null;
    };
  }, [onKmlGeometryUpdated]);

  // Update photo markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    const gpsPoints = photoPoints.filter(p => p.has_gps);
    gpsPoints.forEach(pt => {
      const el = document.createElement('div');
      el.style.cssText = `
        display: flex;
        align-items: center;
        gap: 6px;
        cursor: pointer;
      `;
      
      const dot = document.createElement('div');
      dot.style.cssText = `
        width: 12px; height: 12px;
        background: #10b981;
        border: 2px solid #020617;
        border-radius: 50%;
        box-shadow: 0 0 8px rgba(16,185,129,0.5);
        flex-shrink: 0;
      `;

      const tag = document.createElement('div');
      tag.textContent = pt.filename;
      tag.style.cssText = `
        background: rgba(2, 6, 23, 0.85);
        color: #f8fafc;
        font-size: 10px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 4px;
        white-space: nowrap;
        border: 1px solid rgba(16, 185, 129, 0.3);
      `;
      
      el.appendChild(dot);
      el.appendChild(tag);

      const popup = new maplibregl.Popup({ offset: [6, 0], closeButton: false })
        .setHTML(`
          <div style="font-family:Inter,sans-serif;font-size:12px;padding:4px 0;">
            <strong>${pt.filename}</strong><br/>
            <span style="color:#64748b;">
              ${pt.lat.toFixed(5)}, ${pt.lon.toFixed(5)}
              ${pt.altitude_m ? ` · ${pt.altitude_m.toFixed(0)}m` : ''}
            </span>
          </div>
        `);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([pt.lon, pt.lat])
        .setPopup(popup)
        .addTo(map);

      markersRef.current.push(marker);
    });

    if (gpsPoints.length > 0 && !kmlGeojson) {
      const bounds = new maplibregl.LngLatBounds();
      gpsPoints.forEach(p => bounds.extend([p.lon, p.lat]));
      map.fitBounds(bounds, { padding: 60, maxZoom: 14 });
    }
  }, [photoPoints, kmlGeojson]);

  // Update KML GeoJSON layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const sourceId = 'kml-source';
    const fillLayerId = 'kml-fill';
    const lineLayerId = 'kml-line';

    const cleanup = () => {
      try {
        if (map.getStyle()) {
          if (map.getLayer(fillLayerId)) map.removeLayer(fillLayerId);
          if (map.getLayer(lineLayerId)) map.removeLayer(lineLayerId);
          if (map.getSource(sourceId)) map.removeSource(sourceId);
        }
      } catch { /* ignore */ }
    };

    const addKml = () => {
      cleanup();
      if (!kmlGeojson) return;

      map.addSource(sourceId, {
        type: 'geojson',
        data: kmlGeojson as any,
      });

      map.addLayer({
        id: fillLayerId,
        type: 'fill',
        source: sourceId,
        paint: {
          'fill-color': '#3b82f6',
          'fill-opacity': 0.2,
        },
      });

      map.addLayer({
        id: lineLayerId,
        type: 'line',
        source: sourceId,
        paint: {
          'line-color': '#2563eb',
          'line-width': 2,
        },
      });

      // Fit bounds
      const bounds = new maplibregl.LngLatBounds();
      let hasCoords = false;
      
      const extendBounds = (coords: any[]) => {
        if (typeof coords[0] === 'number') {
          bounds.extend([coords[0], coords[1]]);
          hasCoords = true;
        } else {
          coords.forEach(extendBounds);
        }
      };

      kmlGeojson.features.forEach(f => {
        if (f.geometry && f.geometry.coordinates) {
          extendBounds(f.geometry.coordinates);
        }
      });

      if (hasCoords) {
        map.fitBounds(bounds, { padding: 40, maxZoom: 16 });
      }
    };

    if (map.isStyleLoaded()) {
      // If we already have the source, just update the data (avoids flicker when moving)
      if (map.getSource(sourceId)) {
        (map.getSource(sourceId) as maplibregl.GeoJSONSource).setData(kmlGeojson as any);
      } else {
        addKml();
      }
    } else {
      map.on('load', addKml);
    }

    // Only clean up on unmount or if kmlGeojson becomes null
    return () => {
      if (!kmlGeojson) cleanup();
    };
  }, [kmlGeojson]);

  // Update bbox rectangle (only if no KML, as fallback)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const sourceId = 'project-bbox';
    const layerId = 'project-bbox-line';
    const fillLayerId = 'project-bbox-fill';

    const cleanup = () => {
      try {
        if (map.getStyle()) {
          if (map.getLayer(fillLayerId)) map.removeLayer(fillLayerId);
          if (map.getLayer(layerId)) map.removeLayer(layerId);
          if (map.getSource(sourceId)) map.removeSource(sourceId);
        }
      } catch { /* map already removed */ }
    };

    const addBbox = () => {
      cleanup();
      if (!projectBbox || kmlGeojson) return;

      map.addSource(sourceId, {
        type: 'geojson',
        data: {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [[
              [projectBbox.min_lon, projectBbox.min_lat],
              [projectBbox.max_lon, projectBbox.min_lat],
              [projectBbox.max_lon, projectBbox.max_lat],
              [projectBbox.min_lon, projectBbox.max_lat],
              [projectBbox.min_lon, projectBbox.min_lat],
            ]],
          },
          properties: {},
        },
      });

      map.addLayer({
        id: fillLayerId,
        type: 'fill',
        source: sourceId,
        paint: {
          'fill-color': '#10b981',
          'fill-opacity': 0.06,
        },
      });

      map.addLayer({
        id: layerId,
        type: 'line',
        source: sourceId,
        paint: {
          'line-color': '#10b981',
          'line-width': 2,
          'line-dasharray': [4, 3],
          'line-opacity': 0.7,
        },
      });
      
      if (!kmlGeojson && photoPoints.length === 0) {
        map.fitBounds(
          [
            [projectBbox.min_lon, projectBbox.min_lat],
            [projectBbox.max_lon, projectBbox.max_lat],
          ],
          { padding: 40, maxZoom: 14 },
        );
      }
    };

    if (map.isStyleLoaded()) {
      addBbox();
    } else {
      map.on('load', addBbox);
    }

    return cleanup;
  }, [projectBbox, kmlGeojson, photoPoints.length]);

  // WMS overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const wmsSourceId = 'wms-ortho';
    const wmsLayerId = 'wms-ortho-layer';

    const cleanup = () => {
      try {
        if (map.getStyle()) {
          if (map.getLayer(wmsLayerId)) map.removeLayer(wmsLayerId);
          if (map.getSource(wmsSourceId)) map.removeSource(wmsSourceId);
        }
      } catch { /* map already removed */ }
    };

    const addWms = () => {
      cleanup();
      if (!wmsUrl || !wmsLayers.length) return;

      const tileUrl =
        `${wmsUrl}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap` +
        `&LAYERS=${wmsLayers.join(',')}` +
        `&STYLES=&SRS=EPSG:3857` +
        `&BBOX={bbox-epsg-3857}` +
        `&WIDTH=256&HEIGHT=256` +
        `&FORMAT=image/png&TRANSPARENT=true`;

      map.addSource(wmsSourceId, {
        type: 'raster',
        tiles: [tileUrl],
        tileSize: 256,
        attribution: wmsAttribution,
      });

      // Insert below bbox or KML
      const beforeLayer = map.getLayer('kml-fill') ? 'kml-fill' : 
                         map.getLayer('project-bbox-fill') ? 'project-bbox-fill' : undefined;

      map.addLayer({
        id: wmsLayerId,
        type: 'raster',
        source: wmsSourceId,
        paint: { 'raster-opacity': 0.85 },
      }, beforeLayer); 
    };

    if (map.isStyleLoaded()) {
      addWms();
    } else {
      map.on('load', addWms);
    }

    return cleanup;
  }, [wmsUrl, wmsLayers, wmsCrs, wmsAttribution]);

  const exportJpeg = async () => {
    if (!containerRef.current) return;
    const canvas = await html2canvas(containerRef.current, { useCORS: true, allowTaint: false });
    const link = document.createElement('a');
    link.download = 'pv-geodata-map.jpg';
    link.href = canvas.toDataURL('image/jpeg', 0.9);
    link.click();
  };

  const exportPdf = async () => {
    if (!containerRef.current) return;
    const canvas = await html2canvas(containerRef.current, { useCORS: true, allowTaint: false });
    const imgData = canvas.toDataURL('image/jpeg', 0.9);
    const pdf = new jsPDF({
      orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
      unit: 'px',
      format: [canvas.width, canvas.height]
    });
    pdf.addImage(imgData, 'JPEG', 0, 0, canvas.width, canvas.height);
    pdf.save('pv-geodata-map.pdf');
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div className="map-container" ref={containerRef} style={{ width: '100%', height: '100%' }} />
      <div className="map-export-controls" style={{ position: 'absolute', top: 16, right: 60, zIndex: 10, display: 'flex', gap: 8 }}>
         <button onClick={exportJpeg} className="btn-secondary btn-sm" style={{ padding: '6px 12px', borderRadius: '4px', background: 'rgba(15,23,42,0.8)', border: '1px solid #334155', color: '#fff', cursor: 'pointer', fontSize: '11px', fontWeight: 600 }}>
           Export JPEG
         </button>
         <button onClick={exportPdf} className="btn-secondary btn-sm" style={{ padding: '6px 12px', borderRadius: '4px', background: 'rgba(15,23,42,0.8)', border: '1px solid #334155', color: '#fff', cursor: 'pointer', fontSize: '11px', fontWeight: 600 }}>
           Export PDF
         </button>
      </div>
    </div>
  );
}
