// content-src/method/*.txt -> explanations in one fixed style:
// boxed formula, what each part means, how to use it, worked example, small table, what to remember, one caution.
import { existsSync, readFileSync } from 'node:fs';
import { TexError } from './tex/scan.ts';

export interface Method {
  title: string; intro: string; formula: string[]; parts: [string, string][]; use: string[]; example: string;
  work: { title: string; body: string; marks?: number }[]; head: string[]; rows: string[][]; answer: string; remember: string[]; caution: string; figs: string[]; story: string; ask: string; hint: string; reply: string;
}
const blank = (title: string): Method => ({ title, intro: '', formula: [], parts: [], use: [], example: '', work: [], head: ['Quantity', 'Value'], rows: [], answer: '', remember: [], caution: '', figs: [], story: '', ask: '', hint: '', reply: '' });

/** Straight apostrophes become curly ones, but only outside maths, where they mean a prime. */
export const curly = (s: string) => s.split(/(\$\$[^$]*\$\$|\$[^$]*\$)/).map((p, i) => (i % 2 ? p : p.replace(/'/g, '’'))).join('');
/** Cuts maths at a pattern, but not inside braces, brackets of \left..\right or environments. */
function cut(m: string, at: RegExp): string[] {
  const out = ['']; let depth = 0;
  for (let i = 0; i < m.length; ) {
    const rest = m.slice(i), hit = depth === 0 && at.exec(rest);
    if (hit) { out.push(hit[1] ? hit[1] + ' ' : ''); i += hit[0].length; continue; }
    const c = /^\\(left|right|begin|end)(?![a-zA-Z])/.exec(rest);
    if (c) { depth += c[1] === 'left' || c[1] === 'begin' ? 1 : -1; out[out.length - 1] += c[0]; i += c[0].length; continue; }
    if (rest[0] === '\\') { out[out.length - 1] += rest.slice(0, 2); i += 2; continue; }
    if (rest[0] === '{') depth++; else if (rest[0] === '}') depth--;
    out[out.length - 1] += rest[0]; i++;
  }
  return out.map((x) => x.trim()).filter(Boolean);
}
const rows = (r: string[]) => (r.length < 2 ? r[0] : `\\begin{array}{l}${r.map((x) => `\\displaystyle ${x}`).join('\\\\[9pt]')}\\end{array}`);
/** Rough width in letters: a fraction counts as its longer half, commands count as one letter. */
const width = (m: string): number => {
  let s = m, k = '';
  while (k !== s) { k = s; s = s.replace(/\\(?:d|t)?frac\{([^{}]*)\}\{([^{}]*)\}/g, (_, a: string, b: string) => (width(a) > width(b) ? a : b)).replace(/([\^_])\{([^{}]*)\}/g, (_, _t, a: string) => a.slice(0, Math.ceil(a.length * 0.7))).replace(/\\(?:sqrt|U|text|mathbf|mathrm|mathcal|dd|pd|dv)?\{([^{}]*)\}/g, '$1'); }
  return s.replace(/\\(qquad|quad)/g, '###').replace(/\\[a-zA-Z]+/g, 'x').replace(/[\\{}\s&]/g, '').length;
};
/** Puts a long equation on several lines, so that it fits on a phone. */
function fit(m: string): string {
  if (width(m) < 27) return m;
  const parts = cut(m, /^,?\s*\\qquad|^\\ (\\Rightarrow)\\ /).flatMap((p) => {
    if (width(p) < 27) return [p];
    const e = cut(p, /^(=)/);
    const out = [e[0]];
    for (const x of e.slice(1)) { if (width(out.at(-1)!) < 5 || width(out.at(-1)!) + width(x) < 29) out[out.length - 1] += x; else out.push('\\quad ' + x); }
    return out;
  });
  return rows(parts);
}
/** $$...$$ inside a line becomes a display equation. */
export const display = (s: string) => s.replace(/\s*\$\$([^$]+)\$\$\s*/g, (_, m: string) => `\n\n$$\n${fit(m.trim())}\n$$\n\n`).trim();

/** Cuts a table row at | but not inside maths. */
function cells(s: string): string[] {
  const out = [''];
  let maths = false;
  for (const c of s) { if (c === '$') maths = !maths; if (c === '|' && !maths) out.push(''); else out[out.length - 1] += c; }
  return out.map((c) => c.trim());
}

function add(m: Method, tag: string, v: string, at: string) {
  const pair = () => { const c = cells(v); if (c.length < 2) throw new TexError(`${at}: "${tag}" needs two parts`); return c; };
  if (tag === 'I') m.intro = v;
  else if (tag === 'F') m.formula.push(v);
  else if (tag === 'P') { const c = pair(); m.parts.push([c[0], c.slice(1).join(' ')]); }
  else if (tag === 'U') m.use.push(v);
  else if (tag === 'E') m.example = v;
  else if (tag.startsWith('W')) { const k = v.indexOf('::'); if (k < 0) throw new TexError(`${at}: a step needs "title :: text"`); m.work.push({ title: v.slice(0, k).trim(), body: v.slice(k + 2).trim(), ...(tag[1] ? { marks: Number(tag.slice(2, -1)) } : {}) }); }
  else if (tag === 'H') m.head = pair();
  else if (tag === 'T') m.rows.push(pair());
  else if (tag === 'A') m.answer = v;
  else if (tag === 'R') m.remember.push(v);
  else if (tag === 'C') m.caution = v;
  else if (tag === 'G') m.figs.push(v);
  else if (tag === 'S') m.story = v;
  else if (tag === 'Q') m.ask = v;
  else if (tag === 'N') m.hint = v;
  else if (tag === 'K') m.reply = v;
  else throw new TexError(`${at}: unknown tag ${tag}`);
}

export function readMethods(path: string) {
  const questions = new Map<string, Method>(), topics = new Map<string, Method[]>();
  if (!existsSync(path)) return { questions, topics };
  let cur: Method | undefined, topic = '';
  readFileSync(path, 'utf8').split('\n').forEach((raw, i) => {
    const line = raw.trim(), at = `${path}:${i + 1}`;
    if (!line || line.startsWith('//')) return;
    let m: RegExpExecArray | null;
    if ((m = /^=== (\S+)$/.exec(line))) { if (questions.has(m[1])) throw new TexError(`${at}: ${m[1]} appears twice`); cur = blank(''); questions.set(m[1], cur); return; }
    if ((m = /^## (\S+)$/.exec(line))) { topic = m[1]; topics.set(topic, []); cur = undefined; return; }
    if ((m = /^--- (.+)$/.exec(line))) { if (!topic) throw new TexError(`${at}: a rule needs a topic`); cur = blank(curly(m[1])); topics.get(topic)!.push(cur); return; }
    if (!(m = /^(W\[\d+\]|[A-Z]):\s*(.+)$/.exec(line)) || !cur) throw new TexError(`${at}: cannot read "${line.slice(0, 50)}"`);
    add(cur, m[1], m[1] === 'F' || (m[1] === 'A' && !m[2].includes('$')) ? m[2] : curly(m[2]), at); // F and A are bare maths
  });
  const check = (m: Method, name: string, theory: boolean) => {
    const missing = [!m.intro && 'big picture', !m.formula.length && 'formula', !m.parts.length && 'parts', !m.work.length && 'steps', m.rows.length < 2 && 'table', !m.caution && 'caution',
      ...(theory ? [!m.story && 'one-line story', !m.example && 'example', !m.answer && 'answer', !(m.ask && m.hint && m.reply) && 'now you try'] : [m.use.length < 2 && 'how to use', !m.remember.length && 'what to remember'])].filter(Boolean);
    if (missing.length) throw new TexError(`${path} ${name}: missing ${missing.join(', ')}`);
  };
  questions.forEach((m, id) => check(m, id, false));
  topics.forEach((l, id) => l.forEach((m) => check(m, `${id} / ${m.title}`, true)));
  return { questions, topics };
}

export const formulaMd = (m: Method) => m.formula.map((f) => `$$\n\\boxed{\\displaystyle\\;${rows(cut(f, /^,\s*\\q?quad|^\\q?quad(\\Rightarrow|\\text\{for\})\\q?quad/))}\\;}\n$$`).join('\n\n');
export const partsMd = (m: Method) => m.parts.map(([a, b]) => `- ${a}: ${b}`).join('\n');
export const useMd = (m: Method) => m.use.map((u, i) => `${i + 1}. ${u}`).join('\n');

/** A theory topic as MDX: big picture, formula, steps, what-if table, common mistake, now you try. */
export function ruleMdx(m: Method, figure: (name: string) => string): string {
  const row = (r: string[], t: string) => `<tr>${r.map((c) => `<${t}>${c}</${t}>`).join('')}</tr>`;
  return [
    `### ${m.title}`,
    '#### Big picture', m.intro, `**In one line:** ${m.story}`, ...m.figs.map(figure),
    '#### The formula', formulaMd(m), partsMd(m),
    m.remember.length ? `**Good to know**\n\n${m.remember.map((r) => `- ${r}`).join('\n')}` : '',
    '#### Solve it step by step', `**Example.** ${m.example}`,
    m.work.map((w, i) => `**Step ${i + 1}: ${w.title}.**${w.body.startsWith('$$') ? '\n\n' : ' '}${display(w.body)}`.replace(/([:?!])\.\*\*/, '$1**')).join('\n\n'),
    `$$\n\\boxed{\\displaystyle\\;${m.answer}\\;}\n$$`,
    '#### What if the interviewer changes something?',
    `<Table>\n<thead>${row(['Change', 'What happens and why'], 'th')}</thead>\n<tbody>\n${m.rows.map((r) => row(r, 'td')).join('\n')}\n</tbody>\n</Table>`,
    `<Note kind="caution">\n\n${m.caution}\n\n</Note>`,
    `<Note kind="try">\n\n${m.ask}\n\n<details>\n<summary>Hint</summary>\n\n${m.hint}\n\n</details>\n\n<details>\n<summary>I have my answer. Check it</summary>\n\n${m.reply}\n\n</details>\n\n</Note>`,
  ].filter(Boolean).join('\n\n');
}
