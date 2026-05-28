import React, { useState } from 'react';
import {
  Globe, Download, RefreshCw, Trash2, MapPin, Mountain, Layers, Database, AlertTriangle,
} from 'lucide-react';
import type { GeodataStatus, ElevationStats, ProjectBBox } from '../types';
import { FetchStatus } from '../types';

interface Props {
  geodataStatus: GeodataStatus | null;
  elevationStats: ElevationStats | null;
  projectBbox: ProjectBBox | null;
  detectedState: string | null;
  isLoading: boolean;
  onFetchGeodata: () => void;
  onRefresh: () => void;
  onClearCache: () => void;
}

export default function GeodataPanel({
  geodataStatus,
  elevationStats,
  projectBbox,
  detectedState,
  isLoading,
  onFetchGeodata,
  onRefresh,
  onClearCache,
}: Props) {
  const status = geodataStatus;
  const fetchStatus = status?.fetch_status || FetchStatus.IDLE;

  const statusBadge = () => {
    switch (fetchStatus) {
      case FetchStatus.FETCHING: return <span className="badge badge-info animate-pulse">Fetching…</span>;
      case FetchStatus.COMPLETE: return <span className="badge badge-success">Complete</span>;
      case FetchStatus.ERROR: return <span className="badge badge-error">Error</span>;
      case FetchStatus.CACHED: return <span className="badge badge-info">Cached</span>;
      default: return <span className="badge badge-neutral">Idle</span>;
    }
  };

  return (
    <div className="glass-card animate-fade-in">
      <div className="glass-card-header">
        <Globe size={16} className="icon" />
        <h3>Geodata Status</h3>
        {statusBadge()}
      </div>
      <div className="glass-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* State Detection */}
        <div>
          <div className="section-title">
            <MapPin size={10} style={{ display: 'inline', marginRight: 4 }} />
            Project Location
          </div>
          <div className="stat-row">
            <span className="stat-label">Federal State</span>
            <span className="stat-value">{detectedState || '—'}</span>
          </div>
          {projectBbox && (
            <>
              <div className="stat-row">
                <span className="stat-label">CRS</span>
                <span className="stat-value">{projectBbox.epsg_code}</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Buffer</span>
                <span className="stat-value">{projectBbox.buffer_m.toLocaleString()} m</span>
              </div>
            </>
          )}
        </div>

        {/* Orthophoto */}
        <div>
          <div className="section-title">
            <Layers size={10} style={{ display: 'inline', marginRight: 4 }} />
            Orthophoto
          </div>
          {status?.orthophoto_source ? (
            <>
              <div className="stat-row">
                <span className="stat-label">Source</span>
                <span className="stat-value" style={{ fontSize: 11, maxWidth: 180, textAlign: 'right' }}>
                  {status.orthophoto_source}
                </span>
              </div>
              {status.orthophoto_attribution && (
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
                  {status.orthophoto_attribution}
                </div>
              )}
            </>
          ) : (
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Not fetched yet</div>
          )}
        </div>

        {/* Elevation */}
        <div>
          <div className="section-title">
            <Mountain size={10} style={{ display: 'inline', marginRight: 4 }} />
            Elevation Model
          </div>
          {status?.elevation_source ? (
            <>
              <div className="stat-row">
                <span className="stat-label">Source</span>
                <span className="stat-value" style={{ fontSize: 11, maxWidth: 180, textAlign: 'right' }}>
                  {status.elevation_source}
                </span>
              </div>
              {elevationStats && (
                <>
                  <div className="stat-row">
                    <span className="stat-label">Min / Max</span>
                    <span className="stat-value">
                      {elevationStats.min_height.toFixed(0)} / {elevationStats.max_height.toFixed(0)} m
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Mean</span>
                    <span className="stat-value">{elevationStats.mean_height.toFixed(1)} m</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Resolution</span>
                    <span className="stat-value">~{elevationStats.resolution_m.toFixed(0)} m</span>
                  </div>
                </>
              )}
            </>
          ) : (
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Not fetched yet</div>
          )}
        </div>

        {/* Cache */}
        {status?.cache_status && status.cache_status.file_count > 0 && (
          <div>
            <div className="section-title">
              <Database size={10} style={{ display: 'inline', marginRight: 4 }} />
              Cache
            </div>
            <div className="stat-row">
              <span className="stat-label">Files</span>
              <span className="stat-value">{status.cache_status.file_count}</span>
            </div>
            <div className="stat-row">
              <span className="stat-label">Size</span>
              <span className="stat-value">{status.cache_status.total_size_mb} MB</span>
            </div>
          </div>
        )}

        {/* Warnings */}
        {status?.warnings && status.warnings.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {status.warnings.map((w, i) => (
              <div key={i} className="warning-banner warning">
                <AlertTriangle size={12} className="icon" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* Override indicator */}
        {status?.override_active && (
          <div className="warning-banner info">
            <Layers size={12} className="icon" />
            <span>Manual override active — using custom data sources.</span>
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn btn-primary"
            onClick={onFetchGeodata}
            disabled={isLoading || !projectBbox}
          >
            {isLoading ? (
              <RefreshCw size={14} className="animate-spin" />
            ) : (
              <Download size={14} />
            )}
            {isLoading ? 'Fetching…' : 'Fetch Geodata'}
          </button>
          <button className="btn btn-secondary" onClick={onRefresh} disabled={isLoading}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="btn btn-ghost btn-sm" onClick={onClearCache}>
            <Trash2 size={12} /> Clear Cache
          </button>
        </div>
      </div>
    </div>
  );
}
