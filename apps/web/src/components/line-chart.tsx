'use client';

import * as React from 'react';

export interface ChartSeries {
  id: string;
  label: string;
  color: string;
  points: Array<{ x: number; y: number }>;
  dashed?: boolean;
}

export interface ChartBand {
  from: number;
  to: number;
  label?: string;
}

export interface ChartMarker {
  x: number;
  label: string;
  color: string;
}

interface LineChartProps {
  title: string;
  series: ChartSeries[];
  xLabel: string;
  yLabel: string;
  yMin?: number;
  yMax?: number;
  formatY?: (y: number) => string;
  bands?: ChartBand[];
  markers?: ChartMarker[];
  thresholdY?: { y: number; label: string };
}

const W = 640;
const H = 240;
const PAD = { top: 16, right: 16, bottom: 34, left: 48 };

function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || 1;
  const raw = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => span / s <= count) ?? raw;
  const ticks: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) ticks.push(Math.round(v * 1000) / 1000);
  return ticks;
}

/** Dependency-free SVG line chart themed by CSS tokens; hover shows values at the pointer. */
export function LineChart({
  title,
  series,
  xLabel,
  yLabel,
  yMin,
  yMax,
  formatY = y => String(Math.round(y * 100) / 100),
  bands = [],
  markers = [],
  thresholdY,
}: LineChartProps) {
  const [hoverX, setHoverX] = React.useState<number | null>(null);
  const all = series.flatMap(s => s.points);
  const xMax = Math.max(1, ...all.map(p => p.x));
  const lo = yMin ?? Math.min(0, ...all.map(p => p.y));
  const hi = yMax ?? Math.max(1, ...all.map(p => p.y)) * 1.08;

  const sx = (x: number) => PAD.left + (x / xMax) * (W - PAD.left - PAD.right);
  const sy = (y: number) => PAD.top + (1 - (Math.min(hi, Math.max(lo, y)) - lo) / (hi - lo || 1)) * (H - PAD.top - PAD.bottom);

  const xTicks = niceTicks(0, xMax, 8);
  const yTicks = niceTicks(lo, hi, 4);

  const valueAt = (s: ChartSeries, x: number) => {
    let best = s.points[0];
    for (const p of s.points) if (Math.abs(p.x - x) < Math.abs(best.x - x)) best = p;
    return best;
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const x = ((px - PAD.left) / (W - PAD.left - PAD.right)) * xMax;
    setHoverX(x >= 0 && x <= xMax ? x : null);
  };

  return (
    <figure className="p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs space-y-2">
      <figcaption className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">{title}</span>
        <span className="flex flex-wrap items-center gap-3">
          {series.map(s => (
            <span key={s.id} className="flex items-center gap-1.5 text-[11px] text-[var(--color-text-muted)]">
              <svg width="16" height="6" aria-hidden="true">
                <line x1="0" y1="3" x2="16" y2="3" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dashed ? '4 3' : undefined} />
              </svg>
              {s.label}
            </span>
          ))}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto touch-none select-none"
        role="img"
        aria-label={title}
        onPointerMove={onMove}
        onPointerLeave={() => setHoverX(null)}
      >
        {bands.map((b, i) => (
          <g key={i}>
            <rect x={sx(b.from)} y={PAD.top} width={Math.max(0, sx(b.to) - sx(b.from))} height={H - PAD.top - PAD.bottom} fill="var(--color-chart-fridge)" />
            {b.label && (
              <text x={(sx(b.from) + sx(b.to)) / 2} y={PAD.top + 12} textAnchor="middle" fontSize="10" fill="var(--color-text-subtle)">
                {b.label}
              </text>
            )}
          </g>
        ))}
        {yTicks.map(v => (
          <g key={`y${v}`}>
            <line x1={PAD.left} x2={W - PAD.right} y1={sy(v)} y2={sy(v)} stroke="var(--color-chart-grid)" />
            <text x={PAD.left - 6} y={sy(v) + 3} textAnchor="end" fontSize="10" fill="var(--color-text-subtle)">
              {formatY(v)}
            </text>
          </g>
        ))}
        {xTicks.map(v => (
          <text key={`x${v}`} x={sx(v)} y={H - PAD.bottom + 14} textAnchor="middle" fontSize="10" fill="var(--color-text-subtle)">
            {v}
          </text>
        ))}
        <text x={(PAD.left + W - PAD.right) / 2} y={H - 4} textAnchor="middle" fontSize="10" fill="var(--color-text-muted)">
          {xLabel}
        </text>
        <text x={12} y={(PAD.top + H - PAD.bottom) / 2} textAnchor="middle" fontSize="10" fill="var(--color-text-muted)" transform={`rotate(-90 12 ${(PAD.top + H - PAD.bottom) / 2})`}>
          {yLabel}
        </text>
        {thresholdY && (
          <g>
            <line x1={PAD.left} x2={W - PAD.right} y1={sy(thresholdY.y)} y2={sy(thresholdY.y)} stroke="var(--color-text-subtle)" strokeDasharray="5 4" />
            <text x={W - PAD.right - 4} y={sy(thresholdY.y) - 4} textAnchor="end" fontSize="10" fill="var(--color-text-subtle)">
              {thresholdY.label}
            </text>
          </g>
        )}
        {series.map(s => (
          <polyline
            key={s.id}
            fill="none"
            stroke={s.color}
            strokeWidth="2.25"
            strokeLinejoin="round"
            strokeDasharray={s.dashed ? '6 4' : undefined}
            points={s.points.map(p => `${sx(p.x)},${sy(p.y)}`).join(' ')}
          />
        ))}
        {markers.map((m, i) => (
          <g key={i}>
            <line x1={sx(m.x)} x2={sx(m.x)} y1={PAD.top} y2={H - PAD.bottom} stroke={m.color} strokeDasharray="2 3" />
            <text
              x={sx(m.x) > W - PAD.right - 60 ? sx(m.x) - 3 : sx(m.x) + 3}
              y={PAD.top + 24 + i * 12}
              textAnchor={sx(m.x) > W - PAD.right - 60 ? 'end' : 'start'}
              fontSize="10"
              fill={m.color}
            >
              {m.label}
            </text>
          </g>
        ))}
        {hoverX !== null && series.length > 0 && (
          <g pointerEvents="none">
            <line x1={sx(hoverX)} x2={sx(hoverX)} y1={PAD.top} y2={H - PAD.bottom} stroke="var(--color-text-subtle)" />
            {series.map(s => {
              const p = valueAt(s, hoverX);
              return p ? <circle key={s.id} cx={sx(p.x)} cy={sy(p.y)} r="3.5" fill={s.color} /> : null;
            })}
          </g>
        )}
      </svg>
      {hoverX !== null && series.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-[var(--color-text-muted)]">
          <span>{xLabel}: {Math.round(hoverX * 4) / 4}</span>
          {series.map(s => {
            const p = valueAt(s, hoverX);
            return p ? (
              <span key={s.id} style={{ color: s.color }}>
                {s.label}: {formatY(p.y)}
              </span>
            ) : null;
          })}
        </div>
      )}
    </figure>
  );
}
