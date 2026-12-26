import { useState } from 'react';
import { bandwidth, bandwidthNm, product, pulse, spectrum, type Shape } from '../../lib/physics/pulse';
import { Frame, Out, Plot, Seg, Slider } from './ui';
export default function Pulse() {
  const [tau, setTau] = useState(100), [shape, setShape] = useState<Shape>('gaussian');
  const dnu = bandwidth(tau * 1e-15, shape) / 1e12;
  return (
    <Frame title="Pulse and spectrum" text="Both curves show intensity. The axes stay fixed, so you can see one get wide while the other gets narrow." reset={() => { setTau(100); setShape('gaussian'); }}>
      <Seg label="Pulse shape" value={shape} onChange={setShape} options={[['gaussian', 'Gaussian'], ['rect', 'Rectangular']]} />
      <div className="grid gap-3 md:grid-cols-2">
        <Plot w={330} h={220} label="Pulse in time" x={[-300, 300]} y={[0, 1.1]} xt={[-300, -150, 0, 150, 300]} yt={[0, 0.5, 1]} xl="time (fs)" yl="intensity" curves={[{ f: (t) => pulse(t, tau, shape), c: 'var(--c1)', n: 1200 }]} />
        <Plot w={330} h={220} label="Spectrum of the pulse" x={[-20, 20]} y={[0, 1.1]} xt={[-20, -10, 0, 10, 20]} yt={[0, 0.5, 1]} xl="frequency − centre (THz)" yl="spectral intensity" curves={[{ f: (f) => spectrum(f * 1e12, tau * 1e-15, shape), c: 'var(--c2)', n: 800 }]} />
      </div>
      <div className="ctl"><Slider label="Pulse width (intensity FWHM)" unit="fs" value={tau} min={25} max={400} step={5} onChange={setTau} /></div>
      <Out items={[['Bandwidth (FWHM)', `${dnu.toFixed(2)} THz`], ['At 800 nm', `${bandwidthNm(dnu * 1e12, 800e-9).toFixed(1)} nm`], ['Width × bandwidth', product[shape].toFixed(3)]]} />
    </Frame>);
}
