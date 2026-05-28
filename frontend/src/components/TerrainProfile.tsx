import React, { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { TrendingUp } from 'lucide-react';
import type { TerrainProfile as TerrainProfileType } from '../types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

interface Props {
  profile: TerrainProfileType | null;
  cameraHeight?: number;
  targetHeight?: number;
}

export default function TerrainProfile({ profile, cameraHeight = 1.5, targetHeight = 3.0 }: Props) {
  const chartData = useMemo(() => {
    if (!profile || !profile.points.length) return null;

    const labels = profile.points.map(p =>
      p.distance_m > 1000
        ? `${(p.distance_m / 1000).toFixed(1)} km`
        : `${p.distance_m.toFixed(0)} m`
    );

    const elevations = profile.points.map(p => p.elevation_m);

    // LOS line
    const camElev = profile.points[0].elevation_m + cameraHeight;
    const tgtElev = profile.points[profile.points.length - 1].elevation_m + targetHeight;
    const losLine = profile.points.map(p => {
      const t = p.distance_m / profile.total_distance_m;
      return camElev + t * (tgtElev - camElev);
    });

    return {
      labels,
      datasets: [
        {
          label: 'Terrain',
          data: elevations,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          fill: true,
          tension: 0.3,
          pointRadius: 0,
          borderWidth: 2,
        },
        {
          label: 'Line of Sight',
          data: losLine,
          borderColor: '#06b6d4',
          borderDash: [6, 4],
          pointRadius: 0,
          borderWidth: 1.5,
          fill: false,
        },
      ],
    };
  }, [profile, cameraHeight, targetHeight]);

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top' as const,
        labels: { color: '#94a3b8', font: { size: 10, family: 'Inter' }, boxWidth: 12 },
      },
      tooltip: {
        backgroundColor: '#1e293b',
        titleColor: '#f8fafc',
        bodyColor: '#cbd5e1',
        borderColor: 'rgba(255,255,255,0.1)',
        borderWidth: 1,
        padding: 8,
        titleFont: { size: 11, family: 'Inter' },
        bodyFont: { size: 11, family: 'Inter' },
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(255,255,255,0.04)' },
        ticks: {
          color: '#64748b',
          font: { size: 9, family: 'Inter' },
          maxTicksLimit: 10,
        },
        title: { display: true, text: 'Distance', color: '#64748b', font: { size: 10 } },
      },
      y: {
        grid: { color: 'rgba(255,255,255,0.04)' },
        ticks: { color: '#64748b', font: { size: 9, family: 'Inter' } },
        title: { display: true, text: 'Elevation (m)', color: '#64748b', font: { size: 10 } },
      },
    },
  }), []);

  return (
    <div className="glass-card animate-fade-in">
      <div className="glass-card-header">
        <TrendingUp size={16} className="icon" />
        <h3>Terrain Profile</h3>
        {profile && (
          <span className="badge badge-neutral" style={{ marginLeft: 'auto' }}>
            {profile.total_distance_m > 1000
              ? `${(profile.total_distance_m / 1000).toFixed(1)} km`
              : `${profile.total_distance_m.toFixed(0)} m`}
          </span>
        )}
      </div>
      <div className="glass-card-body">
        {chartData ? (
          <div style={{ height: 220 }}>
            <Line data={chartData} options={options} />
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '32px 16px',
            color: 'var(--text-muted)',
            fontSize: 12,
          }}>
            <TrendingUp size={28} style={{ opacity: 0.3, marginBottom: 8 }} />
            <p>Fetch geodata and select two points to generate a terrain profile.</p>
          </div>
        )}
      </div>
    </div>
  );
}
