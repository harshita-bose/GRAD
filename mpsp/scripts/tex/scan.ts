// Low-level helpers for walking through LaTeX source.
export class TexError extends Error {}

/** Read a {group} (or a single token) starting at i. Returns [content, next index]. */
export function readArg(s: string, i: number): [string, number] {
  while (/\s/.test(s[i] ?? '')) i++;
  if (s[i] !== '{') {
    if (s[i] === '\\') {
      const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i))!;
      return [m[0], i + m[0].length];
    }
    if (s[i] === undefined) throw new TexError('Expected an argument, found end of text');
    return [s[i], i + 1];
  }
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '\\') { j++; continue; }
    if (s[j] === '{') depth++;
    else if (s[j] === '}' && --depth === 0) return [s.slice(i + 1, j), j + 1];
  }
  throw new TexError('Unclosed group: ' + s.slice(i, i + 60));
}

export function readOpt(s: string, i: number): [string | null, number] {
  if (s[i] !== '[') return [null, i];
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '\\') { j++; continue; }
    if (s[j] === '{') depth++;
    else if (s[j] === '}') depth--;
    else if (s[j] === ']' && depth === 0) return [s.slice(i + 1, j), j + 1];
  }
  throw new TexError('Unclosed option: ' + s.slice(i, i + 60));
}

/** Given the index just after \begin{env}, return [body, index after \end{env}]. */
export function readEnv(s: string, i: number, env: string): [string, number] {
  const re = new RegExp(`\\\\(begin|end)\\{${env.replace('*', '\\*')}\\}`, 'g');
  re.lastIndex = i;
  let depth = 1, m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    depth += m[1] === 'begin' ? 1 : -1;
    if (depth === 0) return [s.slice(i, m.index), re.lastIndex];
  }
  throw new TexError(`\\begin{${env}} is never closed`);
}

export const stripComments = (s: string) => s.replace(/(^|[^\\])%.*$/gm, '$1');

/** Split at a separator that is outside braces, $...$ and environments. */
export function splitTop(s: string, sep: RegExp): { head: string; parts: { match: RegExpExecArray; body: string }[] } {
  const hits: { at: number; end: number; match: RegExpExecArray }[] = [];
  let depth = 0, env = 0;
  for (let i = 0; i < s.length; i++) {
    if (depth === 0 && env === 0) {
      const m = sep.exec(s.slice(i));
      if (m && m.index === 0) { hits.push({ at: i, end: i + m[0].length, match: m }); i += m[0].length - 1; continue; }
    }
    if (s.startsWith('\\begin{', i)) { env++; i += 6; depth++; continue; }
    if (s.startsWith('\\end{', i)) { env--; i += 4; depth++; continue; }
    if (s[i] === '\\') { i++; continue; }
    if (s[i] === '{') depth++;
    if (s[i] === '}') depth--;
  }
  return {
    head: s.slice(0, hits[0]?.at ?? s.length),
    parts: hits.map((h, k) => ({ match: h.match, body: s.slice(h.end, hits[k + 1]?.at ?? s.length) })),
  };
}
