import React, { useState } from 'react';
import type { CalibrationPoint } from '../types';
import { Target, MapPin, X, Check, Crosshair } from 'lucide-react';

interface Props {
  points: CalibrationPoint[];
  onAddPoint: (pt: Omit<CalibrationPoint, 'id'>) => void;
  onRemovePoint: (id: string) => void;
  onApplyCalibration: () => void;
}

export default function CalibrationPanel({ points, onAddPoint, onRemovePoint, onApplyCalibration }: Props) {
  const [isSelectingImage, setIsSelectingImage] = useState(false);
  const [isSelectingMap, setIsSelectingMap] = useState(false);
  
  const [pendingImagePt, setPendingImagePt] = useState<{x: number, y: number} | null>(null);
  const [pendingMapPt, setPendingMapPt] = useState<{lat: number, lon: number, alt?: number} | null>(null);

  const handleSavePair = () => {
    if (pendingImagePt && pendingMapPt) {
      onAddPoint({
        pixel_x: pendingImagePt.x,
        pixel_y: pendingImagePt.y,
        world_lat: pendingMapPt.lat,
        world_lon: pendingMapPt.lon,
        world_alt_m: pendingMapPt.alt
      });
      setPendingImagePt(null);
      setPendingMapPt(null);
      setIsSelectingImage(false);
      setIsSelectingMap(false);
    }
  };

  const handleCancelPair = () => {
    setPendingImagePt(null);
    setPendingMapPt(null);
    setIsSelectingImage(false);
    setIsSelectingMap(false);
  };

  return (
    <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden flex flex-col h-full">
      <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800/80">
        <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <Crosshair size={16} /> Camera Calibration
        </h3>
        <span className="text-xs px-2 py-1 bg-slate-900 rounded text-slate-400">
          {points.length} Points
        </span>
      </div>

      <div className="p-4 space-y-4 flex-1 overflow-y-auto">
        <div className="text-xs text-slate-400 mb-2">
          Map specific pixels in the photo to real-world coordinates on the map to refine the camera position and rotation. At least 4 points are recommended.
        </div>

        {/* Current pair being built */}
        {(isSelectingImage || isSelectingMap || pendingImagePt || pendingMapPt) && (
          <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-3">
            <h4 className="text-xs font-semibold text-blue-300 mb-2">New Calibration Point</h4>
            <div className="space-y-2">
              <button 
                onClick={() => setIsSelectingImage(true)}
                className={`w-full text-left px-3 py-2 text-xs rounded border ${pendingImagePt ? 'bg-slate-800 border-slate-600 text-slate-300' : isSelectingImage ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'}`}
              >
                <div className="flex items-center gap-2">
                  <Target size={14} /> 
                  {pendingImagePt ? `Image: [${pendingImagePt.x.toFixed(0)}, ${pendingImagePt.y.toFixed(0)}]` : isSelectingImage ? 'Click on the photo...' : '1. Select Point on Photo'}
                </div>
              </button>

              <button 
                onClick={() => setIsSelectingMap(true)}
                className={`w-full text-left px-3 py-2 text-xs rounded border ${pendingMapPt ? 'bg-slate-800 border-slate-600 text-slate-300' : isSelectingMap ? 'bg-amber-600 border-amber-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'}`}
              >
                <div className="flex items-center gap-2">
                  <MapPin size={14} /> 
                  {pendingMapPt ? `Map: [${pendingMapPt.lat.toFixed(5)}, ${pendingMapPt.lon.toFixed(5)}]` : isSelectingMap ? 'Click on the map...' : '2. Select Point on Map'}
                </div>
              </button>
            </div>

            {pendingImagePt && pendingMapPt && (
              <div className="flex gap-2 mt-3">
                <button onClick={handleSavePair} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white text-xs py-1.5 rounded flex items-center justify-center gap-1">
                  <Check size={14} /> Save Pair
                </button>
                <button onClick={handleCancelPair} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white text-xs py-1.5 rounded flex items-center justify-center gap-1">
                  <X size={14} /> Cancel
                </button>
              </div>
            )}
          </div>
        )}

        {/* Start new pair button */}
        {!isSelectingImage && !isSelectingMap && !pendingImagePt && !pendingMapPt && (
          <button 
            onClick={() => setIsSelectingImage(true)}
            className="w-full bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm py-2 rounded-lg border border-slate-600 transition-colors flex items-center justify-center gap-2"
          >
            <Crosshair size={16} /> Add Calibration Point
          </button>
        )}

        {/* List of saved points */}
        <div className="mt-4 space-y-2">
          {points.map((pt, i) => (
            <div key={pt.id} className="bg-slate-900 border border-slate-700 p-2 rounded flex justify-between items-start">
              <div className="text-xs">
                <div className="font-semibold text-slate-300">Point {i + 1}</div>
                <div className="text-slate-500 mt-1">Img: [{pt.pixel_x.toFixed(0)}, {pt.pixel_y.toFixed(0)}]</div>
                <div className="text-slate-500">Map: [{pt.world_lat.toFixed(5)}, {pt.world_lon.toFixed(5)}]</div>
              </div>
              <button 
                onClick={() => onRemovePoint(pt.id)}
                className="text-slate-500 hover:text-red-400 p-1"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 border-t border-slate-700 bg-slate-800/80">
        <button 
          onClick={onApplyCalibration}
          disabled={points.length < 2}
          className={`w-full py-2 rounded-lg font-medium text-sm transition-colors ${points.length >= 2 ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
        >
          {points.length < 2 ? 'Need ≥ 2 points to calibrate' : 'Apply Calibration (solvePnP)'}
        </button>
      </div>
    </div>
  );
}
