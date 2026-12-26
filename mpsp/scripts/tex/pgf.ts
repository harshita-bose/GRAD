// Turns a pgfplots `axis` into plain chart data. Curves are computed from the formula in the source.
import { readArg, readEnv, readOpt, splitTop, TexError } from './scan.ts';

const D = Math.PI / 180;
const FN: Record<string, (x: number) => number> = {
  exp: Math.exp, sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log10: Math.log10,
  sin: (x) => Math.sin(x * D), cos: (x) => Math.cos(x * D), tan: (x) => Math.tan(x * D),
  asin: (x) => Math.asin(x) / D, acos: (x) => Math.acos(x) / D, atan: (x) => Math.atan(x) / D, deg: (x) => x / D,
};
type Fn = (x: number) => number;

/** Recursive-descent parser for the pgf maths used in the notes. Trig takes degrees, as in pgf. */
export function compile(src: string): Fn {
  const t = src.replace(/\\t\b/g, 'x').match(/[0-9]*\.?[0-9]+|[a-z][a-z0-9]*|[-+*/^()?:<>]/gi) ?? [];
  let p = 0;
  const eat = (c: string) => { if (t[p++] !== c) throw new TexError(`pgf: expected ${c} in ${src}`); };
  const tern = (): Fn => {
    const c = cmp();
    if (t[p] !== '?') return c;
    p++; const a = tern(); eat(':'); const b = tern();
    return (x) => (c(x) ? a(x) : b(x));
  };
  const cmp = (): Fn => {
    const a = add();
    if (t[p] === '<') { p++; const b = add(); return (x) => +(a(x) < b(x)); }
    if (t[p] === '>') { p++; const b = add(); return (x) => +(a(x) > b(x)); }
    return a;
  };
  const add = (): Fn => {
    let a = mul();
    while (t[p] === '+' || t[p] === '-') { const o = t[p++], l = a, r = mul(); a = o === '+' ? (x) => l(x) + r(x) : (x) => l(x) - r(x); }
    return a;
  };
  const mul = (): Fn => {
    let a = neg();
    while (t[p] === '*' || t[p] === '/') { const o = t[p++], l = a, r = neg(); a = o === '*' ? (x) => l(x) * r(x) : (x) => l(x) / r(x); }
    return a;
  };
  const neg = (): Fn => { if (t[p] === '-') { p++; const a = neg(); return (x) => -a(x); } return pow(); };
  const pow = (): Fn => {
    const a = atom();
    if (t[p] === '^') { p++; const b = neg(); return (x) => a(x) ** b(x); }
    return a;
  };
  const atom = (): Fn => {
    const k = t[p++];
    if (k === '(') { const a = tern(); eat(')'); return a; }
    if (k === 'x') return (x) => x;
    if (k === 'pi') return () => Math.PI;
    if (FN[k]) { eat('('); const a = tern(); eat(')'); return (x) => FN[k](a(x)); }
    if (/^[0-9.]/.test(k ?? '')) { const v = Number(k); return () => v; }
    throw new TexError(`pgf: unknown token "${k}" in ${src}`);
  };
  const f = tern();
  if (p !== t.length) throw new TexError(`pgf: could not read all of ${src}`);
  return f;
}

export interface Series { name: string | null; color: 'ink' | 'acc' | 'grn' | 'gray'; dashed: boolean; d: string; dots: [number, number][] }
export interface ChartData { x: string; y: string; xmin: number; xmax: number; ymin: number; ymax: number; log: boolean; xticks: [number, string][]; yticks: [number, string][]; series: Series[]; notes: { x: number; y: number; text: string }[] }

const opts = (s: string) => {
  const out: Record<string, string> = {};
  const { head, parts } = splitTop(s, /^,/);
  for (const p of [head, ...parts.map((q) => q.body)]) {
    const k = p.indexOf('=');
    if (k < 0) out[p.trim()] = 'true';
    else out[p.slice(0, k).trim()] = p.slice(k + 1).trim().replace(/^\{([\s\S]*)\}$/, '$1');
  }
  return out;
};

const nice = (min: number, max: number, n: number) => {
  const raw = (max - min) / n, m = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * m).find((k) => k >= raw * 0.999)!;
  const out: number[] = [];
  for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-6; v += step) out.push(+v.toPrecision(10));
  return out;
};
const minus = (v: number | string) => String(v).replace('-', '\u2212');

/** Drop points that lie on a straight line between their neighbours (tolerance in 0-1000 units). */
function thin(p: [number, number][], eps = 0.35): [number, number][] {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let worst = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L;
    if (d > worst) { worst = d; at = i; }
  }
  if (worst <= eps) return [a, b];
  return [...thin(p.slice(0, at + 1), eps).slice(0, -1), ...thin(p.slice(at), eps)];
}

export function parseAxis(tikz: string): ChartData {
  const m = /\\begin\{(axis|semilogxaxis)\}/.exec(tikz)!;
  let [o, i] = readOpt(tikz, m.index + m[0].length);
  const [body] = readEnv(tikz, i, m[1]);
  const op = opts(o ?? '');
  const log = m[1] === 'semilogxaxis';
  const [xmin, xmax, ymin, ymax] = ['xmin', 'xmax', 'ymin', 'ymax'].map((k) => {
    if (op[k] === undefined) throw new TexError(`Chart has no ${k}`);
    return Number(op[k]);
  });
  const X = (v: number) => (log ? Math.log10(v / xmin) / Math.log10(xmax / xmin) : (v - xmin) / (xmax - xmin)) * 1000;
  const Y = (v: number) => (1 - (v - ymin) / (ymax - ymin)) * 1000;
  const series: Series[] = [];
  const notes: ChartData['notes'] = [];
  let legend: string[] = [];
  for (const { match, body: rest } of splitTop(body, /^\\(addplot|legend|node)/).parts) {
    let a: string | null, k: number;
    [a, k] = readOpt(rest, 0);
    if (match[1] === 'legend') {
      const inner = readArg(rest, 0)[0];
      const { head, parts } = splitTop(inner, /^,/);
      legend = [head, ...parts.map((p) => p.body)];
      continue;
    }
    if (match[1] === 'node') {
      const q = /at\(axis cs:([-\d.]+),([-\d.]+)\)/.exec(rest)!;
      notes.push({ x: X(+q[1]) / 10, y: Y(+q[2]) / 10, text: readArg(rest, q.index + q[0].length)[0].replace('\\small ', '') });
      continue;
    }
    const so = opts(a ?? '');
    const color = (['ink', 'acc', 'grn', 'gray'] as const).find((c) => c in so) ?? 'ink';
    let pts: [number, number][] = [];
    const c = /^\s*coordinates\{([^}]*)\}/.exec(rest.slice(k));
    if (c) pts = [...c[1].matchAll(/\(([-\d.]+),([-\d.]+)\)/g)].map((q) => [+q[1], +q[2]]);
    else {
      const [lo, hi] = so.domain.split(':').map(Number);
      const n = Math.max(600, Number(so.samples ?? 25));
      const at = (j: number) => (log ? lo * (hi / lo) ** (j / n) : lo + ((hi - lo) * j) / n);
      if (rest[k] === '(') {
        const [fx, e] = readArg(rest, k + 1);
        const [fy] = readArg(rest, e + 1);
        const [f, g] = [compile(fx), compile(fy)];
        for (let j = 0; j <= n; j++) pts.push([f(at(j)), g(at(j))]);
      } else {
        const f = compile(readArg(rest, k)[0]);
        for (let j = 0; j <= n; j++) pts.push([at(j), f(at(j))]);
      }
    }
    if (pts.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))) throw new TexError('Chart formula gives a number that is not finite');
    const scaled = pts.map(([x, y]) => [X(x), Y(y)] as [number, number]);
    if ('only marks' in so) series.push({ name: null, color, dashed: false, d: '', dots: scaled.map(([x, y]) => [x / 10, y / 10]) });
    else {
      const q = thin(scaled);
      series.push({ name: null, color, dashed: 'dashed' in so, dots: [], d: 'M' + q.map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`).join('L') });
    }
  }
  legend.forEach((n, j) => { series[j].name = n; });
  const xt = log ? [-2, -1, 0, 1, 2].map((e) => 10 ** e).filter((v) => v >= xmin * 0.99 && v <= xmax * 1.01) : nice(xmin, xmax, 5);
  return {
    x: op.xlabel, y: op.ylabel, xmin, xmax, ymin, ymax, log, series, notes,
    xticks: xt.map((v) => [+(X(v) / 10).toFixed(3), minus(v)]),
    yticks: nice(ymin, ymax, 5).map((v) => [+(Y(v) / 10).toFixed(3), minus(v)]),
  };
}
