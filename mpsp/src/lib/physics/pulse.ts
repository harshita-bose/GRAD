import { c } from './constants.ts';
export type Shape = 'gaussian' | 'rect';
/** Time-bandwidth product for intensity FWHMs. For the rectangle: sinc^2 = 1/2 at 0.4429. */
export const product: Record<Shape, number> = { gaussian: (2 * Math.LN2) / Math.PI, rect: 0.8859 };
/** Intensity FWHM of the spectrum in Hz for a pulse with intensity FWHM tau (s). */
export const bandwidth = (tau: number, s: Shape = 'gaussian') => product[s] / tau;
export const bandwidthNm = (dnu: number, lambda: number) => ((lambda * lambda) / c) * dnu * 1e9;
/** Pulse intensity at time t, peak 1. */
export const pulse = (t: number, tau: number, s: Shape) => (s === 'rect' ? +(Math.abs(t) <= tau / 2) : Math.exp((-4 * Math.LN2 * t * t) / (tau * tau)));
/** Spectral intensity at offset f from the centre, peak 1. */
export function spectrum(f: number, tau: number, s: Shape) {
  if (s === 'gaussian') return Math.exp(-4 * Math.LN2 * (f / bandwidth(tau)) ** 2);
  const x = Math.PI * f * tau;
  return Math.abs(x) < 1e-9 ? 1 : (Math.sin(x) / x) ** 2;
}
