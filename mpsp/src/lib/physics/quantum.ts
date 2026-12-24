import { e, h, hbar, me } from './constants.ts';
/** Energy of level n in a box of width L (nm), in eV. */
export const boxEnergy = (n: number, L: number) => (n * n * h * h) / (8 * me * (L * 1e-9) ** 2) / e;
export const boxState = (n: number, L: number, x: number) => (x < 0 || x > L ? 0 : Math.sqrt(2 / L) * Math.sin((n * Math.PI * x) / L));

const k = (E: number) => (Math.sqrt(2 * me * Math.abs(E) * e) / hbar) * 1e-9; // 1/nm

/** Transmission of a rectangular barrier: E and V in eV, width a in nm. */
export function transmission(E: number, V: number, a: number) {
  if (V === 0) return 1;
  if (Math.abs(E - V) < 1e-6) return 1 / (1 + (k(E) * a) ** 2 / 4);
  const q = k(V - E) * a;
  const s = E < V ? Math.sinh(q) : Math.sin(q);
  return 1 / (1 + (V * V * s * s) / (4 * E * Math.abs(V - E)));
}

/** Scattering state for a wave coming from the left with amplitude 1. Barrier from 0 to a (nm). Returns Re and |psi|^2. */
export function barrierWave(E: number, V: number, a: number) {
  if (Math.abs(E - V) < 1e-6) E += 1e-4;
  const k1 = k(E), q = k(V - E), under = E < V;
  // Outgoing wave exp(ik1(x-a)) at the far side, then step back through the barrier.
  const C = (d: number) => (under ? Math.cosh(q * d) : Math.cos(q * d));
  const S = (d: number) => (under ? Math.sinh(q * d) : Math.sin(q * d));
  const sg = under ? 1 : -1;
  // psi(x) = C(d) - i k1/q S(d) with d = a - x; psi'(x) = i k1 C(d) - sg q S(d)
  const inside = (x: number) => ({ re: C(a - x), im: (-k1 / q) * S(a - x) });
  const p0 = inside(0), s0 = { re: -sg * q * S(a), im: k1 * C(a) };
  // Incident amplitude A = (psi + psi'/(i k1)) / 2, reflected B = (psi - psi'/(i k1)) / 2
  const A = { re: (p0.re + s0.im / k1) / 2, im: (p0.im - s0.re / k1) / 2 };
  const B = { re: (p0.re - s0.im / k1) / 2, im: (p0.im + s0.re / k1) / 2 };
  const n = A.re ** 2 + A.im ** 2;
  const div = (z: { re: number; im: number }) => ({ re: (z.re * A.re + z.im * A.im) / n, im: (z.im * A.re - z.re * A.im) / n });
  return {
    T: 1 / n,
    at(x: number) {
      let z;
      if (x > a) z = { re: Math.cos(k1 * (x - a)), im: Math.sin(k1 * (x - a)) };
      else if (x >= 0) z = inside(x);
      else {
        const cs = Math.cos(k1 * x), sn = Math.sin(k1 * x);
        z = { re: A.re * cs - A.im * sn + B.re * cs + B.im * sn, im: A.re * sn + A.im * cs + B.im * cs - B.re * sn };
      }
      const w = div(z);
      return { re: w.re, p: w.re ** 2 + w.im ** 2 };
    },
  };
}
