import { useRef, useState, type PointerEvent } from 'react';
import { traceParallel, twoLens } from '../../lib/physics/lenses';
import { Frame, Out, Slider } from './ui';
const start = { f1: 100, f2: -50, d: 70 };
const H = 260, AX = 130, X0 = 150, S = 1.55; // pixels per mm
const lens = (x: number, f: number) => (f > 0 ? `M${x} 34C${x + 15} 80 ${x + 15} 180 ${x} 226C${x - 15} 180 ${x - 15} 80 ${x} 34Z` : `M${x - 11} 34H${x + 11}C${x + 3} 90 ${x + 3} 170 ${x + 11} 226H${x - 11}C${x - 3} 170 ${x - 3} 90 ${x - 11} 34Z`);
const mm = (v: number) => (Number.isFinite(v) ? `${Math.abs(v) >= 1e4 ? v.toExponential(1) : +v.toFixed(1)} mm` : 'infinite');
export default function TwoLens() {
  const [s, set] = useState(start);
  const svg = useRef<SVGSVGElement>(null), grab = useRef<null | 'd' | 'f1' | 'f2'>(null);
  const { f, bfd } = twoLens(s.f1, s.f2, s.d);
  const x2 = X0 + s.d * S;
  const px = (e: PointerEvent) => { const r = svg.current!.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 640; };
  const lim = (v: number, a: number, b: number) => Math.round(Math.max(a, Math.min(b, v)));
  const move = (e: PointerEvent) => {
    if (!grab.current) return;
    const v = (px(e) - X0) / S;
    if (grab.current === 'd') set({ ...s, d: lim(v, 10, 150) });
    else if (grab.current === 'f1') set({ ...s, f1: lim(v, 40, 250) });
    else { let q = lim(v - s.d, -150, 150); if (Math.abs(q) < 25) q = q < 0 ? -25 : 25; set({ ...s, f2: q }); }
  };
  const handle = (k: 'd' | 'f1' | 'f2', x: number, y: number, c: string, name: string) => (
    <g onPointerDown={(e) => { grab.current = k; svg.current!.setPointerCapture(e.pointerId); }} style={{ cursor: 'ew-resize', touchAction: 'none' }}>
      <circle cx={x} cy={y} r="18" fill="transparent" /><circle cx={x} cy={y} r="7" fill={c} stroke="var(--bg)" strokeWidth="2" /><text x={x} y={y + 24} textAnchor="middle" style={{ fontSize: 14 }}>{name}</text>
    </g>);
  const xi = x2 + bfd * S;
  return (
    <Frame title="Two thin lenses" text="Parallel light from a distant object enters from the left. Drag the dots in the picture or use the sliders." reset={() => set(start)}>
      <svg ref={svg} className="diagram" viewBox={`0 0 640 ${H}`} role="img" aria-label={`Rays through two lenses. Effective focal length ${mm(f)}, image ${mm(bfd)} after lens 2.`} onPointerMove={move} onPointerUp={() => { grab.current = null; }} onPointerCancel={() => { grab.current = null; }}>
        <path className="g" d={`M0 ${AX}H640`} />
        <path d={lens(X0, s.f1)} fill="var(--surface-2)" className="a" /><path d={lens(x2, s.f2)} fill="var(--surface-2)" className="a" />
        {[-60, -30, 30, 60].map((h) => {
          const t = traceParallel(h, s.f1, s.f2, s.d), k = t.y2, end = k + t.slope2 * ((640 - x2) / S);
          return <g key={h}><path className="r" style={{ strokeWidth: 1.7 }} d={`M0 ${AX - h}H${X0}L${x2} ${AX - k}L640 ${AX - end}`} />{bfd < 0 && xi > 0 && <path d={`M${x2} ${AX - k}L${xi} ${AX}`} stroke="var(--c4)" strokeDasharray="4 4" fill="none" />}</g>;
        })}
        {xi > 0 && xi < 640 && <g><path d={`M${xi} ${AX - 11}V${AX + 11}`} stroke="var(--c3)" strokeWidth="3" /><text x={xi} y={AX - 18} textAnchor="middle" style={{ fontSize: 14 }}>image</text></g>}
        <text x={X0} y={24} textAnchor="middle" style={{ fontSize: 14 }}>lens 1</text><text x={x2} y={24} textAnchor="middle" style={{ fontSize: 14 }}>lens 2</text>
        {handle('f1', X0 + s.f1 * S, AX + (Math.abs(s.f1 - s.d) < 14 ? 40 : 0), 'var(--c1)', 'F₁')}
        {handle('f2', x2 + s.f2 * S, AX + (Math.abs(s.f2) < 14 ? 40 : 0), 'var(--c2)', 'F₂')}
        {handle('d', x2, 226, 'var(--text)', '')}
      </svg>
      <div className="ctl">
        <Slider label="Lens 1 focal length f₁" unit="mm" value={s.f1} min={40} max={250} step={1} onChange={(f1) => set({ ...s, f1 })} />
        <Slider label="Lens 2 focal length f₂" unit="mm" value={s.f2} min={-150} max={150} step={1} onChange={(v) => set({ ...s, f2: Math.abs(v) < 25 ? (v < s.f2 ? -25 : 25) : v })} />
        <Slider label="Separation d" unit="mm" value={s.d} min={10} max={150} step={1} onChange={(d) => set({ ...s, d })} />
      </div>
      <Out items={[['Effective focal length f', mm(f)], ['Image after lens 2', mm(bfd)], ['Lens 1 to image', mm(bfd + s.d)]]} />
    </Frame>);
}
