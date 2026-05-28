import React, { useState, useMemo } from 'react';
import type { GeoJSONFeatureCollection } from '../types';
import { Layers, AlertCircle, CheckCircle2 } from 'lucide-react';

interface Props {
  kmlGeojson: GeoJSONFeatureCollection | null;
  onUpdateClassification: (featureId: string, layerType: string) => void;
}

const LAYER_TYPES = [
  { id: 'pv_table', label: 'PV Module Table', color: 'bg-blue-600' },
  { id: 'boundary', label: 'Project Boundary', color: 'bg-purple-600' },
  { id: 'fence', label: 'Fence', color: 'bg-amber-600' },
  { id: 'road', label: 'Road / Access', color: 'bg-stone-500' },
  { id: 'transformer', label: 'Transformer Station', color: 'bg-red-600' },
  { id: 'other', label: 'Other / Ignore', color: 'bg-slate-600' },
];

export default function KmlLayerClassification({ kmlGeojson, onUpdateClassification }: Props) {
  const [searchTerm, setSearchTerm] = useState('');

  // Group features by folder path or style ID to make classification easier
  const groups = useMemo(() => {
    if (!kmlGeojson) return {};
    
    const acc: Record<string, any[]> = {};
    kmlGeojson.features.forEach((f: any, i) => {
      const folder = f.properties?.folder_path || 'Root';
      const name = f.properties?.name || `Feature ${i}`;
      const type = f.properties?.assigned_layer_type || 'other';
      const id = f.properties?.id || i.toString();
      
      if (!acc[folder]) acc[folder] = [];
      acc[folder].push({ id, name, type, original: f });
    });
    return acc;
  }, [kmlGeojson]);

  if (!kmlGeojson || kmlGeojson.features.length === 0) {
    return <div className="text-slate-500 p-4">No KML data loaded.</div>;
  }

  const handleBulkClassify = (folder: string, layerType: string) => {
    groups[folder].forEach(f => {
      onUpdateClassification(f.id, layerType);
    });
  };

  return (
    <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden flex flex-col max-h-[600px]">
      <div className="p-4 border-b border-slate-700 flex items-center justify-between bg-slate-800/50">
        <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <Layers size={16} /> Layer Classification
        </h3>
        <span className="text-xs text-slate-400 bg-slate-900 px-2 py-1 rounded">
          {kmlGeojson.features.length} Features
        </span>
      </div>
      
      <div className="p-3 border-b border-slate-700 bg-slate-900/50">
        <input 
          type="text" 
          placeholder="Filter layers..." 
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-sm text-slate-200"
        />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {Object.entries(groups).map(([folder, features]) => {
          // Filter features
          const visibleFeatures = features.filter(f => 
            f.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
            folder.toLowerCase().includes(searchTerm.toLowerCase())
          );
          
          if (visibleFeatures.length === 0) return null;

          // Check if folder is uniform
          const firstType = features[0].type;
          const isUniform = features.every(f => f.type === firstType);

          return (
            <div key={folder} className="bg-slate-900/50 rounded-lg border border-slate-700 overflow-hidden">
              <div className="p-3 bg-slate-800/80 border-b border-slate-700 flex justify-between items-center">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
                  <span className="text-slate-500">📁</span> {folder}
                  <span className="text-xs text-slate-500 font-normal">({features.length})</span>
                </div>
                
                {/* Bulk assign dropdown */}
                <select 
                  className={`text-xs rounded border px-2 py-1 ${isUniform && firstType !== 'other' ? 'bg-blue-900/30 border-blue-700 text-blue-300' : 'bg-slate-900 border-slate-600 text-slate-300'}`}
                  value={isUniform ? firstType : ''}
                  onChange={e => handleBulkClassify(folder, e.target.value)}
                >
                  <option value="" disabled>Bulk assign...</option>
                  {LAYER_TYPES.map(t => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>
              
              <div className="divide-y divide-slate-800">
                {visibleFeatures.map(f => (
                  <div key={f.id} className="p-2 pl-6 flex justify-between items-center hover:bg-slate-800/50">
                    <span className="text-xs text-slate-300 truncate max-w-[200px]" title={f.name}>
                      {f.name}
                    </span>
                    <select 
                      className="text-xs bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-300"
                      value={f.type}
                      onChange={e => onUpdateClassification(f.id, e.target.value)}
                    >
                      {LAYER_TYPES.map(t => (
                        <option key={t.id} value={t.id}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
