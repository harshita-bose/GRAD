import { useMemo, useState } from 'react';
import { barrierWave, boxEnergy, boxState, transmission } from '../../lib/physics/quantum';
import { Frame, Out, Plot, Seg, Slider } from './ui';
const start = { E: 1, V: 2, a: 0.5, L: 1, n: 1 };
export default function Barrier() {
  const [mode, setMode] = useState<'barrier' | 'box'>('barrier'), [s, set] = useState(start);
  const w = useMemo(() => barrierWave(s.E, s.V, s.a), [s.E, s.V, s.a]);
  const T = transmission(s.E, s.V, s.a), E = boxEnergy(s.n, s.L);
  const pct = T >= 0.001 ? T.toFixed(4) : T.toExponential(2);
  return (
    <Frame title="Electron at a barrier or in a box" text={mode === 'barrier' ? 'The wave comes from the left. Inside the barrier it decays, and what is left at the far side gets through.' : 'The wave must fit between the walls, so only certain energies are allowed.'} reset={() => { set(start); setMode('barrier'); }}>
      <Seg label="Problem" value={mode} onChange={setMode} options={[['barrier', 'Barrier'], ['box', 'Box']]} />
      {mode === 'barrier' ? <>
        <Plot label="Wavefunction at the barrier" h={260} x={[-2, 2]} y={[-2.2, 4.4]} xt={[-2, -1, 0, 1, 2]} yt={[-2, 0, 2, 4]} xl="x (nm)" yl="ψ" area={{ x: [0, s.a], y: 4.1 }}
          curves={[{ f: (x) => w.at(x).re, c: 'var(--c1)', name: 'Re ψ' }, { f: (x) => w.at(x).p, c: 'var(--c2)', dash: true, name: '|ψ|²' }]} />
        <div className="ctl">
          <Slider label="Energy E" unit="eV" value={s.E} min={0.1} max={5} step={0.05} digits={2} onChange={(E) => set({ ...s, E })} />
          <Slider label="Barrier height V" unit="eV" value={s.V} min={0.5} max={5} step={0.05} digits={2} onChange={(V) => set({ ...s, V })} />
          <Slider label="Barrier width a" unit="nm" value={s.a} min={0.05} max={1.5} step={0.05} digits={2} onChange={(a) => set({ ...s, a })} />
        </div>
        <Out items={[['Transmission T', pct], ['Reflection R', (1 - T).toFixed(4)], ['Classical particle', s.E > s.V ? 'passes' : 'is reflected']]} />
      </> : <>
        <Plot label="State in the box" h={260} x={[0, 2]} y={[-3, 6]} xt={[0, 0.5, 1, 1.5, 2]} yt={[-2, 0, 2, 4]} xl="x (nm)" yl="ψ (nm^−½), |ψ|² (nm⁻¹)"
          curves={[{ pts: Array.from({ length: 301 }, (_, i) => [(s.L * i) / 300, boxState(s.n, s.L, (s.L * i) / 300)]), c: 'var(--c1)', name: 'ψ' }, { pts: Array.from({ length: 301 }, (_, i) => [(s.L * i) / 300, boxState(s.n, s.L, (s.L * i) / 300) ** 2]), c: 'var(--c2)', dash: true, name: '|ψ|²' }]} />
        <div className="ctl">
          <Slider label="Box width L" unit="nm" value={s.L} min={0.5} max={2} step={0.05} digits={2} onChange={(L) => set({ ...s, L })} />
          <Slider label="Level n" value={s.n} min={1} max={6} step={1} onChange={(n) => set({ ...s, n })} />
        </div>
        <Out items={[['Energy of this level', `${E.toFixed(3)} eV`], ['Ground energy E₁', `${boxEnergy(1, s.L).toFixed(3)} eV`], ['Zeros inside the box', String(s.n - 1)]]} />
      </>}
    </Frame>);
}
