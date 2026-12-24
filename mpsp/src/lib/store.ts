// Saved progress. One versioned JSON object in localStorage.
export type Status = 'solved' | 'partly' | 'failed';
export interface Entry { status?: Status; at?: string; bookmark?: boolean; note?: string }
export interface Progress {
  version: 1;
  testDate: string | null;
  last: { url: string; title: string } | null;
  read: Record<string, boolean>;
  problems: Record<string, Entry>;
  mocks: Record<string, { at: string; mcq: number; written: number | null }>;
}
const KEY = 'photonics-prep';
export const empty = (): Progress => ({ version: 1, testDate: null, last: null, read: {}, problems: {}, mocks: {} });

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const STATUS = ['solved', 'partly', 'failed'];

/** Checks unknown data (storage or an imported file). Returns null if it is not a progress file. Unknown fields are dropped. */
export function parseProgress(x: unknown): Progress | null {
  if (!isObj(x) || x.version !== 1 || !isObj(x.problems)) return null;
  const p = empty();
  if (typeof x.testDate === 'string' && /^\d{4}-\d\d-\d\d$/.test(x.testDate)) p.testDate = x.testDate;
  // Only links inside this site are accepted.
  if (isObj(x.last) && typeof x.last.url === 'string' && /^(learn|practice|mock)\/[\w/#-]*$/u.test(x.last.url) && typeof x.last.title === 'string') p.last = { url: x.last.url, title: x.last.title };
  if (isObj(x.read)) for (const [k, v] of Object.entries(x.read)) if (v === true) p.read[k] = true;
  for (const [id, v] of Object.entries(x.problems)) {
    if (!isObj(v) || !/^[a-z]+-[xm]?\d+$/.test(id)) continue;
    const e: Entry = {};
    if (STATUS.includes(v.status as string)) e.status = v.status as Status;
    if (typeof v.at === 'string') e.at = v.at;
    if (v.bookmark === true) e.bookmark = true;
    if (typeof v.note === 'string') e.note = v.note.slice(0, 5000);
    if (Object.keys(e).length) p.problems[id] = e;
  }
  if (isObj(x.mocks)) for (const [id, v] of Object.entries(x.mocks))
    if (isObj(v) && typeof v.at === 'string' && typeof v.mcq === 'number') p.mocks[id] = { at: v.at, mcq: v.mcq, written: typeof v.written === 'number' ? v.written : null };
  return p;
}
export function load(): Progress {
  try { return parseProgress(JSON.parse(localStorage.getItem(KEY) ?? 'null')) ?? empty(); } catch { return empty(); }
}
export function save(p: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode: progress is not kept */ }
  window.dispatchEvent(new Event('progress'));
}
export function update(fn: (p: Progress) => void) { const p = load(); fn(p); save(p); return p; }
export const setEntry = (id: string, patch: Partial<Entry>) => update((p) => { p.problems[id] = { ...p.problems[id], ...patch }; });

export type Filter = { q: string; ch: string[]; topic: string[]; type: string[]; status: string[]; origin: string[] };
export interface IndexItem { id: string; ch: string; n: number; topic: string; type: string; d: number; origin: string; title: string }
export const statusOf = (e?: Entry) => (!e?.status ? 'new' : e.status === 'solved' ? 'solved' : 'review');
export function readFilter(search: string): Filter {
  const s = new URLSearchParams(search), l = (k: string) => (s.get(k) ?? '').split(',').filter(Boolean);
  return { q: s.get('q') ?? '', ch: l('ch'), topic: l('topic'), type: l('type'), status: l('status'), origin: l('origin') };
}
export function writeFilter(f: Filter) {
  const s = new URLSearchParams();
  if (f.q) s.set('q', f.q);
  for (const k of ['ch', 'topic', 'type', 'status', 'origin'] as const) if (f[k].length) s.set(k, f[k].join(','));
  const t = s.toString().replaceAll('%2C', ',').replaceAll('%2F', '/');
  return t ? '?' + t : '';
}
export function applyFilter(items: IndexItem[], f: Filter, p: Progress) {
  const q = f.q.trim().toLowerCase();
  return items.filter((i) => {
    const e = p.problems[i.id];
    return (!q || i.title.toLowerCase().includes(q) || i.id.includes(q)) &&
      ((!f.ch.length && !f.topic.length) || f.ch.includes(i.ch) || f.topic.includes(`${i.ch}/${i.topic}`)) &&
      (!f.type.length || f.type.includes(i.type)) && (!f.origin.length || f.origin.includes(i.origin)) &&
      (!f.status.length || f.status.some((s) => (s === 'bookmarked' ? e?.bookmark : s === 'notes' ? e?.note : statusOf(e) === s)));
  });
}
