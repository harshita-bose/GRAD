// A small scientific calculator: a real parser, no eval.
export function calculate(src: string, deg: boolean, ans = 0): number {
  const t = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt').match(/(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?|[a-z]+\d*|\S/gi) ?? [];
  let p = 0;
  const A = deg ? Math.PI / 180 : 1;
  const F: Record<string, (x: number) => number> = {
    sin: (x) => Math.sin(x * A), cos: (x) => Math.cos(x * A), tan: (x) => Math.tan(x * A), asin: (x) => Math.asin(x) / A, acos: (x) => Math.acos(x) / A, atan: (x) => Math.atan(x) / A,
    sinh: Math.sinh, cosh: Math.cosh, ln: Math.log, log: Math.log10, sqrt: Math.sqrt, exp: Math.exp, abs: Math.abs,
  };
  const bad = () => new Error('Cannot read this');
  const add = (): number => { let a = mul(); while (t[p] === '+' || t[p] === '-') a = t[p++] === '+' ? a + mul() : a - mul(); return a; };
  const mul = (): number => {
    let a = neg();
    for (;;) {
      if (t[p] === '*') { p++; a *= neg(); } else if (t[p] === '/') { p++; a /= neg(); }
      else if (t[p] !== undefined && /^[a-z(]/i.test(t[p])) a *= pow(); else return a;
    }
  };
  const neg = (): number => (t[p] === '-' ? (p++, -neg()) : t[p] === '+' ? (p++, neg()) : pow());
  const pow = (): number => { const a = atom(); if (t[p] === '^') { p++; return a ** neg(); } return a; };
  const atom = (): number => {
    const k = t[p++];
    if (k === undefined) throw bad();
    if (k === '(') { const a = add(); if (t[p] !== undefined && t[p++] !== ')') throw bad(); return a; }
    if (/^[\d.]/.test(k)) return Number(k);
    const n = k.toLowerCase();
    if (n === 'pi') return Math.PI;
    if (n === 'e') return Math.E;
    if (n === 'ans') return ans;
    if (Object.hasOwn(F, n)) { if (t[p++] !== '(') throw bad(); const a = add(); if (t[p] !== undefined && t[p++] !== ')') throw bad(); return F[n](a); }
    throw bad();
  };
  const v = add();
  if (p < t.length || Number.isNaN(v)) throw bad();
  return v;
}
