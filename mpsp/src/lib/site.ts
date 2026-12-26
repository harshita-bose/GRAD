import { getCollection } from 'astro:content';
import type { IndexItem } from './store';
import { plain } from './markdown';

export const url = (path = '') => import.meta.env.BASE_URL.replace(/\/?$/, '/') + path;
export const chapters = async () => (await getCollection('chapters')).sort((a, b) => a.data.order - b.data.order);
/** Problems in reading order: by chapter, then by topic. */
export async function problems() {
  const order = Object.fromEntries((await chapters()).map((c) => [c.id, c.data.order]));
  return (await getCollection('problems')).sort((a, b) => order[a.data.chapter] - order[b.data.chapter] || a.data.n - b.data.n);
}
export async function index(): Promise<IndexItem[]> {
  return (await problems()).map(({ id, data: p }) => ({ id, ch: p.chapter, n: p.n, topic: p.topic, type: p.type, d: p.difficulty, origin: p.origin, title: plain(p.title) }));
}
export const ORIGIN: Record<string, string> = { original: 'Original', mit: 'MIT OpenCourseWare', mock: 'Original' };
export const LEVEL = ['', 'Easy', 'Medium', 'Hard'];
export const TYPE: Record<string, string> = { mcq: 'Multiple choice', numerical: 'Numerical', written: 'Written' };
