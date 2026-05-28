import React from 'react';
import type { CameraModel } from '../types';
import { Settings2, RotateCw, Video, ArrowUpDown } from 'lucide-react';

interface Props {
  camera: CameraModel | null;
  onChange: (updates: Partial<CameraModel>) => void;
}

export default function CameraParameterControls({ camera, onChange }: Props) {
  if (!camera) return <div className="p-4 text-slate-400">No camera active</div>;

  const Slider = ({ 
    label, value, min, max, step, icon: Icon, unit, field 
  }: { 
    label: string; value: number; min: number; max: number; step: number; 
    icon: any; unit: string; field: keyof CameraModel 
  }) => (
    <div className="mb-4">
      <div className="flex justify-between items-center mb-1">
        <label className="text-xs text-slate-400 flex items-center gap-1">
          <Icon size={14} /> {label}
        </label>
        <span className="text-xs text-slate-300 font-mono">
          {Number(value).toFixed(1)}{unit}
        </span>
      </div>
      <input 
        type="range"
        min={min} max={max} step={step}
        value={value || 0}
        onChange={e => onChange({ [field]: Number(e.target.value) })}
        className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"
      />
    </div>
  );

  return (
    <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
      <h3 className="text-sm font-semibold mb-4 text-slate-200 flex items-center gap-2">
        <Settings2 size={16} /> Manual Adjustments
      </h3>
      
      <Slider 
        label="Bearing / Yaw" field="yaw_deg"
        value={camera.yaw_deg} min={0} max={360} step={0.1} 
        icon={RotateCw} unit="°" 
      />
      
      <Slider 
        label="Pitch (Tilt)" field="pitch_deg"
        value={camera.pitch_deg} min={-90} max={90} step={0.1} 
        icon={ArrowUpDown} unit="°" 
      />
      
      <Slider 
        label="Roll" field="roll_deg"
        value={camera.roll_deg} min={-45} max={45} step={0.1} 
        icon={RotateCw} unit="°" 
      />
      
      <Slider 
        label="Field of View (H)" field="horizontal_fov_deg"
        value={camera.horizontal_fov_deg || 60} min={10} max={140} step={0.5} 
        icon={Video} unit="°" 
      />
      
      <Slider 
        label="Camera Height" field="camera_height_above_ground_m"
        value={camera.camera_height_above_ground_m} min={0} max={100} step={0.1} 
        icon={ArrowUpDown} unit="m" 
      />
    </div>
  );
}
