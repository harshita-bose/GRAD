import { expect, test } from 'vitest';
import { twoLens, traceParallel } from '../src/lib/physics/lenses';
import { amplitude, peakFrequency, phaseLag } from '../src/lib/physics/oscillator';
import { crossedFields, particles } from '../src/lib/physics/crossed';
import { bandwidth, bandwidthNm, spectrum, product } from '../src/lib/physics/pulse';
import { barrierWave, boxEnergy, transmission } from '../src/lib/physics/quantum';

test('demo 1: telephoto lens', () => {
  const r = twoLens(100, -50, 70);
  expect(r.f).toBeCloseTo(250, 6);
  expect(r.bfd).toBeCloseTo(75, 6);
  const t = traceParallel(10, 100, -50, 70);
  expect(-t.y2 / t.slope2).toBeCloseTo(75, 6); // the drawn ray meets the axis at the image
  expect(twoLens(20, 100, 120).f).toBe(Infinity);
});
test('demo 2: amplitude at resonance is Q times the static value', () => {
  expect(amplitude(1, 10)).toBeCloseTo(10, 10);
  expect(phaseLag(1, 10)).toBeCloseTo(90, 10);
  expect(20 * peakFrequency(10)).toBeCloseTo(19.95, 2);
});
test('demo 3: proton in crossed fields', () => {
  const { q, m } = particles.proton, r = crossedFields(q, m, 1e4, 0.1);
  expect(r.drift).toBeCloseTo(1e5, 3);
  expect((r.height * 100).toFixed(2)).toBe('2.09');
  expect((r.perCycle * 100).toFixed(2)).toBe('6.56');
  expect(r.at(r.period / 2).y).toBeCloseTo(r.height, 10);
  const el = crossedFields(particles.electron.q, particles.electron.m, 1e4, 0.1);
  expect(el.at(el.period).x).toBeGreaterThan(0); // same drift direction
  expect(el.at(el.period / 2).y).toBeLessThan(0);
});
test('demo 4: 100 fs Gaussian pulse', () => {
  expect((bandwidth(100e-15) / 1e12).toFixed(2)).toBe('4.41');
  expect(bandwidthNm(bandwidth(100e-15), 800e-9).toFixed(1)).toBe('9.4');
  expect(spectrum(bandwidth(1, 'rect') / 2, 1, 'rect')).toBeCloseTo(0.5, 3);
  expect(product.gaussian).toBeCloseTo(0.441, 3);
});
test('demo 5: tunnelling through 0.50 nm', () => {
  expect(transmission(1, 2, 0.5).toFixed(4)).toBe('0.0236');
  for (const [E, V, a] of [[1, 2, 0.5], [3, 2, 0.7], [0.4, 5, 0.2]]) {
    const w = barrierWave(E, V, a);
    expect(w.T).toBeCloseTo(transmission(E, V, a), 10); // wave matching agrees with the formula
    expect(w.at(a + 0.3).p).toBeCloseTo(w.T, 10);
    expect(w.at(-1e-9).re).toBeCloseTo(w.at(1e-9).re, 6);
  }
  expect(transmission(2, 2, 0.5)).toBeCloseTo(transmission(2.0001, 2, 0.5), 4);
  expect(boxEnergy(1, 1).toFixed(3)).toBe('0.376');
});
