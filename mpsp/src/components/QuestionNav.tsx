import { applyFilter, statusOf, writeFilter } from '../lib/store';
import { useFilter, useIndex, useProgress } from './hooks';
const WORD = { new: 'new', solved: 'solved', review: 'review again' };
export function QuestionGrid({ base, current }: { base: string; current?: string }) {
  const [f] = useFilter(), items = useIndex(), [p] = useProgress(), list = applyFilter(items, f, p), qs = writeFilter(f);
  const n = (s: string) => list.filter((i) => statusOf(p.problems[i.id]) === s).length;
  return <nav className="card panel right" aria-label="Questions">
    <p className="font-bold">Questions</p><p className="muted mb-3 text-sm">{list.length} in this list, {n('solved')} solved</p>
    <div className="qgrid">{list.map((i, k) => { const e = p.problems[i.id], s = statusOf(e); return <a key={i.id} href={`${base}practice/${i.id}/${qs}`} title={i.title} aria-current={i.id === current ? 'page' : undefined} aria-label={`${k + 1}: ${i.title}, ${WORD[s]}${e?.bookmark ? ', bookmarked' : ''}`} className={`${s === 'new' ? '' : 'st-' + s} ${e?.bookmark ? 'bm' : ''}`}>{k + 1}</a>; })}</div>
    <ul className="muted mt-4 grid gap-1.5 text-[13.5px]"><li className="flex items-center gap-2"><i className="st-solved h-4 w-4 rounded border" />Solved</li><li className="flex items-center gap-2"><i className="st-review h-4 w-4 rounded" />Review again</li><li className="flex items-center gap-2"><i className="mx-1 h-2 w-2 rotate-45" style={{ background: 'var(--link)' }} />Bookmarked</li></ul>
  </nav>;
}
export function QuestionList({ base, names }: { base: string; names: Record<string, string> }) {
  const [f] = useFilter(), items = useIndex(), [p] = useProgress(), list = applyFilter(items, f, p), qs = writeFilter(f);
  const D = ['', 'Easy', 'Medium', 'Hard'];
  return <div><p className="muted mb-3" role="status">{list.length} of {items.length} questions</p>
    {list.length ? <ul className="card q-list">{list.map((i) => { const s = statusOf(p.problems[i.id]); return <li key={i.id} data-ch={i.ch}><a href={`${base}practice/${i.id}/${qs}`}><i className="dot" /><span className="min-w-0"><strong className="font-semibold">{i.title}</strong><span className="muted block text-[13.5px]">{names[`${i.ch}/${i.topic}`]}{i.type === 'mcq' ? ' · Multiple choice' : i.type === 'numerical' ? ' · Numerical' : ''}{i.origin === 'mit' ? ' · MIT OpenCourseWare' : ''}</span></span><span className="ml-auto flex shrink-0 flex-wrap justify-end gap-1.5">{s !== 'new' && <span className={`tag ${s === 'solved' ? 'd1' : 'd2'}`}>{s === 'solved' ? 'Solved' : 'Review'}</span>}<span className="tag max-sm:hidden">{D[i.d]}</span></span></a></li>; })}</ul>
      : <p className="card p-6">No question matches these filters. Clear one of them to see more.</p>}
  </div>;
}
