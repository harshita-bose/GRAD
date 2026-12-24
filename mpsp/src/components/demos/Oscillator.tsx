import { useState } from 'react';
import { amplitude, peakFrequency, phaseLag } from '../../lib/physics/oscillator';
import { Frame, Out, Plot, Slider } from './ui';
const start = { damp: 0.1, x: 1 };
export default function Oscillator() {
  const [s, set] = useState(start);
  const q = 1 / s.damp, a = amplitude(s.x, q), top = Math.max(2, Math.ceil((amplitude(peakFrequency(q), q) * 1.1) / 2) * 2);
  return (
    <Frame title="Driven damped oscillator" text="The dot shows the drive frequency you choose. Less damping gives a taller, narrower peak and a faster change of phase." reset={() => set(start)}>
      <div className="grid gap-3 md:grid-cols-2">
        <Plot w={330} h={220} label="Amplitude against drive frequency" x={[0, 2]} y={[0, top]} xt={[0, 0.5, 1, 1.5, 2]} yt={[0, top / 2, top]} xl="ω / ω₀" yl="amplitude / (F₀/k)" curves={[{ f: (v) => amplitude(v, q), c: 'var(--c1)', n: 800 }]} marks={[{ x: s.x, y: a, c: 'var(--c2)' }]} />
        <Plot w={330} h={220} label="Phase lag against drive frequency" x={[0, 2]} y={[0, 180]} xt={[0, 0.5, 1, 1.5, 2]} yt={[0, 90, 180]} xl="ω / ω₀" yl="lag behind the force (°)" curves={[{ f: (v) => phaseLag(v, q), c: 'var(--c1)', n: 800 }]} marks={[{ x: s.x, y: phaseLag(s.x, q), c: 'var(--c2)' }]} />
      </div>
      <div className="ctl">
        <Slider label="Damping γ/ω₀" value={s.damp} min={0.05} max={2} step={0.01} digits={2} onChange={(damp) => set({ ...s, damp })} />
        <Slider label="Drive frequency ω/ω₀" value={s.x} min={0} max={2} step={0.01} digits={2} onChange={(x) => set({ ...s, x })} />
      </div>
      <Out items={[['Quality factor Q', q.toFixed(1)], ['Amplitude / static', a.toFixed(2)], ['Phase lag', `${phaseLag(s.x, q).toFixed(0)}°`]]} />
    </Frame>);
}
