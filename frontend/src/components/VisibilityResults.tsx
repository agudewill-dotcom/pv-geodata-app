import React from 'react';
import { Eye, CheckCircle, AlertTriangle, XCircle, HelpCircle } from 'lucide-react';
import type { VisibilityResult } from '../types';
import { VisibilityClass } from '../types';

interface Props {
  results: VisibilityResult[];
}

const classConfig: Record<VisibilityClass, { label: string; badge: string; icon: typeof CheckCircle }> = {
  [VisibilityClass.CLEAR]: { label: 'Clear', badge: 'badge-success', icon: CheckCircle },
  [VisibilityClass.MAY_OBSTRUCT]: { label: 'May Obstruct', badge: 'badge-warning', icon: AlertTriangle },
  [VisibilityClass.OBSTRUCTED]: { label: 'Obstructed', badge: 'badge-error', icon: XCircle },
  [VisibilityClass.INSUFFICIENT_DATA]: { label: 'Insufficient Data', badge: 'badge-neutral', icon: HelpCircle },
  [VisibilityClass.LOW_CONFIDENCE]: { label: 'Low Confidence', badge: 'badge-info', icon: HelpCircle },
};

export default function VisibilityResults({ results }: Props) {
  if (!results.length) {
    return (
      <div className="glass-card animate-fade-in">
        <div className="glass-card-header">
          <Eye size={16} className="icon" />
          <h3>Visibility Analysis</h3>
        </div>
        <div className="glass-card-body" style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)', fontSize: 12 }}>
          <Eye size={28} style={{ opacity: 0.3, marginBottom: 8 }} />
          <p>Run visibility checks from the photo points to see results here.</p>
        </div>
      </div>
    );
  }

  const clearCount = results.filter(r => r.classification === VisibilityClass.CLEAR).length;
  const mayCount = results.filter(r => r.classification === VisibilityClass.MAY_OBSTRUCT).length;
  const obstCount = results.filter(r => r.classification === VisibilityClass.OBSTRUCTED).length;

  return (
    <div className="glass-card animate-fade-in">
      <div className="glass-card-header">
        <Eye size={16} className="icon" />
        <h3>Visibility Analysis</h3>
        <span className="badge badge-neutral" style={{ marginLeft: 'auto' }}>
          {results.length} checks
        </span>
      </div>
      <div className="glass-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Summary */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge badge-success">{clearCount} Clear</span>
          {mayCount > 0 && <span className="badge badge-warning">{mayCount} May Obstruct</span>}
          {obstCount > 0 && <span className="badge badge-error">{obstCount} Obstructed</span>}
        </div>

        {/* Results table */}
        <div style={{ overflowX: 'auto' }}>
          <table className="vis-table">
            <thead>
              <tr>
                <th>Point</th>
                <th>Distance</th>
                <th>Classification</th>
                <th>Confidence</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r, i) => {
                const cfg = classConfig[r.classification];
                const Icon = cfg.icon;
                return (
                  <tr key={i}>
                    <td style={{ fontWeight: 600, fontSize: 11 }}>
                      {r.camera_point?.filename || `Point ${i + 1}`}
                    </td>
                    <td>
                      {r.profile && r.profile.total_distance_m > 0
                        ? r.profile.total_distance_m > 1000
                          ? `${(r.profile.total_distance_m / 1000).toFixed(1)} km`
                          : `${r.profile.total_distance_m.toFixed(0)} m`
                        : '—'}
                    </td>
                    <td>
                      <span className={`badge ${cfg.badge}`}>
                        <Icon size={10} /> {cfg.label}
                      </span>
                    </td>
                    <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {(r.confidence * 100).toFixed(0)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
