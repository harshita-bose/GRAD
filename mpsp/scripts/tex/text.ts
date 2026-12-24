// LaTeX text mode -> Markdown with $maths$. Unknown commands are an error, so nothing is lost silently.
import { readArg, readEnv, readOpt, splitTop, TexError } from './scan.ts';

export interface Hooks {
  figure(tikz: string, caption: string): string;
  keybox?(title: string, body: string): string;
  warn?(body: string): string;
  problem?(env: string, title: string, body: string): string;
  section?(title: string, level: number): void;
}

const ACCENT: Record<string, string> = { '"o': 'ö', '"u': 'ü', '"a': 'ä', '^o': 'ô', '`e': 'è', "'e": 'é' };
const DROP = new Set(['small', 'noindent', 'medskip', 'smallskip', 'bigskip', 'par', 'raggedright', 'centering']);
const esc = (c: string) => (c === '<' ? '&lt;' : c === '{' ? '&#123;' : c === '}' ? '&#125;' : '*_#`'.includes(c) ? '\\' + c : c);
const tidy = (m: string) => m.replace(/\s+/g, ' ').trim();

export function toMd(s: string, h: Hooks): string {
  let out = '';
  for (let i = 0; i < s.length; ) {
    const c = s[i];
    if (c === '$') {
      let j = i + 1;
      while (j < s.length && s[j] !== '$') j += s[j] === '\\' ? 2 : 1;
      if (j >= s.length) throw new TexError('Unclosed $ near: ' + s.slice(i, i + 50));
      out += `$${tidy(s.slice(i + 1, j))}$`;
      i = j + 1; continue;
    }
    if (c === '{') { const [g, n] = readArg(s, i); out += toMd(g, h); i = n; continue; }
    if (c === '}') throw new TexError('Unexpected } near: ' + s.slice(Math.max(0, i - 40), i + 10));
    if (c === '~') { out += '\u00a0'; i++; continue; }
    if (s.startsWith('---', i)) { out += '\u2014'; i += 3; continue; }
    if (s.startsWith('--', i)) { out += '\u2013'; i += 2; continue; }
    if (s.startsWith('``', i)) { out += '\u201c'; i += 2; continue; }
    if (s.startsWith("''", i)) { out += '\u201d'; i += 2; continue; }
    if (c === "'") { out += '\u2019'; i++; continue; }
    if (c !== '\\') { out += esc(c); i++; continue; }

    if (s.startsWith('\\[', i)) {
      const j = s.indexOf('\\]', i);
      if (j < 0) throw new TexError('Unclosed \\[');
      out += `\n\n$$\n${tidy(s.slice(i + 2, j))}\n$$\n\n`;
      i = j + 2; continue;
    }
    if (s.startsWith('\\\\', i)) { out += '\n\n'; i = readOpt(s, i + 2)[1]; continue; }
    const acc = ACCENT[s.slice(i + 1, i + 3)];
    if (acc) { out += acc; i += 3; continue; }
    if (' \n'.includes(s[i + 1])) { out += ' '; i += 2; continue; }
    if (s[i + 1] === ',') { out += '\u202f'; i += 2; continue; }
    if ('%&#_{}$'.includes(s[i + 1])) { out += '{}'.includes(s[i + 1]) ? esc(s[i + 1]) : '#_$'.includes(s[i + 1]) ? '\\' + s[i + 1] : s[i + 1]; i += 2; continue; }

    const m = /^\\([a-zA-Z]+)\*?\s*/.exec(s.slice(i));
    if (!m) throw new TexError('Unknown command near: ' + s.slice(i, i + 40));
    const cmd = m[1];
    i += m[0].length;
    if (cmd === 'begin') {
      const [env, a] = readArg(s, i);
      if (env === 'keybox' || env === 'prob' || env === 'mcq') {
        const [title, b] = readArg(s, a);
        const [body, n] = readEnv(s, b, env);
        const fn = env === 'keybox' ? h.keybox && (() => h.keybox!(toMd(title, h), body)) : h.problem && (() => h.problem!(env, title, body));
        if (!fn) throw new TexError(`${env} is not allowed here`);
        out += `\n\n${fn()}\n\n`; i = n; continue;
      }
      const [body, n] = readEnv(s, a, env);
      i = n;
      out += '\n\n' + environment(env, body, h) + '\n\n';
      continue;
    }
    if (cmd === 'textbf' || cmd === 'emph') {
      const [g, n] = readArg(s, i), q = cmd === 'emph' ? '*' : '**';
      const inner = toMd(g, h).trim();
      out += q + inner + q; i = n;
      if (/^\S/.test(s.slice(i)) && /[.:!?$)]$/.test(inner) && /^\w/.test(s.slice(i))) out += ' ';
      continue;
    }
    // \fig{Name}{caption}: a drawing made for this site, listed in figures.json
    if (cmd === 'fig') { const [name, a] = readArg(s, i), [cap, n] = readArg(s, a); out += `\n\n${h.figure('@' + name, clean(toMd(cap, h)))}\n\n`; i = n; continue; }
    if (cmd === 'renewcommand') { i = readArg(s, readArg(s, i)[1])[1]; continue; }
    if (cmd === 'section' || cmd === 'subsection') { const [g, n] = readArg(s, i); h.section?.(toMd(g, h), cmd === 'section' ? 2 : 3); out += `\n\n${cmd === 'section' ? '##' : '###'} ${toMd(g, h)}\n\n`; i = n; continue; }
    if (cmd === 'quad' || cmd === 'qquad') { out += '\u2003'; continue; }
    if (cmd === 'dots') { out += '\u2026 '; continue; }
    if (cmd === 'par') { out += '\n\n'; continue; }
    if (DROP.has(cmd)) continue;
    throw new TexError(`Unknown command \\${cmd}`);
  }
  return out;
}

function environment(env: string, body: string, h: Hooks): string {
  if (env === 'itemize' || env === 'enumerate') {
    const { head, parts } = splitTop(body, /^\\item\b\s*/);
    if (head.trim()) throw new TexError('Text before the first \\item');
    return parts.map((p, k) => {
      const mark = env === 'itemize' ? '- ' : `${k + 1}. `;
      return mark + clean(toMd(p.body, h)).replace(/\n(?=.)/g, '\n' + ' '.repeat(mark.length));
    }).join('\n');
  }
  if (env === 'warn') { if (!h.warn) throw new TexError('warn is not allowed here'); return h.warn(body); }
  if (env === 'center') {
    const f = /\\begin\{(tikzpicture|circuitikz)\}/.exec(body);
    if (!f) return toMd(body, h);
    const [, end] = readEnv(body, f.index + f[0].length, f[1]);
    if (body.slice(0, f.index).trim()) throw new TexError('Text before a figure');
    return h.figure(body.slice(f.index, end), clean(toMd(body.slice(end).replace(/^\s*\\\\/, ''), h)));
  }
  if (env === 'tabular') return table(body, h);
  throw new TexError(`Unknown environment ${env}`);
}

function table(body: string, h: Hooks): string {
  body = body.slice(readArg(body, 0)[1]).replace(/\\(toprule|midrule|bottomrule)/g, '');
  const { head, parts } = splitTop(body, /^\\\\/);
  const rows = [head, ...parts.map((p) => p.body)].filter((r) => r.trim())
    .map((r) => { const q = splitTop(r, /^&/); return [q.head, ...q.parts.map((p) => p.body)].map((c) => clean(toMd(c, h))); });
  const row = (r: string[], t: string) => `<tr>${r.map((c) => `<${t}>${c}</${t}>`).join('')}</tr>`;
  return `<Table>\n<thead>${row(rows[0], 'th')}</thead>\n<tbody>\n${rows.slice(1).map((r) => row(r, 'td')).join('\n')}\n</tbody>\n</Table>`;
}

/** Collapse spaces and blank lines. Keeps list indentation. */
export const clean = (s: string) =>
  s.split('\n').map((l) => l.replace(/([^ ]) {2,}/g, '$1 ').trimEnd()).map((l) => (/^ +([-\d]|\$|[^ ])/.test(l) && !/^ {2,}/.test(l) ? l.trimStart() : l))
    .join('\n').replace(/\n{3,}/g, '\n\n').trim();
