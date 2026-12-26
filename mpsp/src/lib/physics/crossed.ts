import { e, me, mp } from './constants.ts';
export const particles = {
  proton: { name: 'Proton', q: e, m: mp },
  electron: { name: 'Electron', q: -e, m: me },
  alpha: { name: 'Alpha particle', q: 2 * e, m: 4 * 1.661e-27 },
} as const;
export type ParticleId = keyof typeof particles;

/** Charge starting at rest in E = E y, B = B z. SI units. */
export function crossedFields(q: number, m: number, E: number, B: number) {
  const w = (q * B) / m; // signed
  const drift = E / B;
  return {
    drift,
    omega: Math.abs(w),
    period: (2 * Math.PI) / Math.abs(w),
    height: (2 * drift) / Math.abs(w),
    perCycle: (drift * 2 * Math.PI) / Math.abs(w),
    at: (t: number) => ({ x: drift * (t - Math.sin(w * t) / w), y: (drift / w) * (1 - Math.cos(w * t)) }),
  };
}
