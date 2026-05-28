import React, { useCallback, useRef, useState } from 'react';
import { Camera, Upload, X, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { uploadPhotos } from '../api/geodataApi';
import type { PhotoPoint } from '../types';

interface Props {
  photoPoints: PhotoPoint[];
  onPhotosUploaded: (points: PhotoPoint[], warnings: string[]) => void;
  onClear: () => void;
}

const ACCEPTED = '.jpg,.jpeg,.heic,.heif,.tif,.tiff,.png';

export default function PhotoUpload({ photoPoints, onPhotosUploaded, onClear }: Props) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const arr = Array.from(files);
    if (!arr.length) return;
    setIsUploading(true);
    setUploadProgress(10);
    try {
      setUploadProgress(40);
      const resp = await uploadPhotos(arr);
      setUploadProgress(100);
      onPhotosUploaded(resp.points, resp.warnings);
    } catch (err: any) {
      onPhotosUploaded([], [`Upload failed: ${err.message || 'Unknown error'}`]);
    } finally {
      setTimeout(() => { setIsUploading(false); setUploadProgress(0); }, 600);
    }
  }, [onPhotosUploaded]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const gpsCount = photoPoints.filter(p => p.has_gps).length;
  const noGpsCount = photoPoints.length - gpsCount;

  return (
    <div className="glass-card animate-fade-in">
      <div className="glass-card-header">
        <Camera size={16} className="icon" />
        <h3>Photo Upload</h3>
        {photoPoints.length > 0 && (
          <span className="badge badge-success" style={{ marginLeft: 'auto' }}>
            {gpsCount} GPS
          </span>
        )}
      </div>
      <div className="glass-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Dropzone */}
        <div
          className={`dropzone ${isDragOver ? 'drag-over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
        >
          <Upload size={28} className="icon" />
          <p>Drop geotagged photos here</p>
          <span className="hint">JPEG, HEIC, TIFF, PNG — multiple files</span>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED}
            multiple
            style={{ display: 'none' }}
            onChange={(e) => e.target.files && handleFiles(e.target.files)}
          />
        </div>

        {/* Progress */}
        {isUploading && (
          <div className="progress-bar">
            <div className="progress-bar-fill" style={{ width: `${uploadProgress}%` }} />
          </div>
        )}

        {/* Photo grid */}
        {photoPoints.length > 0 && (
          <>
            <div className="photo-grid">
              {photoPoints.slice(0, 12).map((p, i) => (
                <div key={i} className="photo-thumb">
                  <div className={`status-dot ${p.has_gps ? 'gps' : 'no-gps'}`} />
                  <span className="filename">{p.filename}</span>
                </div>
              ))}
              {photoPoints.length > 12 && (
                <div className="photo-thumb">
                  <span className="filename" style={{ color: 'var(--text-tertiary)' }}>
                    +{photoPoints.length - 12} more
                  </span>
                </div>
              )}
            </div>

            {/* Summary */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-success">
                <CheckCircle size={10} /> {gpsCount} with GPS
              </span>
              {noGpsCount > 0 && (
                <span className="badge badge-error">
                  <XCircle size={10} /> {noGpsCount} no GPS
                </span>
              )}
            </div>

            <button className="btn btn-ghost btn-sm" onClick={onClear}>
              <X size={12} /> Clear all photos
            </button>
          </>
        )}
      </div>
    </div>
  );
}
