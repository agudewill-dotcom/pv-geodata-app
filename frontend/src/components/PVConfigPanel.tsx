import React, { useState, useEffect, useCallback } from 'react';
import { Settings, Compass, Sun, LayoutGrid } from 'lucide-react';
import * as api from '../api/geodataApi';
import CrossSectionView from './CrossSectionView';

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

interface PVProjectConfig {
  tables: PVTableConfig[];
  active_table_index: number;
}

interface Props {
  onConfigChanged: () => void;
}

export default function PVConfigPanel({ onConfigChanged }: Props) {
  const [config, setConfig] = useState<PVProjectConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const fetchConfig = useCallback(async () => {
    try {
      const data = await api.getPVConfig();
      setConfig(data);
    } catch (err) {
      console.error("Failed to load PV config:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const activeTable = config?.tables[config.active_table_index];

  const updateActiveTable = (updates: Partial<PVTableConfig>) => {
    if (!config || !activeTable) return;
    const newTable = { ...activeTable, ...updates };
    const newTables = [...config.tables];
    newTables[config.active_table_index] = newTable;
    setConfig({ ...config, tables: newTables });
  };

  const saveConfig = async () => {
    if (!config || !activeTable) return;
    setIsSaving(true);
    try {
      const resp = await api.savePVConfig(config.active_table_index, activeTable);
      if (resp.success) {
        setConfig(resp.config);
        onConfigChanged();
      }
    } catch (err) {
      console.error("Save failed:", err);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || !config || !activeTable) {
    return <div className="glass-card animate-pulse" style={{ height: 400 }}>Loading config...</div>;
  }

  return (
    <div className="glass-card animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="glass-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Settings size={18} className="icon" />
          <h3>PV Module Configuration</h3>
        </div>
        <button 
          className={`btn-primary ${isSaving ? 'loading' : ''}`}
          onClick={saveConfig}
          disabled={isSaving}
          style={{ padding: '6px 12px', fontSize: '12px' }}
        >
          {isSaving ? 'Saving...' : 'Save Config'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
        {/* Orientation & Layout */}
        <div className="property-group" style={{ padding: '16px', background: 'var(--bg-elevated)', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px', color: 'var(--text-primary)', fontSize: '14px' }}>
            <Compass size={14} /> Orientation
          </h4>
          <div className="input-group">
            <label>Azimuth (0°=S, +W, -E)</label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
               <input 
                 type="number" 
                 value={activeTable.azimuth_deg}
                 onChange={e => updateActiveTable({ azimuth_deg: Number(e.target.value) })}
                 style={{ width: '80px' }}
               />
               <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>degrees</span>
            </div>
            <div style={{ display: 'flex', gap: '4px', marginTop: '6px' }}>
               <button className="btn-ghost" style={{ padding: '2px 6px', fontSize: '11px' }} onClick={() => updateActiveTable({ azimuth_deg: -90 })}>East</button>
               <button className="btn-ghost" style={{ padding: '2px 6px', fontSize: '11px' }} onClick={() => updateActiveTable({ azimuth_deg: 0 })}>South</button>
               <button className="btn-ghost" style={{ padding: '2px 6px', fontSize: '11px' }} onClick={() => updateActiveTable({ azimuth_deg: 90 })}>West</button>
            </div>
          </div>

          <h4 style={{ display: 'flex', alignItems: 'center', gap: '6px', margin: '24px 0 16px', color: 'var(--text-primary)', fontSize: '14px' }}>
            <LayoutGrid size={14} /> Table Layout
          </h4>
          <div className="input-group">
            <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Modules (Cols x Rows)</label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
                <input 
                  type="number" 
                  value={activeTable.modules_per_table_cols}
                  onChange={e => updateActiveTable({ modules_per_table_cols: Number(e.target.value) })}
                  style={{ width: '50px' }}
                />
                <span>x</span>
                <input 
                  type="number" 
                  value={activeTable.modules_per_table_rows}
                  onChange={e => updateActiveTable({ modules_per_table_rows: Number(e.target.value) })}
                  style={{ width: '50px' }}
                />
              </div>
          </div>
        </div>

        {/* Dimensions */}
        <div className="property-group" style={{ padding: '16px', background: 'var(--bg-elevated)', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px', color: 'var(--text-primary)', fontSize: '14px' }}>
            <Sun size={14} /> Structural Dimensions
          </h4>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div className="input-group">
              <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Front Height (m)</label>
              <input 
                type="number" step="0.1"
                value={activeTable.front_height_m}
                onChange={e => updateActiveTable({ front_height_m: Number(e.target.value) })}
              />
            </div>
            <div className="input-group">
              <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Back Height (m)</label>
              <input 
                type="number" step="0.1"
                value={activeTable.back_height_m}
                onChange={e => updateActiveTable({ back_height_m: Number(e.target.value) })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div className="input-group">
              <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Table Width (m)</label>
              <input 
                type="number" step="0.1"
                value={activeTable.table_width_m}
                onChange={e => updateActiveTable({ table_width_m: Number(e.target.value) })}
              />
            </div>
            <div className="input-group">
              <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Row Spacing (m)</label>
              <input 
                type="number" step="0.1"
                value={activeTable.row_spacing_m}
                onChange={e => updateActiveTable({ row_spacing_m: Number(e.target.value) })}
              />
            </div>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div className="input-group">
              <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Front Overhang (m)</label>
              <input 
                type="number" step="0.01"
                value={activeTable.front_overhang_m}
                onChange={e => updateActiveTable({ front_overhang_m: Number(e.target.value) })}
              />
            </div>
            <div className="input-group">
              <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Post Spacing (m)</label>
              <input 
                type="number" step="0.1"
                value={activeTable.post_spacing_m}
                onChange={e => updateActiveTable({ post_spacing_m: Number(e.target.value) })}
              />
            </div>
            <div className="input-group">
              <label style={{ fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Ground Clear (m)</label>
              <input 
                type="number" step="0.01"
                value={activeTable.ground_clearance_m}
                onChange={e => updateActiveTable({ ground_clearance_m: Number(e.target.value) })}
              />
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: '10px' }}>
        <CrossSectionView 
          tableWidth={activeTable.table_width_m}
          frontHeight={activeTable.front_height_m}
          backHeight={activeTable.back_height_m}
          rowSpacing={activeTable.row_spacing_m}
          groundClearance={activeTable.ground_clearance_m}
          frontOverhang={activeTable.front_overhang_m}
          postSpacing={activeTable.post_spacing_m}
          postEmbedment={activeTable.post_embedment_m}
          tiltDeg={activeTable.tilt_deg}
        />
      </div>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-muted)' }}>
        <div>
           <strong>Calculated Tilt:</strong> {activeTable.tilt_deg ? `${activeTable.tilt_deg.toFixed(1)}°` : 'N/A'}
        </div>
        <div>
           <strong>GCR:</strong> {activeTable.gcr ? `${(activeTable.gcr * 100).toFixed(1)}%` : 'N/A'}
        </div>
      </div>
    </div>
  );
}
