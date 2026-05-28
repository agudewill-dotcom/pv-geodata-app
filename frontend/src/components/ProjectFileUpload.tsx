import React, { useCallback, useRef, useState } from 'react';
import { MapPin, Upload, CheckCircle, XCircle, Trash2, Layers } from 'lucide-react';
import { uploadKml } from '../api/geodataApi';
import type { GeoJSONFeatureCollection } from '../types';

interface Props {
  geojson: GeoJSONFeatureCollection | null;
  featureNames: string[];
  onKmlUploaded: (geojson: GeoJSONFeatureCollection, bbox: any, names: string[]) => void;
  onClear: () => void;
}

export default function ProjectFileUpload({ geojson, featureNames, onKmlUploaded, onClear }: Props) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setIsUploading(true);
    setStatusMessage(null);
    setIsError(false);
    try {
      const resp = await uploadKml(file);
      if (resp.success) {
        setStatusMessage(resp.message);
        setIsError(false);
        onKmlUploaded(resp.geojson, resp.bbox, resp.feature_names);
      } else {
        setStatusMessage(resp.message);
        setIsError(true);
      }
    } catch (err: any) {
      const msg = `Upload failed: ${err.message || 'Unknown error'}`;
      setStatusMessage(msg);
      setIsError(true);
    } finally {
      setIsUploading(false);
    }
  }, [onKmlUploaded]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const featureCount = geojson?.features?.length || 0;

  return (
    <div className="glass-card animate-fade-in">
      <div className="glass-card-header">
        <MapPin size={16} className="icon" />
        <h3>Project Area (KML / KMZ)</h3>
        {featureCount > 0 && (
          <span className="badge badge-success" style={{ marginLeft: 'auto' }}>
            {featureCount} features
          </span>
        )}
      </div>
      <div className="glass-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          className={`dropzone ${isDragOver ? 'drag-over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          style={{ padding: '20px' }}
        >
          {isUploading ? (
            <div className="animate-spin" style={{ color: 'var(--accent-emerald)' }}>
              <Upload size={24} />
            </div>
          ) : (
            <>
              <MapPin size={24} className="icon" />
              <p>Drop KML or KMZ file here</p>
              <span className="hint">From Google Earth, QGIS, or GIS tools</span>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept=".kml,.kmz"
            style={{ display: 'none' }}
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </div>

        {/* Status message */}
        {statusMessage && (
          <div className={`warning-banner ${isError ? 'error' : 'info'}`}>
            {isError ? <XCircle size={14} className="icon" /> : <CheckCircle size={14} className="icon" />}
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Feature list */}
        {featureNames.length > 0 && (
          <div>
            <div className="stat-row" style={{ marginBottom: 8 }}>
              <span className="stat-label"><Layers size={12} /> Features</span>
              <span className="stat-value">{featureNames.length}</span>
            </div>
            <div style={{ maxHeight: 120, overflowY: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>
              {featureNames.map((name, i) => (
                <div key={i} style={{ padding: '3px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                  {name}
                </div>
              ))}
            </div>
          </div>
        )}

        {featureCount > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="hint" style={{ fontSize: 10 }}>
              Use arrow keys (↑↓←→) on map to move polygons
            </span>
            <button className="btn-ghost" onClick={onClear} style={{ fontSize: 11, gap: 4 }}>
              <Trash2 size={12} /> Clear
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
