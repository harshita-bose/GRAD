import { update } from '../lib/store';
import { useProgress } from './hooks';
const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
export function HomePanel({ base }: { base: string }) {
  const [p, ready] = useProgress();
  const days = p.testDate ? Math.round((Date.parse(p.testDate) - today()) / 864e5) : null;
  return <div className="js grid gap-3 md:grid-cols-2" style={{ opacity: ready ? 1 : 0.6 }}>
    <div className="card flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
      <p className="text-[17px] font-bold" role="status">{days === null ? 'When is your test?' : days > 1 ? `${days} days left` : days === 1 ? '1 day left' : days === 0 ? 'Your test is today' : 'The test date has passed'}</p>
      <label className="flex items-center gap-2"><span className="muted">Test date</span><input type="date" value={p.testDate ?? ''} onChange={(e) => update((q) => { q.testDate = e.target.value || null; })} /></label>
    </div>
    <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <div><p className="muted text-sm">{p.last ? 'Last time you were at' : 'New here?'}</p><p className="font-bold">{p.last?.title ?? 'Begin with Optics, the largest part of the test'}</p></div>
      <a className="btn primary" href={base + (p.last?.url ?? 'learn/optics/')}>{p.last ? 'Continue' : 'Start'}</a>
    </div>
  </div>;
}
export function ChapterBar({ ids, name }: { ids: string[]; name: string }) {
  const [p] = useProgress(), n = ids.filter((i) => p.problems[i]?.status === 'solved').length;
  return <div className="my-3"><p className="muted mb-1.5 text-sm">{n} of {ids.length} solved</p><div className="bar" role="progressbar" aria-label={`${name}: problems solved`} aria-valuemin={0} aria-valuemax={ids.length} aria-valuenow={n}><i style={{ width: `${(100 * n) / ids.length}%` }} /></div></div>;
}
export function ReadButton({ id, title }: { id: string; title: string }) {
  const [p, ready] = useProgress(), on = !!p.read[id];
  return <button type="button" className="btn js" aria-pressed={on} disabled={!ready} onClick={() => update((q) => { if (on) delete q.read[id]; else q.read[id] = true; q.last = { url: `learn/${id}/`, title }; })}>{on ? 'Read. Click to undo' : 'Mark this chapter as read'}</button>;
}
