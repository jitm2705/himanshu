import { useId, useState } from 'react';
import { compact } from '../utils';

function niceMax(v) {
  if (!(v > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return Math.ceil((v / p) * 2) / 2 * p;
}

/**
 * Line chart with hover tooltip.
 * data: [{ label, short, ...values }], series: [{ key, label, color, dashed, fill }]
 */
export function LineChart({ data, series, format = compact, height = 160 }) {
  const W = 600, H = 200;
  const gid = 'g' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const [hover, setHover] = useState(null);
  const n = data.length;
  const max = niceMax(Math.max(0, ...data.flatMap((d) => series.map((s) => d[s.key]))));
  const x = (i) => (n < 2 ? W / 2 : (i / (n - 1)) * W);
  const y = (v) => H - (v / max) * H;
  const path = (key) => data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' ');

  const tickCount = Math.min(6, n);
  const xTicks = tickCount < 2 ? [0] : Array.from({ length: tickCount }, (_, k) => Math.round((k * (n - 1)) / (tickCount - 1)));

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const f = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
    setHover(Math.round(f * (n - 1)));
  };
  const pos = (i) => `${n < 2 ? 50 : (i / (n - 1)) * 100}%`;
  const pt = hover !== null ? data[hover] : null;

  if (!n) return <div className="chart-empty muted small">No data for this period</div>;

  return (
    <div className="chart" style={{ gridTemplateRows: `${height}px 22px` }}>
      <div className="y-axis">
        {[1, 2 / 3, 1 / 3, 0].map((f) => <span key={f}>{format(max * f)}</span>)}
      </div>
      <div className="plot" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        <div className="grid-lines"><i /><i /><i /><i /></div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={series[0].color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={series[0].color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {series[0].fill !== false && n > 1 && (
            <path d={`${path(series[0].key)} L${W},${H} L0,${H} Z`} fill={`url(#${gid})`} />
          )}
          {[...series].reverse().map((s) => (
            <path key={s.key} d={path(s.key)} fill="none" stroke={s.color} strokeWidth={s.dashed ? 1.5 : 2}
              strokeDasharray={s.dashed ? '4 4' : undefined} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {pt && (
          <>
            <div className="cursor" style={{ left: pos(hover) }} />
            <div className="dot-marker" style={{ left: pos(hover), top: `${(y(pt[series[0].key]) / H) * 100}%`, borderColor: series[0].color }} />
            <div className={`tooltip ${hover > n * 0.6 ? 'flip' : ''}`} style={{ left: pos(hover) }}>
              <b>{pt.label}</b>
              {series.map((s) => (
                <div key={s.key}><i className="sw" style={{ background: s.color }} />{s.fmt ? s.fmt(pt[s.key]) : compact(pt[s.key])} {s.label}</div>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="x-axis">
        {xTicks.map((i) => <span key={i} style={{ left: pos(i) }}>{data[i].short || data[i].label}</span>)}
      </div>
    </div>
  );
}

/** Vertical bars; the highest bar is highlighted unless the user hovers another. */
export function BarChart({ data, format = compact, height = 170, color }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const peak = data.findIndex((d) => d.value === max);
  const [active, setActive] = useState(null);
  const on = active ?? peak;
  return (
    <div className="bars" style={{ height, gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }} onMouseLeave={() => setActive(null)}>
      {data.map((d, i) => (
        <div key={d.label} className={`bar-col ${i === on ? 'active' : ''}`} onMouseEnter={() => setActive(i)}>
          <span className="bar-val">{format(d.value)}</span>
          <div className="bar" style={{ height: `${Math.max(2, (d.value / max) * 100)}%`, ...(color && i === on ? { background: color } : {}) }} />
          <span className="bar-day" title={d.label}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Donut with legend. data: [{ label, value, color }] */
export function Donut({ data, size = 130, center, format = compact }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const R = 40, C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="donut">
      <div className="donut-chart" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={R} fill="none" stroke="var(--track)" strokeWidth="14" />
          {data.map((d) => {
            const len = (d.value / total) * C;
            const el = (
              <circle key={d.label} cx="50" cy="50" r={R} fill="none" stroke={d.color} strokeWidth="14"
                strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-offset} transform="rotate(-90 50 50)">
                <title>{`${d.label}: ${format(d.value)}`}</title>
              </circle>
            );
            offset += len;
            return el;
          })}
        </svg>
        {center && <div className="donut-center">{center}</div>}
      </div>
      <ul className="legend">
        {data.map((d) => (
          <li key={d.label}>
            <i style={{ background: d.color }} />
            <span>{d.label}</span>
            <b>{format(d.value)}</b>
            <span className="muted small">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Semi-circular tick gauge, value 0–100 */
export function Gauge({ value, children }) {
  const TICKS = 48, START = 200, SWEEP = 220;
  const lit = Math.round((value / 100) * TICKS);
  return (
    <div className="gauge">
      <svg viewBox="0 0 200 130">
        {Array.from({ length: TICKS }, (_, i) => {
          const a = ((START - (i / (TICKS - 1)) * SWEEP) * Math.PI) / 180;
          return (
            <line key={i} x1={100 + 70 * Math.cos(a)} y1={100 - 70 * Math.sin(a)} x2={100 + 86 * Math.cos(a)} y2={100 - 86 * Math.sin(a)}
              stroke={i < lit ? 'var(--green)' : 'var(--track)'} strokeWidth="3" strokeLinecap="round" />
          );
        })}
      </svg>
      <div className="gauge-center">{children}</div>
    </div>
  );
}
