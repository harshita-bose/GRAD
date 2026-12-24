import { useEffect, useState } from 'react';
import { update } from '../lib/store';
interface Info { n: number; title: string; topic: string; link: string }
interface State { v: 1; end: number; answers: Record<number, number>; flags: number[]; done: number | null; marks: Record<number, number> }
interface Props { id: string; n: number; minutes: number; mcqs: (Info & { correct: number })[]; written: Info[] }
const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

export default function MockRunner({ id, n, minutes, mcqs, written }: Props) {
  const KEY = 'photonics-' + id;
  const [s, setS] = useState<State | null>(null), [ready, setReady] = useState(false), [view, setView] = useState<number>(0), [now, setNow] = useState(0);
  const store = (x: State | null) => { setS(x); try { if (x) localStorage.setItem(KEY, JSON.stringify(x)); else localStorage.removeItem(KEY); } catch { /* not saved */ } };
  useEffect(() => {
    try { const x = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (x?.v === 1 && Number.isFinite(x.end)) { setS(x); document.querySelectorAll<HTMLInputElement>('#mock-body input[type=radio]').forEach((r) => { r.checked = x.answers[r.name.slice(1)] === Number(r.value); }); } } catch { /* start new */ }
    setNow(Date.now()); setReady(true);
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  const running = !!s && s.done === null, left = s ? s.end - now : 0;
  const score = s ? mcqs.filter((q, i) => s.answers[i] === q.correct).length : 0;
  const total = (x: State) => (written.every((w) => x.marks[w.n] !== undefined) ? written.reduce((a, w) => a + x.marks[w.n], 0) : null);
  const record = (x: State) => update((p) => { p.mocks[id] = { at: new Date(x.done!).toISOString(), mcq: mcqs.filter((q, i) => x.answers[i] === q.correct).length, written: total(x) }; });
  const finish = () => { if (!s) return; const x = { ...s, done: Math.min(Date.now(), s.end) }; store(x); record(x); setView(0); scrollTo(0, 0); };
  useEffect(() => { if (ready && running && left <= 0) finish(); }, [ready, running, left <= 0]);
  // Show the chosen static panel, and the solutions only after the end.
  useEffect(() => {
    const body = document.getElementById('mock-body')!;
    body.hidden = !s || view === 0;
    body.querySelectorAll<HTMLElement>('[data-panel]').forEach((e) => { e.hidden = Number(e.dataset.panel) !== view; });
    body.querySelectorAll<HTMLElement>('[data-after]').forEach((e) => { e.hidden = running || !s; });
    body.querySelectorAll<HTMLElement>('[data-q]').forEach((f, i) => f.querySelectorAll<HTMLInputElement>('input').forEach((r, j) => { r.disabled = !running; const o = r.closest('.opt')!; o.classList.toggle('right', !!s && !running && j === mcqs[i].correct); o.classList.toggle('wrong', !!s && !running && j === s.answers[i] && j !== mcqs[i].correct); }));
  }, [view, s, running]);
  useEffect(() => {
    if (!running) return;
    const f = (e: Event) => { const r = e.target as HTMLInputElement; if (r.type === 'radio') store({ ...s!, answers: { ...s!.answers, [r.name.slice(1)]: Number(r.value) } }); };
    const b = document.getElementById('mock-body')!; b.addEventListener('change', f); return () => b.removeEventListener('change', f);
  }, [s]);
  const open = (k: number) => { setView(k); scrollTo(0, 0); document.getElementById('main')?.focus({ preventScroll: true }); };
  const flag = (k: number) => store({ ...s!, flags: s!.flags.includes(k) ? s!.flags.filter((x) => x !== k) : [...s!.flags, k] });
  const setMark = (k: number, v: number) => { const x = { ...s!, marks: { ...s!.marks, [k]: v } }; store(x); record(x); };

  if (!ready) return <p className="muted js">Loading…</p>;
  if (!s) return <div className="card narrow p-6">
    <p className="mb-3 text-[17px]">The clock starts when you press the button and cannot be paused. It runs for {minutes} minutes, also when this page is closed.</p>
    <p className="muted mb-5">10 multiple-choice questions with 1 mark each and 12 written problems with 10 marks each. MPSP does not publish these numbers, so they are assumptions.</p>
    <button type="button" className="btn primary" onClick={() => { store({ v: 1, end: Date.now() + minutes * 60_000, answers: {}, flags: [], done: null, marks: {} }); setNow(Date.now()); }}>Start mock test {n}</button>
  </div>;

  const answered = Object.keys(s.answers).length, all: Info[] = [{ n: 1, title: 'Multiple choice', topic: 'All chapters', link: '' }, ...written];
  const weak = (() => {
    const m = new Map<string, { link: string; got: number; max: number }>();
    const add = (t: Info, got: number, max: number) => { const e = m.get(t.topic) ?? { link: t.link, got: 0, max: 0 }; e.got += got; e.max += max; m.set(t.topic, e); };
    mcqs.forEach((q, i) => add(q, s.answers[i] === q.correct ? 1 : 0, 1)); written.forEach((w) => { if (s.marks[w.n] !== undefined) add(w, s.marks[w.n], 10); });
    return [...m].filter(([, e]) => e.got / e.max < 0.6).sort((a, b) => a[1].got / a[1].max - b[1].got / b[1].max);
  })();
  const sum = total(s), marked = Object.keys(s.marks).length;
  return <>
    <div className="card m-bar">
      {running ? <><span className="num text-[19px] font-bold" role="timer" aria-label="Time left" style={{ color: left < 600_000 ? 'var(--warn)' : undefined }}>{clock(left)}</span><span className="muted text-sm">{answered} of 10 multiple choice answered</span></> : <strong>Finished. Marking</strong>}
      <span className="ml-auto flex flex-wrap gap-2">{view > 0 && <button type="button" className="btn" onClick={() => open(0)}>{running ? 'All problems' : 'Result'}</button>}
        {view > 1 && running && <button type="button" className="btn mid" aria-pressed={s.flags.includes(view)} onClick={() => flag(view)}>{s.flags.includes(view) ? 'Flagged' : 'Flag'}</button>}
        {running && <button type="button" className="btn" onClick={() => { if (confirm('Finish the test now? You cannot go back.')) finish(); }}>Finish test</button>}</span>
    </div>
    {view === 0 && !running && <div className="mb-6 grid items-start gap-4 md:grid-cols-2">
      <section className="card p-5"><h2 className="mb-2 text-[18px]">Result</h2><p className="text-[17px]">Multiple choice: <strong>{score} of 10</strong></p><p className="text-[17px]">Written: <strong>{sum === null ? `${marked} of 12 problems marked` : `${sum} of 120`}</strong></p><p className="muted mt-2">Open each problem, compare your paper with the model solution and enter your marks.</p>
        <button type="button" className="btn mt-4" onClick={() => { if (confirm('Delete this attempt and start again?')) { store(null); document.querySelectorAll<HTMLInputElement>('#mock-body input').forEach((r) => { r.checked = false; }); } }}>Take this test again</button></section>
      <section className="card p-5"><h2 className="mb-2 text-[18px]">Topics to study again</h2>{weak.length ? <ul className="grid gap-1.5">{weak.map(([t, e]) => <li key={t}><a href={e.link}>{t}</a> <span className="muted">{e.got} of {e.max} marks</span></li>)}</ul> : <p className="muted">No topic below 60% so far.</p>}</section>
    </div>}
    {view === 0 && <><h2 className="mb-3 text-[18px]">{running ? 'All problems. Start with the ones you find easy.' : 'Problems'}</h2><div className="m-over">{all.map((p) => <button key={p.n} type="button" className="card" onClick={() => open(p.n)}>
      <span className="flex items-center justify-between gap-2"><strong>Problem {p.n}</strong>{p.n === 1 ? <span className="tag">{running ? `${answered}/10 answered` : `${score}/10`}</span> : running ? s.flags.includes(p.n) && <span className="tag d2">Flagged</span> : <span className="tag">{s.marks[p.n] === undefined ? 'Not marked' : `${s.marks[p.n]}/10`}</span>}</span>
      <span className="mt-1 block text-[16px]">{p.title}</span><span className="muted text-sm">{p.topic}, 10 marks</span></button>)}</div></>}
    {view > 1 && !running && <label className="card mb-4 flex flex-wrap items-center gap-3 p-4"><strong>My marks for problem {view}</strong><select value={s.marks[view] ?? ''} onChange={(e) => setMark(view, Number(e.target.value))}><option value="" disabled>Choose</option>{Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i}</option>)}</select><span className="muted">of 10</span></label>}
    {view > 0 && <div className="mb-4 flex justify-between gap-2"><button type="button" className="btn" disabled={view === 1} onClick={() => open(view - 1)}>Problem {Math.max(1, view - 1)}</button><button type="button" className="btn" disabled={view === 13} onClick={() => open(view + 1)}>Problem {Math.min(13, view + 1)}</button></div>}
  </>;
}
