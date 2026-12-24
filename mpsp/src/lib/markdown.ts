import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import type { VFile } from 'vfile';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import { unified } from 'unified';

export const katexOptions = {
  strict: 'error' as const,
  macros: { '\\U': '\\,\\mathrm{#1}', '\\dd': '\\mathrm{d}', '\\dv': '\\frac{\\mathrm{d}#1}{\\mathrm{d}#2}', '\\pd': '\\frac{\\partial #1}{\\partial #2}' },
};
/** rehype-katex only reports bad maths. This turns the report into a failed build. */
export function failOnBadMaths() {
  return (_: unknown, file: VFile) => {
    const bad = file.messages.find((m) => m.source === 'rehype-katex');
    if (bad) throw new Error(`Bad maths in ${file.path ?? 'text'}: ${(bad.cause as Error)?.message ?? bad.reason}`);
  };
}
/** Makes wide display equations reachable with the keyboard, so they can be scrolled. */
export function focusableMaths() {
  type N = { type: string; properties?: Record<string, unknown>; children?: N[] };
  const walk = (n: N) => {
    const cls = n.properties?.className;
    if (Array.isArray(cls) && cls.includes('katex-display')) { n.properties!.tabIndex = 0; n.properties!.role = 'group'; n.properties!.ariaLabel = 'Equation'; return; }
    n.children?.forEach(walk);
  };
  return (tree: unknown) => walk(tree as N);
}
export const remarkPlugins = [remarkMath];
export const rehypePlugins = [[rehypeKatex, katexOptions], failOnBadMaths, focusableMaths] as const;

const proc = unified().use(remarkParse).use(remarkMath).use(remarkRehype).use(rehypeKatex, katexOptions).use(failOnBadMaths).use(focusableMaths).use(rehypeStringify);
const cache = new Map<string, string>();
export function md(text: string, inline = false): string {
  const key = (inline ? 'i' : 'b') + text;
  let html = cache.get(key);
  if (html === undefined) {
    html = String(proc.processSync(text));
    if (inline) html = html.replace(/^<p>([\s\S]*)<\/p>$/, '$1');
    cache.set(key, html);
  }
  return html;
}
/** Text for <title>, search and aria labels: no maths, no markup. */
export const plain = (s: string) => s.replace(/\$([^$]*)\$/g, (_, m: string) => m.replace(/\\[a-zA-Z]+/g, '').replace(/[{}^_\\]/g, '')).replace(/[*\\]/g, '');
