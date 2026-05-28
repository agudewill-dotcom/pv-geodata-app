import React, { useState, useRef } from 'react';
import { Settings, Link, Upload, RotateCcw } from 'lucide-react';
import { setCustomWms, uploadCustomElevation } from '../api/geodataApi';

interface Props {
  overrideActive: boolean;
  onOverrideChanged: () => void;
}

export default function ManualOverride({ overrideActive, onOverrideChanged }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [wmsUrl, setWmsUrl] = useState('');
  const [wmsLayers, setWmsLayers] = useState('');
  const [wmsCrs, setWmsCrs] = useState('EPSG:25832');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const elevInputRef = useRef<HTMLInputElement>(null);

  const handleApplyWms = async () => {
    if (!wmsUrl.trim()) return;
    setIsSubmitting(true);
    try {
      const layers = wmsLayers.split(',').map(l => l.trim()).filter(Boolean);
      await setCustomWms(wmsUrl, layers, wmsCrs);
      setMessage('Custom WMS applied successfully.');
      onOverrideChanged();
    } catch (err: any) {
      setMessage(`Error: ${err.message || 'Failed to set WMS'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleElevUpload = async (file: File) => {
    setIsSubmitting(true);
    try {
      await uploadCustomElevation(file);
      setMessage('Custom elevation GeoTIFF uploaded.');
      onOverrideChanged();
    } catch (err: any) {
      setMessage(`Error: ${err.message || 'Upload failed'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="glass-card animate-fade-in">
      <div
        className="glass-card-header"
        style={{ cursor: 'pointer' }}
        onClick={() => setExpanded(!expanded)}
      >
        <Settings size={16} className="icon" />
        <h3>Manual Override</h3>
        {overrideActive && (
          <span className="badge badge-success animate-glow" style={{ marginLeft: 'auto' }}>
            Active
          </span>
        )}
      </div>
      {expanded && (
        <div className="glass-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Custom WMS */}
          <div>
            <div className="section-title">
              <Link size={10} style={{ display: 'inline', marginRight: 4 }} />
              Custom WMS / WMTS
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div>
                <label className="input-label">WMS URL</label>
                <input
                  className="input-field"
                  type="url"
                  placeholder="https://example.com/wms"
                  value={wmsUrl}
                  onChange={e => setWmsUrl(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <label className="input-label">Layers</label>
                  <input
                    className="input-field"
                    placeholder="layer1,layer2"
                    value={wmsLayers}
                    onChange={e => setWmsLayers(e.target.value)}
                  />
                </div>
                <div style={{ width: 120 }}>
                  <label className="input-label">CRS</label>
                  <input
                    className="input-field"
                    value={wmsCrs}
                    onChange={e => setWmsCrs(e.target.value)}
                  />
                </div>
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={handleApplyWms}
                disabled={isSubmitting || !wmsUrl.trim()}
              >
                Apply WMS
              </button>
            </div>
          </div>

          {/* Custom Elevation */}
          <div>
            <div className="section-title">
              <Upload size={10} style={{ display: 'inline', marginRight: 4 }} />
              Custom Elevation GeoTIFF
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => elevInputRef.current?.click()}
              disabled={isSubmitting}
            >
              <Upload size={12} /> Upload GeoTIFF
            </button>
            <input
              ref={elevInputRef}
              type="file"
              accept=".tif,.tiff,.geotiff"
              style={{ display: 'none' }}
              onChange={e => e.target.files?.[0] && handleElevUpload(e.target.files[0])}
            />
          </div>

          {message && (
            <div className="warning-banner info">
              <span>{message}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
