import { useCallback, useEffect, useRef, useState } from 'react';
import { applyFilter, readFilter, setEntry, load, update, writeFilter, type IndexItem, type Status } from '../lib/store';
import { useIndex, useProgress } from './hooks';
const LIMIT = 7 * 60;
const clock = (s: number) => `${s < 0 ? '+' : ''}${Math.floor(Math.abs(s) / 60)}:${String(Math.abs(s) % 60).padStart(2, '0')}`;
interface Props { id: string; title: string; base: string; type: string; steps: number; correct: number; value?: number; tolerance?: number; unit?: string }

/** Controls for one question. The question, options and steps are static HTML; this shows and hides them. */
export default function Player({ id, title, base, type, steps, correct, value, tolerance = 0.02, unit }: Props) {
  const [p, ready] = useProgress(), items = useIndex(), entry = p.problems[id];
  const [shown, setShown] = useState(0), [hint, setHint] = useState(false), [left, setLeft] = useState(LIMIT), [run, setRun] = useState(false);
  const [pick, setPick] = useState<number | null>(null), [typed, setTyped] = useState(''), [result, setResult] = useState<null | boolean>(null), [msg, setMsg] = useState(''), [help, setHelp] = useState(false);
  const all = shown >= steps, opts = () => [...document.querySelectorAll<HTMLButtonElement>('button.opt')];
  const ends = useRef(0);

  useEffect(() => { if (ready) update((q) => { q.last = { url: `practice/${id}/`, title }; }); }, [ready]);
  useEffect(() => {
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((e) => { const k = e.dataset.reveal!; e.hidden = k === 'idea' ? !(hint || shown) : k === 'end' ? !all : Number(k) > shown; });
  }, [shown, hint, all]);
  useEffect(() => {
    if (!run) return;
    ends.current = Date.now() + left * 1000;
    const t = setInterval(() => setLeft(Math.round((ends.current - Date.now()) / 1000)), 250);
    return () => clearInterval(t);
  }, [run]);
  useEffect(() => { // options
    if (type !== 'mcq') return;
    const l = opts(), f = l.map((_, i) => () => { if (result === null) setPick(i); });
    l.forEach((b, i) => {
      b.addEventListener('click', f[i]); b.setAttribute('aria-pressed', String(pick === i)); b.disabled = shown > 0;
      b.classList.toggle('right', shown > 0 && i === correct); b.classList.toggle('wrong', shown > 0 && i === pick && i !== correct);
      b.querySelector<HTMLElement>('.after')!.hidden = !shown;
    });
    return () => l.forEach((b, i) => b.removeEventListener('click', f[i]));
  }, [pick, shown, result]);

  const mark = (s: Status) => { setEntry(id, { status: s, at: new Date().toISOString() }); setMsg('Saved.'); };
  const showAll = () => { setShown(steps); setRun(false); };
  const check = () => {
    let ok: boolean;
    if (type === 'mcq') { if (pick === null) return setMsg('Choose an option first.'); ok = pick === correct; }
    else {
      const v = Number(typed.trim().replace(',', '.').replace(/\s*[x×]\s*10\^?/, 'e').replace('−', '-'));
      if (!typed.trim() || !Number.isFinite(v)) return setMsg('Type a number, for example 2.5 or 3.1e-6.');
      ok = Math.abs(v - value!) <= Math.abs(value!) * tolerance;
    }
    setResult(ok); mark(ok ? 'solved' : 'failed'); showAll(); setMsg(ok ? 'Correct. Saved as solved.' : 'Not correct. Saved as “review again”.');
  };
  const go = useCallback((d: number) => {
    const f = readFilter(location.search), list = applyFilter(items, f, load()), cur = items.findIndex((i) => i.id === id);
    // With a status filter the current question may have left the list, so search from its place in the full order.
    const pos = (x: IndexItem) => items.indexOf(x), next = d > 0 ? list.find((x) => pos(x) > cur) : list.findLast((x) => pos(x) < cur);
    if (next) location.href = `${base}practice/${next.id}/${writeFilter(f)}`; else setMsg(d > 0 ? 'This is the last question in the list.' : 'This is the first question in the list.');
  }, [items]);
  const bookmark = () => setEntry(id, { bookmark: !entry?.bookmark });

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    const t = e.target as HTMLElement;
    if (e.ctrlKey || e.metaKey || e.altKey || t.matches('input, textarea, select')) return;
    const k = e.key.toLowerCase();
    if (type === 'mcq' && /^[1-4]$/.test(k) && !shown) setPick(Number(k) - 1);
    else if (k === 'enter' && !t.closest('button:not(.opt), a, summary') && type !== 'written' && !shown) { e.preventDefault(); check(); }
    else if (k === 's') { if (type === 'written') setShown(Math.min(steps, shown + 1)); else showAll(); }
    else if (k === 'b') bookmark(); else if (k === 'n') go(1); else if (k === 'p') go(-1); else if (k === '?') setHelp(!help);
  };
  useEffect(() => { const f = (e: KeyboardEvent) => keys.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);

  return <div className="js my-5">
    {type === 'numerical' && <div className="mb-4 flex flex-wrap items-center gap-2"><label htmlFor="num" className="font-semibold">Your answer</label><input id="num" className="w-36" inputMode="decimal" autoComplete="off" value={typed} disabled={shown > 0} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') check(); }} /><span>{unit}</span><span className="muted text-sm">within {tolerance * 100}%</span></div>}
    <div className="flex flex-wrap gap-2">
      {type !== 'written' && !shown && <button type="button" className="btn primary" onClick={check}>Check answer <kbd>Enter</kbd></button>}
      {type === 'written' && !all && <button type="button" className="btn primary" onClick={() => { setShown(shown + 1); setRun(false); }}>{shown ? `Show step ${shown + 1} of ${steps}` : 'Show first step'} <kbd>S</kbd></button>}
      {!all && <button type="button" className="btn" onClick={showAll}>{type === 'written' ? 'Show all' : 'Show solution'}{type !== 'written' && <kbd>S</kbd>}</button>}
      {!shown && !hint && type !== 'mcq' && <button type="button" className="btn" onClick={() => setHint(true)}>Hint</button>}
      {shown > 0 && <button type="button" className="btn" onClick={() => { setShown(0); setHint(false); setPick(null); setTyped(''); setResult(null); setMsg(''); setLeft(LIMIT); setRun(false); }}>Hide and try again</button>}
      <button type="button" className="btn" aria-pressed={!!entry?.bookmark} onClick={bookmark}>Bookmark <kbd>B</kbd></button>
      <span className="ml-auto flex items-center gap-2"><span className="num" role="timer" aria-label={left < 0 ? 'Time over the 7 minute limit' : 'Time left'} style={{ color: left < 0 ? 'var(--bad)' : undefined }}>{clock(left)}</span><button type="button" className="btn" onClick={() => setRun(!run)}>{run ? 'Pause' : left === LIMIT ? 'Start timer' : 'Continue'}</button></span>
    </div>
    {type === 'written' && all && <div className="card mt-4 p-4"><p className="mb-2 font-semibold">How did it go?</p><div className="flex flex-wrap gap-2">
      <button type="button" className="btn ok" aria-pressed={entry?.status === 'solved'} onClick={() => mark('solved')}>Solved it</button><button type="button" className="btn mid" aria-pressed={entry?.status === 'partly'} onClick={() => mark('partly')}>Partly</button><button type="button" className="btn bad" aria-pressed={entry?.status === 'failed'} onClick={() => mark('failed')}>Could not do it</button></div></div>}
    <p className="mt-3 min-h-6 font-semibold" role="status" style={{ color: result === null ? undefined : result ? 'var(--ok)' : 'var(--bad)' }}>{msg}</p>
    <details className="mt-1"><summary className="muted cursor-pointer">My note{entry?.note ? ' (1)' : ''}</summary><textarea aria-label="My note" className="mt-2 w-full" rows={3} value={entry?.note ?? ''} onChange={(e) => setEntry(id, { note: e.target.value })} placeholder="Only saved in this browser" /></details>
    <div className="mt-4 flex items-center justify-between gap-2 border-t pt-4" style={{ borderColor: 'var(--border)' }}><button type="button" className="btn" onClick={() => go(-1)}>Previous <kbd>P</kbd></button><button type="button" className="btn max-sm:hidden" aria-expanded={help} onClick={() => setHelp(!help)}>Shortcuts <kbd>?</kbd></button><button type="button" className="btn" onClick={() => go(1)}>Next <kbd>N</kbd></button></div>
    {help && <ul className="card mt-3 grid gap-1 p-4 sm:grid-cols-2">{[['1–4', 'choose an option'], ['Enter', 'check the answer'], ['S', 'show the next step or the solution'], ['B', 'bookmark'], ['N / P', 'next / previous question'], ['?', 'show or hide this list']].map(([k, t]) => <li key={k}><kbd>{k}</kbd> {t}</li>)}</ul>}
  </div>;
}
