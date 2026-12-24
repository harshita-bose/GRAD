// source/tex + content-src  ->  src/content/generated. Run with `npm run convert`.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { parseAxis, type ChartData } from './tex/pgf.ts';
import { readArg, readOpt, splitTop, stripComments, TexError } from './tex/scan.ts';
import { clean, toMd } from './tex/text.ts';
import { curly, display, formulaMd, partsMd, readMethods, ruleMdx, useMd, type Method } from './method.ts';

const OUT = 'src/content/generated';
const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const CHAPTERS = [
  { id: 'optics', file: '1_optics', order: 1 },
  { id: 'fourier', file: '4_fourier', order: 2 },
  { id: 'waves', file: '2_waves', order: 3 },
  { id: 'em', file: '3_em', order: 4 },
  { id: 'quantum', file: '5_quantum', order: 5 },
];

type Block = { type: 'md'; text: string } | { type: 'figure'; name: string; caption: string };
interface Step { title: string; body: Block[]; marks?: number }
interface Problem {
  id: string; chapter: string; n: number; title: string; origin: 'original' | 'mit' | 'mock'; topic: string; type: 'written' | 'numerical' | 'mcq';
  difficulty: number; section: string; question: Block[]; steps: Step[]; answer: string; idea: string; mistake: string;
  guide?: { intro: string; formula: string; use: string; head: string[]; rows: string[][]; remember: string[] };
  options?: { text: string; why: string; correct: boolean }[]; value?: number; tolerance?: number; unit?: string; source?: Source;
}
/** Credit of an MIT OpenCourseWare question. Shown on the question page. */
interface Source { id: string; course: string; term: string; by: string; ref: string; url: string; home: string; changes: string; solution: 'mit' | 'site' }
type From = 'notes' | 'extra' | 'mit';

const ids: Record<string, Record<string, string>> = json('content-src/ids.json');
const meta: Record<string, { topic: string; difficulty: number; idea: string; mistake: string }> = json('content-src/meta.json');
const figures: Record<string, { component?: string; alt: string; sha?: string }> = json('content-src/figures.json');
const topics: Record<string, { id: string; title: string; section: string }[]> = json('content-src/topics.json');
const demos: Record<string, string> = json('content-src/demos.json');
const courses: Record<string, { course: string; term: string; by: string; slug: string }> = json('content-src/mit/courses.json');
const patches: { file: string; find: string; replace: string }[] = json('content-src/patches.json');

const charts: Record<string, ChartData & { alt: string }> = {};
const problems: Problem[] = [];
const formulas: { id: string; chapter: string; title: string; section: string; body: string }[] = [];
const mistakes: Record<string, string> = {};
const chapters: unknown[] = [];
const lessons: Record<string, string> = {};
let idsChanged = false;

const slug = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-');
const inline = (s: string) => clean(toMd(s, { figure: () => { throw new TexError('No figure allowed here'); } })).replace(/\n+/g, ' ');

/** Registers figures of one file. Every TikZ picture needs an entry in figures.json, and a drawing must match the source it was made from. */
function figureMaker(prefix: string) {
  let c = 0, f = 0;
  return (tikz: string): string => {
    if (tikz[0] === '@') {
      const e = figures[tikz.slice(1)];
      if (!e?.alt || !e.component) throw new TexError(`figures.json has no entry for ${tikz.slice(1)}`);
      return tikz.slice(1);
    }
    const isChart = /\\begin\{(axis|semilogxaxis)\}/.test(tikz);
    const name = isChart ? `${prefix}-chart-${++c}` : `${prefix}-fig-${++f}`;
    const entry = figures[name];
    const sha = createHash('sha256').update(tikz).digest('hex').slice(0, 8);
    if (!entry?.alt) throw new TexError(`figures.json has no entry for ${name} (sha ${sha})`);
    if (isChart) charts[name] = { ...parseAxis(tikz), alt: entry.alt };
    else if (entry.sha !== sha) throw new TexError(`${name} changed in the source (sha ${sha}). Check the drawing, then update figures.json`);
    return name;
  };
}

function blocks(tex: string, fig: (t: string) => string): Block[] {
  const found: Block[] = [];
  const md = clean(toMd(tex, { figure: (t, caption) => { found.push({ type: 'figure', name: fig(t), caption }); return `@@${found.length - 1}@@`; } }));
  return md.split(/@@(\d+)@@/).flatMap((p, i): Block[] => (i % 2 ? [found[+p]] : p.trim() ? [{ type: 'md', text: p.trim() }] : []));
}

function parseMeta(body: string, cmd = 'meta'): [Record<string, string>, string] {
  const m = new RegExp(`^\\s*\\\\${cmd}(?![a-z])`).exec(body);
  if (!m) return [{}, body];
  const [a, n] = readArg(body, m[0].length);
  const { head, parts } = splitTop(a, /^;/);
  return [Object.fromEntries([head, ...parts.map((p) => p.body)].filter((q) => q.trim()).map((q) => [q.slice(0, q.indexOf('=')).trim(), q.slice(q.indexOf('=') + 1).trim()])), body.slice(n)];
}

function parseProblem(env: string, body: string, fig: (t: string) => string) {
  const [m, rest] = parseMeta(body);
  if (env === 'mcq') {
    const { head, parts } = splitTop(rest, /^\\(opt|correct)\b/);
    const options = parts.map(({ match, body: b }) => {
      const [text, n] = readArg(b, 0);
      return { text: inline(text), why: inline(readArg(b, n)[0]), correct: match[1] === 'correct' };
    });
    if (options.length !== 4 || options.filter((o) => o.correct).length !== 1) throw new TexError('An MCQ needs 4 options and exactly one \\correct');
    const right = options.find((o) => o.correct)!;
    return { m, question: blocks(head, fig), options, steps: [{ title: 'Why this is right', body: [{ type: 'md' as const, text: right.why }] }], answer: right.text };
  }
  const at = rest.search(/\\sol\b/);
  if (at < 0) throw new TexError('Problem has no \\sol');
  const { head, parts } = splitTop(rest.slice(at + 4), /^\\(step|ans)\b/);
  if (head.trim()) throw new TexError('Text between \\sol and the first \\step: ' + head.slice(0, 40));
  const steps: Step[] = [];
  let answer = '';
  for (const { match, body: b } of parts) {
    if (match[1] === 'ans') {
      const [a, n] = readArg(b, 0);
      if (answer || b.slice(n).trim()) throw new TexError('Problem has text after \\ans, or two answers');
      answer = inline(a);
      continue;
    }
    const [mk, k] = readOpt(b, 0);
    const [title, n] = readArg(b, k);
    steps.push({ title: inline(title).replace(/\.$/, ''), body: blocks(b.slice(n), fig), ...(mk ? { marks: Number(mk) } : {}) });
  }
  if (!steps.length || !answer) throw new TexError('Problem needs at least one step and an answer');
  return { m, question: blocks(rest.slice(0, at), fig), steps, answer };
}

function problemId(key: string, prefix: string, title: string): string {
  const map = (ids[key] ??= {});
  if (!map[title]) {
    if (process.env.CI) throw new TexError(`"${title}" has no ID in content-src/ids.json. Run npm run convert and commit the file.`);
    const n = Math.max(0, ...Object.values(map).map((v) => Number(v.match(/\d+$/)![0]))) + 1;
    map[title] = `${prefix}${String(n).padStart(2, '0')}`;
    idsChanged = true;
  }
  return map[title];
}

function parseSource(body: string): [Source, string] {
  const [m, rest] = parseMeta(body, 'mit');
  const c = courses[m.course];
  if (!c) throw new TexError(`unknown MIT course "${m.course}"`);
  if (!m.id || !m.ref || !m.file || !m.changes || !['mit', 'site'].includes(m.sol)) throw new TexError('\\mit needs id, ref, file, changes and sol=mit or sol=site');
  const home = `https://ocw.mit.edu/courses/${c.slug}/`;
  return [{ id: m.id, course: `${m.course} ${c.course}`, term: c.term, by: c.by, ref: m.ref, url: `${home}resources/${m.file}/`, home, changes: inline(m.changes), solution: m.sol as 'mit' | 'site' }, rest];
}

/** Puts the explanation from content-src/method on a question. Every question must have one. */
function explain(p: Problem, all: Map<string, Method>): Problem {
  const m = all.get(p.id);
  if (!m) throw new TexError(`${p.id} has no explanation in content-src/method`);
  all.delete(p.id);
  p.steps = m.work.map((w) => ({ title: w.title, ...(w.marks ? { marks: w.marks } : {}), body: display(w.body).split(/\[\[FIG ([\w-]+)\]\]/).flatMap((t, i): Block[] => (i % 2 ? [{ type: 'figure', name: t, caption: '' }] : t.trim() ? [{ type: 'md', text: t.trim() }] : [])) }));
  p.guide = { intro: m.intro, formula: `${formulaMd(m)}\n\n**What each part means**\n\n${partsMd(m)}`, use: useMd(m), head: m.head, rows: m.rows, remember: m.remember };
  if (m.answer) p.answer = m.answer;
  p.answer = curly(p.answer);
  p.mistake = m.caution;
  return p;
}
const leftOver = (all: Map<string, unknown>, where: string) => { if (all.size) throw new TexError(`${where}: no such question or topic: ${[...all.keys()].join(', ')}`); };

function finish(p: Omit<Problem, 'topic' | 'difficulty' | 'idea' | 'mistake'>, m: Record<string, string>): Problem {
  const x = meta[p.id] ?? { topic: m.topic, difficulty: Number(m.difficulty ?? 2), idea: m.idea ? inline(m.idea) : '', mistake: m.mistake ? inline(m.mistake) : '' };
  if (!x) throw new TexError(`meta.json has no entry for ${p.id}`);
  if (!topics[p.chapter]?.some((t) => t.id === x.topic)) throw new TexError(`${p.id}: unknown topic "${x.topic}"`);
  if (p.type !== 'mcq' && p.origin !== 'mock' && (!x.idea || !x.mistake)) throw new TexError(`${p.id} needs an idea and a common mistake`);
  return { ...p, ...x };
}

function lesson(ch: (typeof CHAPTERS)[number], tex: string, from: From) {
  let section = '';
  const fig = figureMaker(from === 'notes' ? ch.id : `${ch.id}-${from}`);
  const md = toMd(tex, {
    section: (t) => { section = slug(t); },
    figure: (t, caption) => `<Figure name="${fig(t)}" caption={${JSON.stringify(caption)}} />`,
    keybox: (title, body) => {
      const id = `${ch.id}-f-${slug(title)}`;
      const text = clean(toMd(body, { figure: () => { throw new TexError('No figure in a keybox'); } }));
      formulas.push({ id, chapter: ch.id, title, section, body: text });
      return `<FormulaBox id="${id}" title={${JSON.stringify(title)}}>\n\n${text}\n\n</FormulaBox>`;
    },
    warn: (body) => { mistakes[ch.id] = clean(toMd(body, { figure: () => '' })); return `<!--warn-->`; },
    problem: (env, rawTitle, body) => {
      const title = inline(rawTitle);
      const id = problemId(from === 'notes' ? ch.id : `${ch.id}-${from}`, `${ch.id}-${{ notes: '', extra: 'x', mit: 'm' }[from]}`, rawTitle);
      try {
        const [source, rest] = from === 'mit' ? parseSource(body) : [undefined, body];
        const { m, ...q } = parseProblem(env, rest, fig);
        const p = finish({ id, chapter: ch.id, n: 0, title, origin: source ? 'mit' : 'original', ...(source ? { source } : {}), type: env === 'mcq' ? 'mcq' : m.value ? 'numerical' : 'written', section: '', ...q,
          ...(m.value ? { value: Number(m.value), tolerance: Number(m.tol ?? 0.02), unit: m.unit ?? '' } : {}) }, m);
        p.section = topics[ch.id].find((t) => t.id === p.topic)!.section;
        problems.push(p);
      } catch (e) { throw new TexError(`${id} (${title}): ${(e as Error).message}`); }
      return demos[id] ? `<Demo name="${demos[id]}" />` : '';
    },
  });
  return clean(md);
}

/** Splits a lesson at its "##" headings and at every heading that starts a topic. */
function sections(md: string, starts: Set<string>) {
  const out: { slug: string; text: string }[] = [{ slug: '', text: '' }];
  for (const line of md.split('\n')) {
    const h = /^(##|###) (.+)$/.exec(line);
    if (h && (h[1] === '##' || starts.has(slug(h[2])))) out.push({ slug: slug(h[2]), text: line + '\n' });
    else out.at(-1)!.text += line + '\n';
  }
  return out;
}

/** Builds a lesson: the headings, formula boxes, figures and demos of the site, with the tutor-style theory and the questions of each topic. */
function assemble(ch: string, main: string, theoryTex: string): string {
  const list = topics[ch], rules = readMethods(`content-src/method/theory-${ch}.txt`).topics;
  const segs = sections(main, new Set(list.map((t) => t.section)));
  const fig = figureMaker(`${ch}-theory`), tag = /<Figure name="([^"]+)"[^\n]*\/>/g;
  const old = theoryTex.trim() ? splitTop(theoryTex, /^\\topic\b/).parts.map(({ body }) => { const [id, n] = readArg(body, 0); return { id, md: clean(toMd(body.slice(n), { figure: (x, caption) => `<Figure name="${fig(x)}" caption={${JSON.stringify(caption)}} />` })) }; }) : [];
  const figs = new Map<string, string>(), used = new Set<string>();
  for (const t of [main, ...old.map((o) => o.md)]) for (const f of t.matchAll(tag)) figs.set(f[1], f[0]);
  const figure = (name: string) => { const f = figs.get(name); if (!f) throw new TexError(`theory-${ch}: no figure "${name}"`); used.add(name); return f; };
  let last = segs[0], n = 0;
  const all = [...list.map((t) => ({ key: t.id, at: t.section, t })), ...[...rules.keys()].filter((k) => k[0] === '@').map((k) => ({ key: k, at: k.slice(1), t: undefined }))];
  const text = new Map<string, string>();
  for (const { key, t } of all) { const r = rules.get(key); if (!r?.length) throw new TexError(`theory-${ch}: topic "${key}" has no theory`); text.set(key, r.map((m) => ruleMdx(m, figure)).join('\n\n')); rules.delete(key); void t; }
  leftOver(rules, `theory-${ch}`);
  for (const { key, at, t } of all) {
    let seg = segs.find((s) => s.slug === at);
    if (!seg && t && slug(t.title) === at) { seg = { slug: at, text: `## ${t.title}\n` }; segs.splice(segs.indexOf(last) + 1, 0, seg); }
    if (!seg) throw new TexError(`theory: no section "${at}"`);
    const keep = (re: RegExp) => (seg!.text.match(re) ?? []);
    const mine = [seg.text, ...old.filter((o) => o.id === (t?.id ?? at)).map((o) => o.md)].join('\n');
    const boxes = keep(/<FormulaBox[\s\S]*?<\/FormulaBox>/g), tables = keep(/<Table>[\s\S]*?<\/Table>/g), shown = [...mine.matchAll(tag)].filter((f) => !used.has(f[1])).map((f) => f[0]);
    const extra = [...boxes, ...tables, ...shown, ...keep(/<Demo [^\n]*\/>/g)];
    seg.text = [seg.text.trim().split('\n')[0].replace(/^###/, '##'), text.get(key)!, ...(extra.length ? ['### Quick revision', ...extra] : [])].join('\n\n') + '\n';
    if (!t) continue;
    last = seg;
    const rank = (p: Problem) => (p.origin === 'mit' ? 2 : p.id.includes('-x') ? 1 : 0);
    const own = problems.filter((p) => p.chapter === ch && p.topic === t.id).sort((a, b) => rank(a) - rank(b));
    own.forEach((p) => { p.n = ++n; });
    seg.text += `\n<Questions title={${JSON.stringify(t.title)}} ids={${JSON.stringify(own.map((p) => p.id))}} />\n`;
  }
  return segs.map((s) => s.text).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function readSource(path: string) {
  let s = readFileSync(path, 'utf8');
  for (const p of patches.filter((q) => path.endsWith(q.file))) {
    if (!s.includes(p.find)) throw new TexError(`Patch text not found in ${path}: ${p.find}`);
    s = s.replace(p.find, p.replace);
  }
  return stripComments(s);
}

function main() {
  for (const ch of CHAPTERS) {
    try {
      const tex = readSource(`source/tex/${ch.file}.tex`);
      const t = tex.indexOf('\\maketop');
      const [, a] = readArg(tex, t + 8);
      const [summary, b] = readArg(tex, a);
      const title = readArg(tex, tex.indexOf('\\booktitle}') + 11)[0];
      const main = lesson(ch, tex.slice(b, tex.indexOf('\\end{document}')), 'notes');
      for (const from of ['extra', 'mit'] as const) if (lesson(ch, readSource(`content-src/${from}/${ch.id}.tex`), from).trim()) throw new TexError(`${from}/${ch.id}.tex has text outside a question`);
      const why = readMethods(`content-src/method/${ch.id}.txt`).questions;
      problems.filter((p) => p.chapter === ch.id).forEach((p) => explain(p, why));
      leftOver(why, `${ch.id}.txt`);
      if (!main.includes('<!--warn-->')) throw new TexError('No list of common mistakes');
      lessons[ch.id] = assemble(ch.id, main.replace('<!--warn-->', ''), readSource(`content-src/theory/${ch.id}.tex`)) + (`\n\n## Common mistakes\n\n<Mistakes>\n\n${mistakes[ch.id]}\n\n</Mistakes>`);
      chapters.push({ id: ch.id, order: ch.order, title, summary: inline(summary), topics: topics[ch.id] });
    } catch (e) { throw new TexError(`${ch.id}: ${(e as Error).message}`); }
  }

  const mocks = [1, 2].flatMap((n) => {
    const path = `content-src/mocks/mock-${n}.tex`;
    if (!existsSync(path)) return [];
    const fig = figureMaker(`mock-${n}`), why = readMethods(`content-src/method/mock-${n}.txt`).questions;
    const mcqs: Problem[] = [], written: (Problem & { marks: number })[] = [];
    const left = toMd(readSource(path), {
      figure: () => { throw new TexError('Figures belong inside a question'); },
      problem: (env, title, body) => {
        const mcq = env === 'mcq';
        const id = mcq ? `mock-${n}-q${mcqs.length + 1}` : `mock-${n}-p${written.length + 2}`;
        try {
          const { m, ...q } = parseProblem(env, body, fig);
          const p = finish({ id, chapter: m.chapter, n: mcq ? mcqs.length + 1 : written.length + 2, title: inline(title), origin: 'mock', type: mcq ? 'mcq' : 'written', section: '', ...q }, m);
          p.section = topics[p.chapter].find((t) => t.id === p.topic)!.section;
          explain(p, why);
          if (mcq) mcqs.push(p);
          else {
            const marks = p.steps.reduce((s, x) => s + (x.marks ?? NaN), 0);
            if (marks !== 10) throw new TexError(`step marks add up to ${marks}, not 10`);
            written.push({ ...p, marks });
          }
        } catch (e) { throw new TexError(`${id} (${title}): ${(e as Error).message}`); }
        return '';
      },
    });
    leftOver(why, `mock-${n}.txt`);
    if (left.trim()) throw new TexError(`mock-${n}: stray text ${left.trim().slice(0, 60)}`);
    return [{ id: `mock-${n}`, n, minutes: 90, mcqs, written }];
  });

  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(`${OUT}/lessons`, { recursive: true });
  const write = (name: string, data: unknown) => writeFileSync(`${OUT}/${name}.json`, JSON.stringify(data, null, 1));
  write('chapters', chapters);
  problems.sort((a, b) => CHAPTERS.findIndex((c) => c.id === a.chapter) - CHAPTERS.findIndex((c) => c.id === b.chapter) || a.n - b.n);
  write('problems', problems);
  write('formulas', formulas);
  write('mistakes', mistakes);
  write('charts', charts);
  write('mocks', mocks);
  for (const [id, md] of Object.entries(lessons)) writeFileSync(`${OUT}/lessons/${id}.mdx`, md + '\n');
  if (idsChanged) writeFileSync('content-src/ids.json', JSON.stringify(ids, null, 2) + '\n');
  const count = (o: string) => problems.filter((p) => p.origin === o).length;
  console.log(`convert: ${count('original')} original questions, ${count('mit')} from MIT OpenCourseWare, ${formulas.length} formula boxes, ${Object.keys(charts).length} charts, ${mocks.length} mocks`);
}

try { main(); } catch (e) {
  if (!(e instanceof TexError)) throw e;
  console.error('convert failed: ' + e.message);
  process.exit(1);
}
