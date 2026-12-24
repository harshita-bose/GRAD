import type { ReactNode } from 'react';
export function Slider({ label, value, unit, min, max, step, onChange, digits }: { label: string; value: number; unit?: string; min: number; max: number; step: number; digits?: number; onChange: (v: number) => void }) {
  const text = `${digits === undefined ? value : value.toFixed(digits)}${unit ? ' ' + unit : ''}`;
  return (
    <label><span>{label}</span><span className="num">{text.replace('-', '−')}</span>
      <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={text} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}
export function Out({ items }: { items: [string, string][] }) {
  return <dl className="out" aria-live="polite">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v.replace('-', '−')}</dd></div>)}</dl>;
}
export function Seg<T extends string>({ options, value, onChange, label }: { options: [T, string][]; value: T; onChange: (v: T) => void; label: string }) {
  return <div className="seg" role="group" aria-label={label}>{options.map(([k, t]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)}>{t}</button>)}</div>;
}
export function Frame({ title, text, reset, children }: { title: string; text: string; reset: () => void; children: ReactNode }) {
  return (
    <section className="demo card not-prose" aria-label={`Demo: ${title}`}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h3>{title}</h3><button type="button" className="btn" onClick={reset}>Reset</button></div>
      <p className="muted mt-1">{text}</p>{children}
    </section>
  );
}
type P = [number, number];
/** Small line plot. x and y are data ranges; labels are plain text. */
export function Plot({ x, y, xl, yl, curves, marks = [], area, label, xt, yt, h = 230, w = 480 }: {
  x: P; y: P; xl: string; yl: string; label: string; xt: number[]; yt: number[]; h?: number; w?: number; area?: { x: P; y: number };
  curves: { f?: (x: number) => number; pts?: P[]; c: string; dash?: boolean; name?: string; n?: number }[]; marks?: { x: number; y: number; c: string }[];
}) {
  const W = w, L = 46, R = 12, T = 26, B = 40;
  const X = (v: number) => L + ((v - x[0]) / (x[1] - x[0])) * (W - L - R), Y = (v: number) => T + (1 - (v - y[0]) / (y[1] - y[0])) * (h - T - B);
  const fmt = (v: number) => String(+v.toPrecision(4)).replace('-', '−');
  const clip = (v: number) => Math.max(y[0] - 9 * (y[1] - y[0]), Math.min(y[1] + 9 * (y[1] - y[0]), v));
  const id = 'c' + label.replace(/\W/g, '');
  return (
    <svg className="diagram" viewBox={`0 0 ${W} ${h}`} role="img" aria-label={label}>
      <clipPath id={id}><rect x={L} y={T} width={W - L - R} height={h - T - B} /></clipPath>
      {area && <rect x={X(area.x[0])} width={X(area.x[1]) - X(area.x[0])} y={Y(area.y)} height={Y(y[0]) - Y(area.y)} fill="var(--surface-2)" stroke="var(--edge)" />}
      {xt.map((v) => <g key={v}><path className="grid-l" d={`M${X(v)} ${T}V${h - B}`} /><text x={X(v)} y={h - B + 17} textAnchor="middle" style={{ fontSize: 13, fill: 'var(--muted)' }}>{fmt(v)}</text></g>)}
      {yt.map((v) => <g key={v}><path className={v === 0 ? 'axis-l' : 'grid-l'} d={`M${L} ${Y(v)}H${W - R}`} /><text x={L - 7} y={Y(v) + 4} textAnchor="end" style={{ fontSize: 13, fill: 'var(--muted)' }}>{fmt(v)}</text></g>)}
      <g clipPath={`url(#${id})`}>{curves.map((c, i) => {
        const n = c.n ?? 400;
        const p: P[] = c.pts ?? Array.from({ length: n + 1 }, (_, k) => { const v = x[0] + ((x[1] - x[0]) * k) / n; return [v, c.f!(v)]; });
        return <path key={i} d={'M' + p.map(([a, b]) => `${X(a).toFixed(1)} ${Y(clip(b)).toFixed(1)}`).join('L')} fill="none" stroke={c.c} strokeWidth="2.4" strokeDasharray={c.dash ? '7 4' : undefined} strokeLinejoin="round" />;
      })}{marks.map((m, i) => <circle key={i} cx={X(m.x)} cy={Y(m.y)} r="6.5" fill={m.c} stroke="var(--bg)" strokeWidth="2" />)}</g>
      <text x={L} y={16} style={{ fontSize: 14 }}>{yl}</text><text x={W - R} y={h - 6} textAnchor="end" style={{ fontSize: 14 }}>{xl}</text>
      {curves.filter((c) => c.name).length > 1 && curves.filter((c) => c.name).map((c, i, a) => <g key={c.name} transform={`translate(${W - R - (a.length - i) * 118} 11)`}><path d="M0 0H24" stroke={c.c} strokeWidth="2.6" strokeDasharray={c.dash ? '7 4' : undefined} /><text x="30" y="5" style={{ fontSize: 13.5 }}>{c.name}</text></g>)}
    </svg>
  );
}
