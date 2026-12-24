import { useRef, useState } from 'react';
import { empty, parseProgress, save, statusOf } from '../lib/store';
import { useIndex, useProgress } from './hooks';
interface Ch { id: string; title: string; topics: { id: string; title: string; section: string }[] }
export default function ProgressPanel({ chapters, base }: { chapters: Ch[]; base: string }) {
  const [p] = useProgress(), items = useIndex(), [msg, setMsg] = useState(''), file = useRef<HTMLInputElement>(null);
  const of = (s: string, l = items) => l.filter((i) => statusOf(p.problems[i.id]) === s);
  const weak = chapters.flatMap((c) => c.topics.map((t) => { const l = items.filter((i) => i.ch === c.id && i.topic === t.id), bad = of('review', l).length; return { c, t, bad, done: bad + of('solved', l).length }; })).filter((x) => x.bad).sort((a, b) => b.bad / b.done - a.bad / a.done || b.bad - a.bad).slice(0, 6);
  const review = of('review');
  const down = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' })); a.download = `photonics-prep-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); setMsg('Backup file saved.'); };
  const up = async (f?: File) => {
    if (!f) return;
    let q = null; try { q = parseProgress(JSON.parse(await f.text())); } catch { /* not JSON */ }
    if (file.current) file.current.value = '';
    if (!q) return setMsg('This is not a backup file from this site. Nothing was changed.');
    if (!confirm('Replace the progress in this browser with the backup?')) return;
    save(q); setMsg(`Backup restored: ${Object.keys(q.problems).length} questions.`);
  };
  return <div className="grid gap-5">
    <div className="cards">{chapters.map((c) => { const l = items.filter((i) => i.ch === c.id), n = of('solved', l).length, r = of('review', l).length; return <section key={c.id} data-ch={c.id} className="card p-4" style={{ borderTop: '4px solid var(--accent)' }}>
      <h2 className="text-[16.5px]">{c.title}</h2><p className="muted my-2 text-sm">{n} solved, {r} to review, {l.length - n - r} new. Theory {p.read[c.id] ? 'read' : 'not marked as read'}.</p><div className="bar"><i style={{ width: `${l.length ? (100 * n) / l.length : 0}%` }} /></div></section>; })}</div>
    <div className="grid items-start gap-5 md:grid-cols-2">
      <section className="card p-5"><h2 className="mb-2 text-[18px]">Weak topics</h2>{weak.length ? <ul className="grid gap-2">{weak.map(({ c, t, bad, done }) => <li key={c.id + t.id}><a href={`${base}learn/${c.id}/#${t.section}`}>{t.title}</a> <span className="muted">{bad} of {done} tried to review</span></li>)}</ul> : <p className="muted">Mark a few problems first. Topics with “partly” or “could not do it” appear here.</p>}</section>
      <section className="card p-5"><h2 className="mb-2 text-[18px]">Review again</h2>{review.length ? <><ul className="mb-4 grid gap-1.5">{review.slice(0, 8).map((i) => <li key={i.id}><a href={`${base}practice/${i.id}/?status=review`}>{i.title}</a></li>)}</ul><a className="btn" href={`${base}practice/?status=review`}>Practise these</a></> : <p className="muted">Nothing to review.</p>}</section>
      <section className="card p-5"><h2 className="mb-2 text-[18px]">Mock tests</h2>{Object.keys(p.mocks).length ? <ul className="grid gap-1.5">{Object.entries(p.mocks).map(([k, m]) => <li key={k}>{k.replace('mock-', 'Mock test ')}: {m.mcq} of 10 multiple choice{m.written !== null && `, ${m.written} of 120 written`}</li>)}</ul> : <p className="muted">No mock test finished yet.</p>}</section>
      <section className="card p-5"><h2 className="mb-2 text-[18px]">Backup</h2><p className="muted mb-3">Progress is stored only in this browser. Save a file to move it to another device or address.</p>
        <div className="flex flex-wrap gap-2"><button type="button" className="btn" onClick={down}>Save backup</button><button type="button" className="btn" onClick={() => file.current!.click()}>Restore backup</button><button type="button" className="btn" onClick={() => { if (confirm('Delete all progress in this browser?')) { save(empty()); setMsg('Progress deleted.'); } }}>Delete progress</button></div>
        <input ref={file} type="file" accept="application/json,.json" aria-label="Backup file" hidden onChange={(e) => up(e.target.files?.[0])} /><p className="mt-3" role="status">{msg}</p></section>
    </div>
  </div>;
}
