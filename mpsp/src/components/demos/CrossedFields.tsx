import { useEffect, useState } from 'react';
import { crossedFields, particles, type ParticleId } from '../../lib/physics/crossed';
import { Frame, Out, Seg, Slider } from './ui';
const start = { p: 'proton' as ParticleId, E: 10, B: 0.1 };
const len = (m: number) => (Math.abs(m) >= 0.01 ? `${(m * 100).toFixed(2)} cm` : Math.abs(m) >= 1e-3 ? `${(m * 1e3).toFixed(2)} mm` : `${(m * 1e6).toFixed(1)} µm`);
export default function CrossedFields() {
  const [s, set] = useState(start);
  const [n, setN] = useState(3); // time in cycles, 0..3
  const [run, setRun] = useState(false);
  const { q, m, name } = particles[s.p], r = crossedFields(q, m, s.E * 1e3, s.B);
  useEffect(() => {
    if (!run) return;
    let id = 0, last = performance.now();
    const f = (t: number) => { const dt = (t - last) / 1000; last = t; setN((v) => { const w = v + dt * 0.5; if (w >= 3) { setRun(false); return 3; } return w; }); id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
  }, [run]);
  const play = () => { if (!run && n >= 3) setN(0); setRun(!run); };
  const up = q > 0, S = 540 / (3 * r.perCycle), base = up ? 215 : 45;
  const pt = (t: number) => { const p = r.at(t * r.period); return [60 + p.x * S, base - p.y * S]; };
  const path = (to: number, k = Math.max(2, Math.ceil(to * 80))) => 'M' + Array.from({ length: k + 1 }, (_, i) => pt((to * i) / k).map((v) => v.toFixed(1)).join(' ')).join('L');
  const [x, y] = pt(n);
  return (
    <Frame title="Charge in crossed E and B fields" text="The charge starts at rest. E points up, B points out of the page. The picture always shows three cycles; the scale bar gives the size." reset={() => { set(start); setN(3); setRun(false); }}>
      <Seg label="Particle" value={s.p} onChange={(p) => set({ ...s, p })} options={[['proton', 'Proton'], ['electron', 'Electron'], ['alpha', 'Alpha particle']]} />
      <svg className="diagram" viewBox="0 0 640 262" role="img" aria-label={`${name} path: a cycloid drifting to the right, height ${len(r.height)}`}>
        <path className="g" d={`M30 ${base}H625`} strokeDasharray="5 5" /><path className="g" d={path(3)} style={{ opacity: 0.7 }} />
        <path className="a" d={path(Math.max(n, 0.001))} />
        <circle cx={x} cy={y} r="9" fill="var(--c2)" stroke="var(--bg)" strokeWidth="2" />
        <path className="r" d="M28 100V62m-6 9l6 -10l6 10" /><text x="38" y="76" className="it">E</text><circle className="r" cx="28" cy="130" r="8" /><circle cx="28" cy="130" r="2.5" fill="var(--c2)" /><text x="42" y="136" className="it">B</text>
        <path className="l" d="M60 246v-6v3h180v-3v6" /><text x="250" y="250" style={{ fontSize: 14 }}>{len(r.perCycle)} per cycle</text>
      </svg>
      <div className="flex flex-wrap items-end gap-4"><button type="button" className="btn primary" onClick={play}>{run ? 'Pause' : 'Play'}</button><div className="ctl grow"><Slider label="Time in cycles" value={n} min={0} max={3} step={0.01} digits={2} onChange={(v) => { setRun(false); setN(v); }} /></div></div>
      <div className="ctl mt-2">
        <Slider label="Electric field E" unit="kV/m" value={s.E} min={1} max={50} step={1} onChange={(E) => set({ ...s, E })} />
        <Slider label="Magnetic field B" unit="T" value={s.B} min={0.02} max={0.5} step={0.01} digits={2} onChange={(B) => set({ ...s, B })} />
      </div>
      <Out items={[['Drift speed E/B', `${(r.drift / 1e5).toFixed(2)} × 10⁵ m/s`], ['Maximum height', len(r.height)], ['One cycle takes', r.period < 1e-9 ? `${(r.period * 1e12).toFixed(0)} ps` : r.period < 1e-6 ? `${(r.period * 1e9).toFixed(1)} ns` : `${(r.period * 1e6).toFixed(2)} µs`]]} />
      {r.drift > 3e7 && <p className="mt-3">This drift is above a tenth of the speed of light, so these simple formulas start to fail.</p>}
    </Frame>);
}
