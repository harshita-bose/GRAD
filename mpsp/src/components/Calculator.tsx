import { useEffect, useRef, useState } from 'react';
import { calculate } from '../lib/calc';
const KEYS = ['sin(', 'cos(', 'tan(', '(', ')', 'asin(', 'acos(', 'atan(', '^', '√(', 'ln(', 'log(', 'exp(', 'π', 'e', '7', '8', '9', '÷', '⌫', '4', '5', '6', '×', 'C', '1', '2', '3', '−', 'E', '0', '.', 'Ans', '+', '='];
const NAME: Record<string, string> = { '⌫': 'Delete last', C: 'Clear', '√(': 'Square root', '^': 'Power', E: 'Times ten to the power', '÷': 'Divide', '×': 'Multiply', '−': 'Minus' };
export default function Calculator() {
  const [open, setOpen] = useState(false), [s, setS] = useState(''), [out, setOut] = useState(''), [deg, setDeg] = useState(true), [ans, setAns] = useState(0);
  const box = useRef<HTMLInputElement>(null), fab = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (open) box.current?.focus(); }, [open]);
  const run = () => { if (!s.trim()) return; try { const v = calculate(s, deg, ans); setAns(v); setOut(Number.isFinite(v) ? String(+v.toPrecision(8)) : 'infinite'); } catch { setOut('Cannot read this. Check brackets.'); } };
  const press = (k: string) => { if (k === '=') run(); else if (k === 'C') { setS(''); setOut(''); } else if (k === '⌫') setS(s.replace(/([a-z√]+\(|Ans|.)$/i, '')); else setS(s + k); };
  const close = () => { setOpen(false); fab.current?.focus(); };
  return <div className="no-print">
    <button ref={fab} type="button" className="fab" aria-expanded={open} aria-label="Calculator" onClick={() => setOpen(!open)}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="4" y="2.5" width="16" height="19" rx="2.5" /><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16.500h.01M12 16.500h.01M16 16.500h.01" strokeLinecap="round" /></svg>
    </button>
    {open && <section className="calc card" aria-label="Scientific calculator" onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') close(); }}>
      <div className="mb-2 flex items-center justify-between"><div className="seg" role="group" aria-label="Angle unit">{[true, false].map((d) => <button key={String(d)} type="button" aria-pressed={deg === d} onClick={() => setDeg(d)}>{d ? 'Degrees' : 'Radians'}</button>)}</div><button type="button" className="btn" onClick={close}>Close</button></div>
      <input ref={box} aria-label="Expression" value={s} autoComplete="off" spellCheck={false} onChange={(e) => setS(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') run(); }} />
      <p className="num my-2 min-h-6 text-right text-[17px]" role="status">{out}</p>
      <div className="keys">{KEYS.map((k) => <button key={k} type="button" aria-label={NAME[k]} onClick={() => press(k)}>{k.replace(/(.)\($/, '$1')}</button>)}</div>
    </section>}
  </div>;
}
