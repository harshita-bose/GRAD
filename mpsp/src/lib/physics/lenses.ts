/** Two thin lenses a distance d apart, object at infinity. Lengths in mm. */
export interface TwoLens { f: number; bfd: number }
export function twoLens(f1: number, f2: number, d: number): TwoLens {
  const power = 1 / f1 + 1 / f2 - d / (f1 * f2);
  // Afocal: parallel light leaves parallel.
  if (Math.abs(power) < 1e-9) return { f: Infinity, bfd: Infinity };
  return { f: 1 / power, bfd: (1 - d / f1) / power };
}
/** Height of a ray that enters parallel to the axis at height y, just at lens 2, and its slope after lens 2. */
export function traceParallel(y: number, f1: number, f2: number, d: number) {
  const slope1 = -y / f1;
  const y2 = y + slope1 * d;
  return { slope1, y2, slope2: slope1 - y2 / f2 };
}
