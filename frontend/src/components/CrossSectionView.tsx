import React from 'react';

interface Props {
  tableWidth: number;
  frontHeight: number;
  backHeight: number;
  rowSpacing: number;
  groundClearance: number;
  frontOverhang: number;
  postSpacing: number;
  postEmbedment: number;
  tiltDeg: number | null;
}

/**
 * Dynamic SVG cross-section view of a PV table row.
 * Renders side-view showing posts, modules, ground line, and dimension annotations.
 */
export default function CrossSectionView({
  tableWidth, frontHeight, backHeight, rowSpacing,
  groundClearance, frontOverhang, postSpacing, postEmbedment, tiltDeg,
}: Props) {
  // SVG dimensions and scaling
  const svgW = 520;
  const svgH = 260; // slightly taller to fit labels
  const pad = 40;
  const groundY = svgH - 60;

  // Scale: fit the total width (table + spacing + partial next table) into the SVG
  const totalSceneWidth = tableWidth + rowSpacing + tableWidth * 0.3;
  const scaleX = (svgW - pad * 2) / (totalSceneWidth || 1);
  const maxHeight = Math.max(backHeight, frontHeight) + postEmbedment + 0.5;
  const scaleY = (groundY - pad) / (maxHeight || 1);
  const scale = Math.min(scaleX, scaleY);

  // Helper: convert meters to SVG pixels
  const mx = (m: number) => pad + m * scale;
  const my = (m: number) => groundY - m * scale;

  // Helper: get module height at a specific horizontal distance from the front edge
  const getModuleHeightAt = (m: number) => {
    const frac = m / (tableWidth || 1);
    return frontHeight + frac * (backHeight - frontHeight);
  };

  // Table 1 geometry
  const t1FrontX = mx(0);
  const t1BackX = mx(tableWidth);
  const t1FrontY = my(frontHeight);
  const t1BackY = my(backHeight);

  // Table 2 (partial, showing row spacing)
  const t2Start = tableWidth + rowSpacing;
  const t2FrontX = mx(t2Start);
  const t2BackX = mx(t2Start + tableWidth * 0.3);
  const t2FrontY = t1FrontY;
  const t2BackY = my(getModuleHeightAt(tableWidth * 0.3));

  // Posts for table 1
  const frontPostM = frontOverhang;
  const backPostM = frontOverhang + postSpacing;
  
  const posts = [
    { x: mx(frontPostM), topY: my(getModuleHeightAt(frontPostM)), m: frontPostM },
    { x: mx(backPostM), topY: my(getModuleHeightAt(backPostM)), m: backPostM },
  ];

  // Post for table 2
  const t2FrontPostM = t2Start + frontOverhang;
  const t2FrontPostX = mx(t2FrontPostM);
  const t2FrontPostTopY = my(getModuleHeightAt(frontOverhang));

  // Dimension line helper
  const DimLine = ({ x1, y1, x2, y2, label, color = '#ef4444', offset = 0 }: {
    x1: number; y1: number; x2: number; y2: number;
    label: string; color?: string; offset?: number;
  }) => {
    const midX = (x1 + x2) / 2 + offset;
    const midY = (y1 + y2) / 2 + offset;
    return (
      <g>
        <line x1={x1} y1={y1} x2={x2} y2={y2}
          stroke={color} strokeWidth={0.8} strokeDasharray="3,2" />
        {/* Tick marks */}
        <line x1={x1 - 3} y1={y1} x2={x1 + 3} y2={y1}
          stroke={color} strokeWidth={0.8} />
        <line x1={x2 - 3} y1={y2} x2={x2 + 3} y2={y2}
          stroke={color} strokeWidth={0.8} />
        <text x={midX} y={midY - 4} fill={color}
          fontSize={9} textAnchor="middle" fontFamily="Inter, sans-serif">
          {label}
        </text>
      </g>
    );
  };

  return (
    <svg
      viewBox={`0 0 ${svgW} ${svgH}`}
      width="100%"
      style={{ background: 'var(--bg-elevated)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}
    >
      {/* Ground line */}
      <line x1={0} y1={groundY} x2={svgW} y2={groundY}
        stroke="#22c55e" strokeWidth={1.5} />
      {/* Ground fill */}
      <rect x={0} y={groundY} width={svgW} height={svgH - groundY}
        fill="#22c55e" opacity={0.08} />

      {/* Post embedment */}
      {posts.map((p, i) => (
        <line key={`emb-${i}`} x1={p.x} y1={groundY} x2={p.x} y2={groundY + postEmbedment * scale}
          stroke="#6b7280" strokeWidth={3} strokeDasharray="2,2" />
      ))}
      {/* T2 embedment */}
      <line x1={t2FrontPostX} y1={groundY} x2={t2FrontPostX} y2={groundY + postEmbedment * scale}
        stroke="#6b7280" strokeWidth={3} strokeDasharray="2,2" opacity={0.5} />

      {/* Support posts */}
      {posts.map((p, i) => (
        <line key={`post-${i}`} x1={p.x} y1={groundY} x2={p.x} y2={p.topY}
          stroke="#9ca3af" strokeWidth={3} strokeLinecap="square" />
      ))}
      
      {/* Diagonal brace (from back post to middle of module) */}
      {posts.length >= 2 && posts[1].m <= tableWidth && (
        <line 
          x1={posts[1].x} 
          y1={posts[1].topY + (groundY - posts[1].topY) * 0.35} // 35% down the back post
          x2={mx(frontOverhang + postSpacing * 0.4)} // 40% along the spacing
          y2={my(getModuleHeightAt(frontOverhang + postSpacing * 0.4))}
          stroke="#9ca3af" strokeWidth={2} strokeLinecap="round" 
        />
      )}

      {/* Module surface - Table 1 */}
      <line x1={t1FrontX} y1={t1FrontY} x2={t1BackX} y2={t1BackY}
        stroke="#3b82f6" strokeWidth={4} strokeLinecap="round" />
      {/* Module surface highlight */}
      <line x1={t1FrontX} y1={t1FrontY - 1} x2={t1BackX} y2={t1BackY - 1}
        stroke="#60a5fa" strokeWidth={1} opacity={0.5} />

      {/* Table 2 (partial) */}
      <line x1={t2FrontX} y1={t2FrontY} x2={t2BackX} y2={t2BackY}
        stroke="#3b82f6" strokeWidth={3} strokeLinecap="round" opacity={0.5} />
      {/* Partial post for table 2 */}
      <line x1={t2FrontPostX} y1={groundY} x2={t2FrontPostX} y2={t2FrontPostTopY}
        stroke="#9ca3af" strokeWidth={3} strokeLinecap="square" opacity={0.5} />

      {/* ── Dimension lines ────────────────────────────────────────── */}

      {/* Front height */}
      <DimLine x1={t1FrontX - 20} y1={groundY} x2={t1FrontX - 20} y2={t1FrontY}
        label={`${frontHeight.toFixed(1)} m`} />

      {/* Back height */}
      <DimLine x1={t1BackX + 15} y1={groundY} x2={t1BackX + 15} y2={t1BackY}
        label={`${backHeight.toFixed(1)} m`} />

      {/* Table width (top) */}
      <DimLine x1={t1FrontX} y1={t1BackY - 25} x2={t1BackX} y2={t1BackY - 25}
        label={`${tableWidth.toFixed(2)} m`} />

      {/* Post Spacing (bottom under ground) */}
      <DimLine x1={posts[0].x} y1={groundY + 25} x2={posts[1].x} y2={groundY + 25}
        label={`${postSpacing.toFixed(2)} m`} color="#f59e0b" />

      {/* Row spacing (top right between tables) */}
      <DimLine x1={t1BackX} y1={t1BackY - 10} x2={t2FrontX} y2={t1BackY - 10}
        label={`${rowSpacing.toFixed(2)} m`} color="#ef4444" />

      {/* Ground clearance */}
      {groundClearance > 0 && (
        <DimLine x1={t1FrontX + 10} y1={groundY} x2={t1FrontX + 10} y2={my(groundClearance)}
          label={`${groundClearance.toFixed(2)} m`} color="#a78bfa" />
      )}

      {/* Tilt angle arc */}
      {tiltDeg !== null && tiltDeg > 0 && (
        <g>
          {/* Horizontal reference */}
          <line x1={t1FrontX} y1={t1FrontY} x2={t1FrontX + 50} y2={t1FrontY}
            stroke="#f97316" strokeWidth={0.7} strokeDasharray="2,2" />
          <text x={t1FrontX + 55} y={t1FrontY - 2} fill="#f97316"
            fontSize={10} fontFamily="Inter, sans-serif">
            {tiltDeg.toFixed(1)}°
          </text>
        </g>
      )}

      {/* Labels */}
      <text x={svgW / 2} y={16} fill="var(--text-muted)" fontSize={10}
        textAnchor="middle" fontFamily="Inter, sans-serif" opacity={0.7}>
        Cross-Section View
      </text>
    </svg>
  );
}
