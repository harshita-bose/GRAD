/** Driven damped oscillator. x = w/w0, q = w0/gamma. Amplitude relative to the static deflection F0/k. */
export const amplitude = (x: number, q: number) => 1 / Math.sqrt((1 - x * x) ** 2 + (x / q) ** 2);
/** Phase lag of the displacement behind the force, in degrees (0 to 180). */
export const phaseLag = (x: number, q: number) => (Math.atan2(x / q, 1 - x * x) * 180) / Math.PI;
/** Drive frequency with the largest amplitude, or 0 if there is no peak. */
export const peakFrequency = (q: number) => Math.sqrt(Math.max(0, 1 - 1 / (2 * q * q)));
