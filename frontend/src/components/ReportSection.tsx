import React, { useEffect, useState } from 'react';
import { FileText, Copy, Download, AlertTriangle } from 'lucide-react';
import { getReportData } from '../api/geodataApi';
import type { GeodataReportSection } from '../types';

export default function ReportSection() {
  const [report, setReport] = useState<GeodataReportSection | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getReportData().then(setReport).catch(() => {});
  }, []);

  const reportText = report
    ? [
        `Geodata Report`,
        `==============`,
        `Orthophoto Source: ${report.orthophoto_source}`,
        `Elevation Source: ${report.elevation_source}`,
        report.resolution_m ? `Resolution: ~${report.resolution_m.toFixed(0)} m` : '',
        report.crs ? `CRS: ${report.crs}` : '',
        report.access_date ? `Access Date: ${report.access_date}` : '',
        '',
        ...report.warnings.map(w => `⚠ ${w}`),
        '',
        `Disclaimer: ${report.disclaimer}`,
      ].filter(Boolean).join('\n')
    : '';

  const handleCopy = () => {
    navigator.clipboard.writeText(reportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([reportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'geodata_report.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="glass-card animate-fade-in">
      <div className="glass-card-header">
        <FileText size={16} className="icon" />
        <h3>Geodata Report</h3>
      </div>
      <div className="glass-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {report ? (
          <>
            <div className="stat-row">
              <span className="stat-label">Orthophoto</span>
              <span className="stat-value" style={{ fontSize: 11 }}>{report.orthophoto_source}</span>
            </div>
            <div className="stat-row">
              <span className="stat-label">Elevation</span>
              <span className="stat-value" style={{ fontSize: 11 }}>{report.elevation_source}</span>
            </div>
            {report.resolution_m && (
              <div className="stat-row">
                <span className="stat-label">Resolution</span>
                <span className="stat-value">~{report.resolution_m.toFixed(0)} m</span>
              </div>
            )}
            {report.crs && (
              <div className="stat-row">
                <span className="stat-label">CRS</span>
                <span className="stat-value">{report.crs}</span>
              </div>
            )}
            {report.access_date && (
              <div className="stat-row">
                <span className="stat-label">Access Date</span>
                <span className="stat-value">{report.access_date}</span>
              </div>
            )}

            {report.warnings.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {report.warnings.map((w, i) => (
                  <div key={i} className="warning-banner warning">
                    <AlertTriangle size={12} className="icon" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="warning-banner info" style={{ fontSize: 10, lineHeight: 1.5 }}>
              {report.disclaimer}
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-secondary btn-sm" onClick={handleCopy}>
                <Copy size={12} /> {copied ? 'Copied!' : 'Copy'}
              </button>
              <button className="btn btn-secondary btn-sm" onClick={handleDownload}>
                <Download size={12} /> Download .txt
              </button>
            </div>
          </>
        ) : (
          <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)', fontSize: 12 }}>
            Fetch geodata first to generate the report section.
          </div>
        )}
      </div>
    </div>
  );
}
