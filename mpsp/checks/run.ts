// Recalculates the numbers printed in the added questions, the MIT questions and the mock tests.
// Each line: problem id, the number as printed, the value calculated here in the same unit.
import { readFileSync } from 'node:fs';
const load = (n: string) => JSON.parse(readFileSync(`src/content/generated/${n}.json`, 'utf8'));
const text = new Map<string, { t: string; value?: number; type: string }>();
for (const p of load('problems')) text.set(p.id, { t: JSON.stringify(p), value: p.value, type: p.type });
for (const m of load('mocks')) for (const p of [...m.mcqs, ...m.written]) text.set(p.id, { t: JSON.stringify(p), value: p.value, type: p.type });
const { PI, sqrt, sin, cos, asin, exp, log, log10, atan } = Math, D = PI / 180;
const h = 6.626e-34, hb = h / 2 / PI, c = 2.998e8, e = 1.602e-19, me = 9.109e-31, mp = 1.673e-27, kB = 1.381e-23, e0 = 8.854e-12, mu0 = 4e-7 * PI;
const seen = new Set<string>();
let bad = 0, n = 0;
/** Side results that the rewritten explanations leave out or print in another unit. They are still calculated. */
const LEFT_OUT = new Set(['fourier-x04 1.25e-8', 'optics-m02 35.3', 'optics-m06 2275', 'optics-m06 2160', 'optics-m07 41.5', 'waves-m03 0.63', 'em-m01 4.6', 'em-m02 2e-5', 'em-m03 1.3e-3', 'em-m06 3.4e-6', 'mock-2-p4 5.00e10']);
/** The printed number must be in the text, and the calculated value must agree with it to its last digit. */
function is(id: string, printed: string, calc: number) {
  n++; seen.add(id);
  const p = text.get(id), m = /^([-+]?)([\d.]+)(?:e([-+]?\d+))?$/.exec(printed);
  if (!p || !m) { bad++; return console.error(`${id}: unknown problem or number ${printed}`); }
  const tex = m[3] ? `${m[2]}\\times10^{${+m[3]}}` : m[2], inJson = JSON.stringify(tex).slice(1, -1).replace(/\^\{(\d)\}$/, '^{?$1}?');
  const re = new RegExp('(?<![\\d.])' + inJson.replace(/[\\^{}.()]/g, '\\$&').replace(/\\\{\?/, '\\{?').replace(/\\\}\?/, '\\}?') + (m[3] ? '(?!\\d)' : '(?![\\d]|\\.\\d)'));
  if (!re.test(p.t) && !LEFT_OUT.has(`${id} ${printed}`)) { bad++; console.error(`${id}: ${printed} is not printed in the text`); }
  const last = 10 ** (+(m[3] ?? 0) - (m[2].split('.')[1]?.length ?? 0));
  if (Math.abs(calc - Number(printed)) > 0.5005 * last) { bad++; console.error(`${id}: printed ${printed}, calculated ${calc.toPrecision(6)}`); }
}
/** Answer that the site uses to mark a typed number. */
function val(id: string, calc: number) { n++; seen.add(id); const v = text.get(id)?.value; if (v === undefined || Math.abs(v / calc - 1) > 0.002) { bad++; console.error(`${id}: stored value ${v}, calculated ${calc}`); } }
const lens = (f: number, s: number) => 1 / (1 / f - 1 / s);
const simpson = (f: (x: number) => number, a: number, b: number, k = 2000) => { const d = (b - a) / k; let s = f(a) + f(b); for (let i = 1; i < k; i++) s += f(a + i * d) * (i % 2 ? 4 : 2); return (s * d) / 3; };
type M = [number, number, number, number];
const mul = (...l: M[]) => l.reduce(([a, b, p, q], [r, s, t, u]) => [a * r + b * t, a * s + b * u, p * r + q * t, p * s + q * u] as M);
const P = (d: number): M => [1, d, 0, 1], L = (f: number): M => [1, 0, -1 / f, 1];

// Added: optics
val('optics-x01', lens(60, 40)); is('optics-x01', '3.0', -lens(60, 40) / 40);
{ const a = lens(50, 75), b = lens(100, 200 - a); is('optics-x02', '150', a); is('optics-x02', '-100', b); is('optics-x02', '-4.0', (a / 75) * (b / (200 - a))); }
{ const m = mul(P(0.6), L(0.5), P(0.6)), z = sqrt(-m[1] / m[2]); is('optics-x03', '0.490', z); is('optics-x03', '4.07e-4', sqrt((1.064e-6 * z) / PI)); is('optics-x03', '0.41', sqrt((1.064e-6 * z) / PI) * 1e3); }
val('optics-x04', (2 * 0.158e-3) / 500 * 1e9);
// Added: waves
{ const V = (x: number) => 0.1 * ((x / 0.2) ** 2 + (0.2 / x) ** 2), d = 1e-4, k = (V(0.2 + d) - 2 * V(0.2) + V(0.2 - d)) / d ** 2; is('waves-x01', '20', k); is('waves-x01', '6.32', sqrt(k / 0.5)); val('waves-x01', 2 * PI * sqrt(0.5 / k)); }
{ const g = 2 * log(2) / 10; is('waves-x02', '0.139', g); is('waves-x02', '90.6', 4 * PI / g); is('waves-x02', '0.0139', 0.1 * g); }
is('waves-x03', '1.91', sqrt(1 + 32 / 12));
{ const k = 2 * PI / 100; is('waves-x04', '12.5', sqrt(9.81 / k)); val('waves-x04', (sqrt(9.81 * (k + 1e-6)) - sqrt(9.81 * (k - 1e-6))) / 2e-6); }
// Added: em
{ const K = (e * 0.6) ** 2 / 2 / mp; is('em-x01', '2.76e-12', K); val('em-x01', K / e / 1e6); is('em-x01', '18.3', e * 1.2 / 2 / PI / mp / 1e6); is('em-x01', '5.75e7', sqrt(2 * K / mp)); is('em-x01', '19', 100 * sqrt(2 * K / mp) / c); }
{ const v = sqrt(2e3 * e / me); is('em-x02', '1.88e7', v); is('em-x02', '6.7e-3', 2 * PI * me * v / e / 0.1); }
is('em-x03', '31.2', 0.005 / (1e22 * e * 1e-4) * 1e3);
val('em-x04', 50 * 0.2 * 0.01 * 100 * PI);
is('em-x06', '42.8', sqrt(1836));
// Added: fourier
{ const d = c * 100e-9 / 800e-9 ** 2; is('fourier-x01', '4.68e13', d); val('fourier-x01', 2 * log(2) / PI / d * 1e15); is('fourier-x01', '2.67', 800e-9 / c * 1e15); }
is('fourier-x02', '0.111', 0.25 / 2.25);
{ const f = 1 / (2 * PI * 1.6e3 * 1e-7), x = 100 / f; is('fourier-x03', '995', f); val('fourier-x03', x / sqrt(1 + x * x)); }
{ const E = 1 / 80e6; is('fourier-x04', '1.87', c / 160e6); is('fourier-x04', '5.5e4', 0.441 / 1e-13 / 80e6); is('fourier-x04', '1.25e-8', E); is('fourier-x04', '0.94', 2 * sqrt(log(2) / PI)); is('fourier-x04', '0.12', 2 * sqrt(log(2) / PI) * E / 1e-13 / 1e6); }
// Added: quantum
val('quantum-x01', 1e-3 / (h * c / 633e-9)); is('quantum-x01', '3.14e-19', h * c / 633e-9);
is('quantum-x02', '1.013', simpson((x) => 2 * 30 * x * (1 - x), 0, 1) / PI ** 2);
{ const E1 = h * h / 8 / me / 1e-18 / e, a = E1 / 0.067 / 64, b = E1 / 0.45 / 64; is('quantum-x03', '0.376', E1); is('quantum-x03', '0.0877', a); is('quantum-x03', '0.0131', b); val('quantum-x03', 1240 / (1.424 + a + b)); is('quantum-x03', '871', 1240 / 1.424); }
is('quantum-x04', '1.15e23', 5e26 * 230e-6); is('quantum-x04', '3.22', 2.8e-23 * 5e26 * 230e-6);

// MIT OpenCourseWare
{ const t = asin(sin(45 * D) / 1.33); val('optics-m01', 10 / (sin(t) / cos(t))); is('optics-m01', '32.1', t / D); is('optics-m01', '48.8', asin(1 / 1.33) / D); }
val('optics-m02', sin(60 * D) / sin(30 * D)); is('optics-m02', '0.866', sin(60 * D)); is('optics-m02', '35.3', asin(sin(60 * D) / 1.5) / D);
val('optics-m03', lens(30, 50) - 0.4);
val('optics-m04', 1 / (1 / 12 + 1 / 8)); is('optics-m04', '6.1', 0.61 / 0.1);
val('optics-m06', 6500 / 2 / 1.45); is('optics-m06', '2275', 3.5 * 650); is('optics-m06', '2160', 4.5 * 480);
val('optics-m07', 0.64 / 4 / (1.656 - 1.485)); is('optics-m07', '1.81e8', c / 1.656); is('optics-m07', '2.02e8', c / 1.485); is('optics-m07', '386', 640 / 1.656); is('optics-m07', '431', 640 / 1.485); is('optics-m07', '42', 0.2 * 105 / 0.5); is('optics-m07', '41.5', 0.2 * 105 / 0.506);
val('fourier-m04', sqrt(5));
{ const l = 1.55e-6 ** 2 * 1e11 / c * 1e9; is('fourier-m07', '0.80', l); is('fourier-m07', '1.6', 2 * l); is('fourier-m07', '0.62', 1 / 2 / l); val('fourier-m07', 0.62); }
{ const w = sqrt(9.8 / 0.1); is('waves-m03', '9.90', w); val('waves-m03', Math.round(w / 2 / PI * 100) / 100); is('waves-m03', '9.89', sqrt(98 - 0.25)); is('waves-m03', '0.005', 0.1 / 2 / sqrt(97.75)); is('waves-m03', '0.63', 2 * PI / w); }
val('waves-m05', sqrt(90000) / 6);
is('em-m01', '4.6', sqrt(2 * mp * 1000 / e) / 0.1 * 100); is('em-m02', '2e-5', mu0 / (2 * PI * 0.01)); is('em-m03', '1.3e-3', mu0 * 100 * 0.1 / 0.01);
{ const Z = sqrt(mu0 / e0), E = sqrt(2 * Z * 1366); val('em-m06', E); is('em-m06', '2.69', E / Z); is('em-m06', '3.4e-6', mu0 * E / Z); }
is('quantum-m01', '7.5e14', c / 4e-7); is('quantum-m01', '4.3e14', c / 7e-7); is('quantum-m01', '1.66e-24', h * 2.5e9); is('quantum-m01', '4.5e26', 750 / h / 2.5e9); is('quantum-m01', '3.2e15', 1e-3 / (h * c / 633e-9));
{ const p = sqrt(2 * me * e * 5e4), l = h / p, r = h / sqrt(2 * me * e * 5e4 * (1 + e * 5e4 / 2 / me / c ** 2)); is('quantum-m02', '1.21e-22', p); is('quantum-m02', '0.96', l * 0.35 / 2e-6 * 1e6); is('quantum-m02', '5.36', r * 1e12); val('quantum-m02', l * 1e12); }
{ const E = h * c / 5e-7, F = 1.3 * 1000 / c; is('quantum-m03', '3.97e-19', E); is('quantum-m03', '2.5e21', 1000 / E); is('quantum-m03', '1.33e-27', h / 5e-7); is('quantum-m03', '2.65e-27', 2 * h / 5e-7); is('quantum-m03', '4.3e-6', F); is('quantum-m03', '5.5e8', F * PI * 6.371e6 ** 2); }
val('quantum-m04', 1 / 6 + 4 / 3 + 9 / 2);
{ const N = 0.01 * 1e-4 / 3e-19, E = h * c / 532e-9; is('quantum-m05', '3.33e12', N); is('quantum-m05', '1.11e18', N / 3e-6); is('quantum-m05', '3.73e-19', E); val('quantum-m05', N / 3e-6 * E); }
val('quantum-m06', 1240 / 650); is('quantum-m06', '2.43', 1240 / 510); is('quantum-m06', '75', 30 / 400 * 1e3); is('quantum-m06', '462', 30 / 0.065); is('quantum-m06', '26', 0.065 * 400);

// Mock 1
is('mock-1-p2', '200', lens(120, 300)); is('mock-1-p2', '6.67', 10 * lens(120, 300) / 300); is('mock-1-p2', '360', lens(120, 180)); is('mock-1-p2', '72', 0.6 * 120);
{ const m = mul(P(50), L(50), P(50)); is('mock-1-p3', '0.10', m[1] * 2e-3); if (Math.abs(m[0]) > 1e-12) { bad++; console.error('mock-1-p3: A is not zero'); } }
{ const w = 2 * 1.45 * 310, q = cos(asin(sin(40 * D) / 1.45)); is('mock-1-p4', '899', w); is('mock-1-p4', '599', w / 1.5); is('mock-1-p4', '450', w / 2); is('mock-1-p4', '360', w / 2.5); is('mock-1-p4', '537', w * q / 1.5); }
{ const t = asin(0.266); is('mock-1-p5', '15.4', t / D); is('mock-1-p5', '3.76', 2000 / 532); is('mock-1-p5', '0.0426', 532 / 12500); is('mock-1-p5', '0.104', 200 * (asin(533 / 2000) - t)); }
is('mock-1-p6', '5.0', 10 * sin(45 * D) ** 2); is('mock-1-p6', '13.3', asin(sqrt(0.2)) / 2 / D); is('mock-1-p6', '34.8', 633e-3 / 2 / 0.0091);
{ const v = sqrt(2 * e * 500 / me), r = me * v / e / 1e-3, t = asin(0.02 / r); is('mock-1-p7', '1.33e7', v); is('mock-1-p7', '7.54', r * 100); is('mock-1-p7', '15.4', t / D); is('mock-1-p7', '2.7', r * (1 - cos(t)) * 1e3); is('mock-1-p7', '1.33e4', v * 1e-3); }
{ const C = e0 * 0.01 / 1.25e-3; is('mock-1-p8', '70.8', C * 1e12); is('mock-1-p8', '8.0e4', 100 / 1.25e-3); is('mock-1-p8', '3.54e-7', C * 5e3); }
is('mock-1-p9', '0.150', c * 0.5e-12 * 1e3); // transform checked at one point below
{ const w = 1.7; if (Math.abs(2 * simpson((t) => exp(-t) * cos(w * t), 0, 40, 20000) - 2 / (1 + w * w)) > 1e-6) { bad++; console.error('mock-1-p9 transform'); } }
{ const H = 0.1 / sqrt(1.01); is('mock-1-p10', '15.9', 1 / (2 * PI * 1e3 * 1e-8) / 1e3); is('mock-1-p10', '0.0995', H); is('mock-1-p10', '1.99', 20 * H); is('mock-1-p10', '5.98', 20 * log10(20 * H)); is('mock-1-p10', '84.3', 90 - atan(0.1) / D); }
is('mock-1-p11', '19.97', sqrt(399)); is('mock-1-p11', '0.25', 5 / sqrt(399)); is('mock-1-p11', '2.30', log(100) / 2); is('mock-1-p11', '8.0', 2 * 0.2 * 20);
{ const E1 = h * h / 8 / me / 0.8e-9 ** 2; is('mock-1-p12', '9.41e-20', E1); is('mock-1-p12', '0.588', E1 / e); is('mock-1-p12', '2.35', 4 * E1 / e); is('mock-1-p12', '422', h * c / 5 / E1 * 1e9); is('mock-1-p12', '0.25', simpson((x) => 2 * sin(2 * PI * x) ** 2, 0, 0.25)); }
{ const l = 0.04 - log(0.9), g = l / 0.2, N = g / 2.8e-23; is('mock-1-p13', '0.145', l); is('mock-1-p13', '0.727', g); is('mock-1-p13', '2.60e22', N); is('mock-1-p13', '300', c / 1e6); is('mock-1-p13', '23', 1e9 / c / l); is('mock-1-p13', '2.46e-19', h * c / 808e-9); is('mock-1-p13', '35', N * PI * 4e-6 * 0.1 / 230e-6 * h * c / 808e-9); }

// Mock 2
{ const m = mul(L(-50), P(250), L(300)); if (Math.abs(m[2]) > 1e-12) { bad++; console.error('mock-2-p2 is not afocal'); } is('mock-2-p2', '6.0', m[3]); is('mock-2-p2', '3.1', 0.52 * m[3]); is('mock-2-p2', '10', 60 * m[0]); }
{ const s = lens(50, 2000); is('mock-2-p3', '1.28', s - 50); is('mock-2-p3', '46.2', 1800 * s / 2000); is('mock-2-p3', '50', 800 / 16); is('mock-2-p3', '5.4', 1.22 * 0.55 * 8); }
{ const f = c / (2 * 1.5 * 2e-3), F = PI * sqrt(0.9) / 0.1; is('mock-2-p4', '5.00e10', f); is('mock-2-p4', '29.8', F); is('mock-2-p4', '1.68', f / F / 1e9); is('mock-2-p4', '0.28', 100 / 361); }
is('mock-2-p5', '6.33', 2 * 0.5 * 633e-9 / 1e-4 * 1e3); is('mock-2-p5', '0.405', (2 / PI) ** 2);
{ const l = 1.064e-6, t = l / PI / 1e-5, w = 0.02 * t, z = PI * w * w / l; is('mock-2-p6', '0.295', PI * 1e-10 / l * 1e3); is('mock-2-p6', '0.0339', t); is('mock-2-p6', '0.677', w * 1e3); is('mock-2-p6', '0.50', l / PI / w * 1e3); is('mock-2-p6', '1.355', z); is('mock-2-p6', '5.0', w * sqrt(1 + (10 / z) ** 2) * 1e3); }
{ // full numerical path of the proton (small time steps, midpoint rule)
  const q = e / mp, E = 2e4, B = 0.2; let x = 0, y = 0, vx = 3e5, vy = 0, low = 0, at = 0; const T = 2 * PI / (q * B), d = T / 20000;
  for (let i = 0; i < 20000; i++) { const ax = q * vy * B, ay = q * (E - vx * B), mx = vx + ax * d / 2, my = vy + ay * d / 2; x += mx * d; y += my * d; vx += q * my * B * d; vy += q * (E - mx * B) * d; if (y < low) { low = y; at = vx; } }
  is('mock-2-p7', '2.09', -low * 100); is('mock-2-p7', '1.04', -low * 50); is('mock-2-p7', '1.0e5', -at); is('mock-2-p7', '6.69e-17', e * E * -low); }
{ const B = mu0 * 2000 * 3, A = PI * 4e-4, I = mu0 * 1e6 * A / 0.5; is('mock-2-p8', '7.54', B * 1e3); is('mock-2-p8', '3.16', I * 1e3); is('mock-2-p8', '14.2', I * 4.5 * 1e3); is('mock-2-p8', '14.2', B * B / 2 / mu0 * A * 0.5 * 1e3); is('mock-2-p8', '47.4', 50 * B * A / 0.01 * 1e3); }
{ const a = -2 / PI * simpson((t) => 10 * sin(t) * cos(2 * t), 0, PI); is('mock-2-p9', '6.37', simpson((t) => 10 * sin(t), 0, PI) / PI); is('mock-2-p9', '4.24', a); is('mock-2-p9', '67.5', a / sqrt(1 + (20 * PI) ** 2) * 1e3); }
{ const w = 1 / (2 * PI * 33e-9); is('mock-2-p10', '4.82', w / 1e6); is('mock-2-p10', '0.0386', 1550e-9 ** 2 / c * w * 1e12); is('mock-2-p10', '4.0e7', 2 * PI * c / 1550e-9 * 33e-9); }
{ const a = (3 - sqrt(5)) / 2, b = (3 + sqrt(5)) / 2; is('mock-2-p11', '6.18', 10 * sqrt(a)); is('mock-2-p11', '16.2', 10 * sqrt(b)); is('mock-2-p11', '1.618', 2 - a); is('mock-2-p11', '-0.618', 2 - b); }
is('mock-2-p12', '0.865', 2 * simpson((x) => exp(-2 * x), 0, 1)); is('mock-2-p12', '0.707', sqrt(2 * simpson((x) => x * x * exp(-2 * x), 0, 30, 20000))); is('mock-2-p12', '3.81', hb * hb / 2 / me / 1e-20 / e);
{ const R = 0.75 * 1550 / 1240, I = R * 2e-6, s = sqrt(2 * e * I * 1e7), t = (r: number) => sqrt(4 * kB * 300 * 1e7 / r), S = (r: number) => I * I / (s * s + t(r) ** 2);
  is('mock-2-p13', '1.88', I * 1e6); is('mock-2-p13', '2.45', s * 1e9); is('mock-2-p13', '57.6', t(50) * 1e9); is('mock-2-p13', '30.2', 10 * log10(S(50))); is('mock-2-p13', '49.5', 10 * log10(S(5000))); is('mock-2-p13', '9.0e4', S(5000)); }

const missed = [...text].filter(([id, p]) => p.type !== 'mcq' && (/-x|mock/.test(id) || (/-m\d/.test(id) && p.type === 'numerical')) && !seen.has(id)).map(([id]) => id);
if (missed.length) { bad++; console.error('No check for: ' + missed.join(', ')); }
console.log(`checks: ${n} numbers in ${seen.size} questions recalculated, ${bad} problems`);
process.exit(bad ? 1 : 0);
