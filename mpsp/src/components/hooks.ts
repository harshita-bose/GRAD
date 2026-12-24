import { useEffect, useState } from 'react';
import { empty, load, readFilter, writeFilter, type Filter, type IndexItem, type Progress } from '../lib/store';
export function useProgress(): [Progress, boolean] {
  const [p, set] = useState<Progress>(empty), [ready, setReady] = useState(false);
  useEffect(() => {
    const f = () => set(load());
    f(); setReady(true);
    addEventListener('progress', f); addEventListener('storage', f);
    return () => { removeEventListener('progress', f); removeEventListener('storage', f); };
  }, []);
  return [p, ready];
}
export function useFilter(): [Filter, (f: Filter) => void] {
  const [f, set] = useState<Filter>(() => readFilter(''));
  useEffect(() => {
    const r = () => set(readFilter(location.search));
    r(); addEventListener('filter', r); addEventListener('popstate', r);
    return () => { removeEventListener('filter', r); removeEventListener('popstate', r); };
  }, []);
  return [f, (n) => { history.replaceState(null, '', location.pathname + writeFilter(n)); dispatchEvent(new Event('filter')); }];
}
/** The question list is written once into the page, and all islands read it from there. */
export function useIndex(): IndexItem[] {
  const [i, set] = useState<IndexItem[]>([]);
  useEffect(() => set(JSON.parse(document.getElementById('q-index')!.textContent!)), []);
  return i;
}
