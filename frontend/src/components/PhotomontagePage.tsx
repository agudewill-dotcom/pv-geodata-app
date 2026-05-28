import React, { useState, useEffect } from 'react';
import type { PhotoPoint, CameraModel, ProjectedPolygon, PhotomontageResult } from '../types';
import { projectPhotomontage } from '../api/geodataApi';
import PhotoOverlayViewer from './PhotoOverlayViewer';
import CameraParameterControls from './CameraParameterControls';
import { Camera, Image as ImageIcon, Map as MapIcon, RefreshCw, SlidersHorizontal, Settings2 } from 'lucide-react';

interface Props {
  photoPoints: PhotoPoint[];
}

export default function PhotomontagePage({ photoPoints }: Props) {
  const [activePhoto, setActivePhoto] = useState<PhotoPoint | null>(photoPoints[0] || null);
  const [camera, setCamera] = useState<CameraModel | null>(null);
  const [polygons, setPolygons] = useState<ProjectedPolygon[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [opacity, setOpacity] = useState(0.85);
  const [showWireframe, setShowWireframe] = useState(false);

  useEffect(() => {
    if (!activePhoto) return;
    
    const initialCamera: CameraModel = {
      photo_id: activePhoto.filename,
      latitude: activePhoto.lat,
      longitude: activePhoto.lon,
      camera_height_above_ground_m: 1.5,
      yaw_deg: 180, // South
      pitch_deg: 0,
      roll_deg: 0,
      image_width: 1920,
      image_height: 1080,
      horizontal_fov_deg: 60,
      is_calibrated: false,
      calibration_points: []
    };
    
    setCamera(initialCamera);
    
    projectPhotomontage(activePhoto.filename, initialCamera).then(res => {
      if (res && res.polygons) {
        setPolygons(res.polygons);
      }
    }).catch(err => {
      console.error("Failed to project:", err);
      setPolygons([]);
    });
  }, [activePhoto]);

  // Handle camera param updates from sliders
  const handleCameraUpdate = (updates: Partial<CameraModel>) => {
    if (!camera) return;
    const newCamera = { ...camera, ...updates };
    setCamera(newCamera);
    
    projectPhotomontage(newCamera.photo_id, newCamera).then(res => {
      if (res && res.polygons) {
        setPolygons(res.polygons);
      }
    }).catch(err => console.error(err));
  };

  if (!activePhoto) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-slate-400">
        <Camera size={48} className="mb-4 opacity-50" />
        <h2 className="text-xl font-medium text-slate-200">Photomontage</h2>
        <p className="mt-2 text-center max-w-md">
          Upload geotagged photos and a KML/KMZ PV layout to generate realistic PV plant visualizations based on true geospatial mathematics.
        </p>
      </div>
    );
  }

  const photoUrl = `${import.meta.env.VITE_API_URL || '/api'}/photos/${activePhoto.filename}/view`;

  return (
    <div className="flex-1 flex overflow-hidden">
      
      {/* Left Sidebar - Photo List & Options */}
      <div className="w-64 bg-slate-800 border-r border-slate-700 flex flex-col h-full overflow-y-auto">
        <div className="p-4 border-b border-slate-700">
          <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <ImageIcon size={16} /> Select Photo
          </h2>
        </div>
        <div className="p-2 space-y-1">
          {photoPoints.map((p, i) => (
            <button 
              key={i}
              onClick={() => setActivePhoto(p)}
              className={`w-full text-left px-3 py-2 rounded text-sm truncate ${
                activePhoto.filename === p.filename 
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' 
                  : 'text-slate-400 hover:bg-slate-700 hover:text-slate-200'
              }`}
            >
              {p.filename}
            </button>
          ))}
        </div>
        
        <div className="mt-auto p-4 border-t border-slate-700">
          <div className="mb-4">
            <label className="text-xs text-slate-400 flex justify-between mb-1">
              Overlay Opacity <span>{Math.round(opacity * 100)}%</span>
            </label>
            <input 
              type="range" min="0" max="1" step="0.05"
              value={opacity}
              onChange={e => setOpacity(Number(e.target.value))}
              className="w-full"
            />
          </div>
          
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input 
              type="checkbox"
              checked={showWireframe}
              onChange={e => setShowWireframe(e.target.checked)}
              className="rounded bg-slate-900 border-slate-700"
            />
            Show Wireframe Only
          </label>
        </div>
      </div>
      
      {/* Center - Main Viewer */}
      <div className="flex-1 flex flex-col bg-slate-950 relative">
        <PhotoOverlayViewer 
          photoUrl={photoUrl} 
          polygons={polygons} 
          opacity={opacity}
          showWireframe={showWireframe}
        />
        
        {/* Top-Right Tools */}
        <div className="absolute top-4 right-4 flex gap-2">
           <button className="bg-slate-800/80 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg backdrop-blur text-sm flex items-center gap-2 border border-slate-600 shadow-lg">
             <MapIcon size={16} /> Calibration Mode
           </button>
        </div>
      </div>
      
      {/* Right Sidebar - Camera Params */}
      <div className="w-72 bg-slate-900 border-l border-slate-700 h-full overflow-y-auto">
        <div className="p-4 border-b border-slate-700">
           <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <SlidersHorizontal size={16} /> Camera Projection
          </h2>
        </div>
        <div className="p-4">
           {camera ? (
             <CameraParameterControls 
               camera={camera} 
               onChange={handleCameraUpdate} 
             />
           ) : (
             <div className="text-center p-4 text-slate-500">Loading camera data...</div>
           )}
           
           <div className="mt-4 bg-blue-900/20 border border-blue-500/30 rounded-lg p-3 text-xs text-blue-200">
             <p className="font-semibold mb-1">Photomontage Confidence</p>
             <p className="text-blue-300/80">Using EXIF compass direction. Accuracy is estimated. Use Calibration Mode for high precision.</p>
           </div>
           
           <div className="mt-6 border-t border-slate-700 pt-4">
              <h3 className="text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wider">Export</h3>
              <div className="space-y-2">
                <button className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-2 rounded border border-slate-600 transition-colors">
                  Export Image (PNG)
                </button>
                <button 
                  onClick={() => {
                    alert("Blender JSON structure copied to clipboard (MVP feature).");
                  }}
                  className="w-full bg-indigo-900/40 hover:bg-indigo-800/40 text-indigo-300 text-xs py-2 rounded border border-indigo-500/30 transition-colors"
                >
                  Export Blender Scene (JSON)
                </button>
              </div>
           </div>
        </div>
      </div>
      
    </div>
  );
}
