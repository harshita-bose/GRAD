import { applyFilter, type Filter } from '../lib/store';
import { useFilter, useIndex, useProgress } from './hooks';
interface Ch { id: string; title: string; topics: { id: string; title: string }[] }
const GROUPS: [keyof Filter & ('status' | 'type' | 'origin'), string, [string, string][]][] = [
  ['status', 'Status', [['new', 'New'], ['solved', 'Solved'], ['review', 'Review again'], ['bookmarked', 'Bookmarked'], ['notes', 'With notes']]],
  ['type', 'Type', [['written', 'Written'], ['numerical', 'Numerical'], ['mcq', 'Multiple choice']]],
  ['origin', 'Source', [['original', 'Original'], ['mit', 'MIT OpenCourseWare']]],
];
export default function Filters({ chapters }: { chapters: Ch[] }) {
  const [f, set] = useFilter(), items = useIndex(), [p] = useProgress();
  const flip = (k: 'ch' | 'topic' | 'status' | 'type' | 'origin', v: string) => set({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] });
  const active = f.q || f.ch.length + f.topic.length + f.type.length + f.status.length + f.origin.length;
  const count = (g: Partial<Filter>) => applyFilter(items, { q: '', ch: [], topic: [], type: [], status: [], origin: [], ...g }, p).length;
  return <details className="card panel" ref={(d) => { if (d && !d.dataset.init) { d.dataset.init = '1'; d.open = matchMedia('(min-width: 801px)').matches; } }}>
    <summary>Filters{active ? ' (on)' : ''}</summary>
    <label className="h block" htmlFor="q">Search titles</label>
    <input id="q" className="w-full" type="search" value={f.q} onChange={(e) => set({ ...f, q: e.target.value })} />
    <p className="h">Chapter and topic</p>
    {chapters.map((c) => <div key={c.id} data-ch={c.id}>
      <label className="check font-semibold"><input type="checkbox" checked={f.ch.includes(c.id)} onChange={() => flip('ch', c.id)} style={{ accentColor: 'var(--accent)' }} />{c.title}<span className="c">{count({ ch: [c.id] })}</span></label>
      {(f.ch.includes(c.id) || f.topic.some((t) => t.startsWith(c.id + '/'))) && <div className="ml-6">{c.topics.map((t) => { const k = `${c.id}/${t.id}`; return <label key={k} className="check"><input type="checkbox" checked={f.topic.includes(k)} onChange={() => set({ ...f, ch: f.ch.filter((x) => x !== c.id), topic: f.topic.includes(k) ? f.topic.filter((x) => x !== k) : [...f.topic, k] })} />{t.title}<span className="c">{count({ topic: [k] })}</span></label>; })}</div>}
    </div>)}
    {GROUPS.map(([k, title, opts]) => <fieldset key={k}><legend className="h">{title}</legend>{opts.map(([v, t]) => <label key={v} className="check"><input type="checkbox" checked={f[k].includes(v)} onChange={() => flip(k, v)} />{t}<span className="c">{count({ [k]: [v] })}</span></label>)}</fieldset>)}
    <button type="button" className="btn mt-3 w-full" disabled={!active} onClick={() => set({ q: '', ch: [], topic: [], type: [], status: [], origin: [] })}>Clear filters</button>
  </details>;
}
