import React, { useEffect, useRef, useState } from 'react';
import type { ProjectedPolygon } from '../types';

interface Props {
  photoUrl: string | null;
  polygons: ProjectedPolygon[];
  opacity?: number;
  showWireframe?: boolean;
}

export default function PhotoOverlayViewer({ photoUrl, polygons, opacity = 0.8, showWireframe = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const [pattern, setPattern] = useState<CanvasPattern | null>(null);

  // Generate a realistic PV texture pattern on mount
  useEffect(() => {
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 40;
    pCanvas.height = 20;
    const pCtx = pCanvas.getContext('2d');
    if (!pCtx) return;

    // Dark blue background
    pCtx.fillStyle = '#0f172a';
    pCtx.fillRect(0, 0, 40, 20);
    
    // Cell borders (silver)
    pCtx.strokeStyle = '#94a3b8';
    pCtx.lineWidth = 1;
    pCtx.strokeRect(0, 0, 40, 20);
    pCtx.strokeRect(20, 0, 20, 20);

    // Subtle busbars
    pCtx.strokeStyle = 'rgba(255,255,255,0.2)';
    for(let i=1; i<4; i++) {
        pCtx.beginPath();
        pCtx.moveTo(0, i * 5);
        pCtx.lineTo(40, i * 5);
        pCtx.stroke();
    }

    const img = new Image();
    img.src = pCanvas.toDataURL();
    img.onload = () => {
      // Create pattern only when canvas context is ready, which happens in the main draw loop,
      // but we can cache the image itself. Or we create it during the draw loop.
    };
  }, []);

  const drawOverlay = () => {
    if (!canvasRef.current || !imgRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Match canvas internal resolution to the actual image size for 1:1 projection mapping
    const iw = imgRef.current.naturalWidth || imgRef.current.width;
    const ih = imgRef.current.naturalHeight || imgRef.current.height;
    
    if (canvas.width !== iw || canvas.height !== ih) {
      canvas.width = iw;
      canvas.height = ih;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Create PV texture pattern
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 40; pCanvas.height = 20;
    const pCtx = pCanvas.getContext('2d')!;
    pCtx.fillStyle = '#0f172a'; pCtx.fillRect(0, 0, 40, 20);
    pCtx.strokeStyle = '#475569'; pCtx.strokeRect(0, 0, 40, 20); pCtx.strokeRect(20, 0, 20, 20);
    const pvPattern = ctx.createPattern(pCanvas, 'repeat');

    // Sort by z-order (painters algorithm) - draw furthest first
    const sortedPolygons = [...polygons].sort((a, b) => b.distance_to_camera_m - a.distance_to_camera_m);

    ctx.globalAlpha = opacity;

    for (const poly of sortedPolygons) {
      if (!poly.is_visible || poly.screen_coordinates.length < 3) continue;

      ctx.beginPath();
      ctx.moveTo(poly.screen_coordinates[0][0], poly.screen_coordinates[0][1]);
      for (let i = 1; i < poly.screen_coordinates.length; i++) {
        ctx.lineTo(poly.screen_coordinates[i][0], poly.screen_coordinates[i][1]);
      }
      ctx.closePath();

      if (showWireframe) {
        ctx.strokeStyle = '#ef4444'; // Red wireframe
        ctx.lineWidth = 3;
        ctx.stroke();
      } else {
        // Realistic solid
        ctx.fillStyle = pvPattern || '#1e293b';
        ctx.fill();
        ctx.strokeStyle = '#94a3b8'; // Frame
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  };

  useEffect(() => {
    drawOverlay();
  }, [polygons, imgSize, opacity, showWireframe]);

  return (
    <div 
      ref={containerRef}
      style={{ 
        position: 'relative', 
        width: '100%', 
        height: '100%',
        backgroundColor: '#000',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      {photoUrl ? (
        <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', maxHeight: '100%' }}>
          {/* Base Image */}
          <img 
            ref={imgRef}
            src={photoUrl} 
            alt="Photomontage base"
            onLoad={(e) => setImgSize({ width: e.currentTarget.width, height: e.currentTarget.height })}
            style={{ 
              display: 'block', 
              maxWidth: '100%', 
              maxHeight: '100%',
              objectFit: 'contain'
            }} 
          />
          
          {/* Overlay Canvas */}
          <canvas 
            ref={canvasRef}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none' // Let clicks pass through if needed, or handle calibration here
            }}
          />
        </div>
      ) : (
        <div style={{ color: '#64748b' }}>No photo selected</div>
      )}
    </div>
  );
}
