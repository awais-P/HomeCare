/** Small building blocks for the admin panel: line icons and SVG charts (no chart library). */

const ICONS = {
  dashboard: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  orders: 'M6 8h12l-1 12H7L6 8zm3 0V6a3 3 0 0 1 6 0v2',
  jobs: 'M14.7 6.3a4 4 0 0 0-5.4 5.2L4 16.8V20h3.2l5.3-5.3a4 4 0 0 0 5.2-5.4l-2.4 2.4-2.3-.6-.6-2.3z',
  map: 'M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
  safety: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM9 12l2 2 4-4',
  applications: 'M6 3h9l3 3v15H6zM9 11h6M9 15h6M9 7h3',
  partners: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 2.7-5 6-5s6 2 6 5M16 11a3 3 0 1 0 0-6M21 20c0-2.4-1.6-4.2-4-4.8',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15.1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  users: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6',
  login: 'M10 17l5-5-5-5M15 12H3M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5',
  online: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  cash: 'M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18',
  menu: 'M4 6h16M4 12h16M4 18h16',
  logout: 'M14 17l5-5-5-5M19 12H8M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  bike: 'M6 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15l4-7h5l3 7',
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const shortDay = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-PK', { day: 'numeric', month: 'short' });

/** Line/area chart for daily series (e.g. orders and sign-ups over 14 days). */
export function LineChart({
  days,
  lines,
  height = 240,
}: {
  days: string[];
  lines: { label: string; color: string; values: number[] }[];
  height?: number;
}) {
  const width = 720;
  const pad = { l: 36, r: 12, t: 12, b: 28 };
  const max = Math.max(4, ...lines.flatMap((l) => l.values));
  const step = Math.ceil(max / 4);
  const top = step * 4;
  const x = (i: number) => pad.l + (i * (width - pad.l - pad.r)) / Math.max(1, days.length - 1);
  const y = (v: number) => pad.t + (1 - v / top) * (height - pad.t - pad.b);
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={lines.map((l) => l.label).join(' and ') + ' per day'}>
        {[0, 1, 2, 3, 4].map((g) => (
          <g key={g}>
            <line x1={pad.l} x2={width - pad.r} y1={y(g * step)} y2={y(g * step)} className="grid" />
            <text x={pad.l - 8} y={y(g * step) + 4} textAnchor="end" className="axis">
              {g * step}
            </text>
          </g>
        ))}
        {days.map((d, i) =>
          i % 2 === 0 || i === days.length - 1 ? (
            <text key={d} x={x(i)} y={height - 8} textAnchor="middle" className="axis">
              {shortDay(d)}
            </text>
          ) : null,
        )}
        {lines.map((l) => {
          const pts = l.values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
          return (
            <g key={l.label}>
              <polygon points={`${x(0)},${y(0)} ${pts} ${x(l.values.length - 1)},${y(0)}`} fill={l.color} opacity="0.08" />
              <polyline points={pts} fill="none" stroke={l.color} strokeWidth="2.5" strokeLinejoin="round" />
              {l.values.map((v, i) => (
                <circle key={i} cx={x(i)} cy={y(v)} r="3" fill="#fff" stroke={l.color} strokeWidth="2">
                  <title>{`${shortDay(days[i])}: ${v} ${l.label.toLowerCase()}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
      <div className="legend">
        {lines.map((l) => (
          <span key={l.label}>
            <i style={{ background: l.color }} /> {l.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Small vertical bars (website visits per day). */
export function BarChart({ days, values, color }: { days: string[]; values: number[]; color: string }) {
  const max = Math.max(1, ...values);
  return (
    <div className="bars" role="img" aria-label="Website visits per day">
      {values.map((v, i) => (
        <div key={days[i]} className="bar-col" title={`${shortDay(days[i])}: ${v} visits`}>
          <div className="bar" style={{ height: `${Math.max(3, (v / max) * 100)}%`, background: color }} />
        </div>
      ))}
    </div>
  );
}
