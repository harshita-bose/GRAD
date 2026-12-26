import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
const load = (n: string) => JSON.parse(readFileSync(`src/content/generated/${n}.json`, 'utf8'));
const problems = load('problems'), chapters = load('chapters'), mocks = load('mocks');
const all = [...problems, ...mocks.flatMap((m: any) => [...m.mcqs, ...m.written])];

test('all 68 problems of the notes are there, and the others', () => {
  const n = (c: string, o: string) => problems.filter((p: any) => p.chapter === c && new RegExp(`^${c}-${o}\\d+$`).test(p.id)).length;
  expect(Object.fromEntries(chapters.map((c: any) => [c.id, n(c.id, '')]))).toEqual({ optics: 15, fourier: 12, waves: 13, em: 13, quantum: 15 });
  expect(Object.fromEntries(chapters.map((c: any) => [c.id, n(c.id, 'x')]))).toEqual({ optics: 8, fourier: 8, waves: 8, em: 8, quantum: 8 });
  expect(Object.fromEntries(chapters.map((c: any) => [c.id, n(c.id, 'm')]))).toEqual({ optics: 8, fourier: 7, waves: 6, em: 7, quantum: 6 });
});
test('every MIT question has its credit, and only these', () => {
  for (const p of all) {
    expect(p.origin === 'mit', p.id).toBe(/-m\d+$/.test(p.id)); expect(Boolean(p.source), p.id).toBe(p.origin === 'mit');
    if (p.source) { for (const k of ['by', 'course', 'term', 'ref', 'changes']) expect(p.source[k], `${p.id} ${k}`).toBeTruthy(); expect(p.source.url, p.id).toMatch(/^https:\/\/ocw\.mit\.edu\/courses\/[a-z0-9-]+\/resources\/[a-z0-9_]+\/$/); }
  }
});
test('every topic has a detailed theory and its questions right after it', () => {
  for (const c of chapters) {
    const l = readFileSync(`src/content/generated/lessons/${c.id}.mdx`, 'utf8').split(/<Questions /);
    expect(l.length - 1, c.id).toBe(c.topics.length);
    for (let i = 0; i < c.topics.length; i++) { expect(l[i].split(/\s+/).length, `${c.id} ${c.topics[i].id}`).toBeGreaterThan(250); expect(l[i].match(/^### /gm)?.length ?? 0, `${c.id} ${c.topics[i].id}`).toBeGreaterThan(0); }
  }
});
test('every question is explained in the same order', () => {
  for (const p of all) {
    expect(p.guide.intro, p.id).toBeTruthy(); expect(p.guide.formula, p.id).toContain('\\boxed'); expect(p.guide.formula, p.id).toContain('What each part means');
    expect(p.guide.rows.length, p.id).toBeGreaterThan(1); expect(p.guide.remember.length, p.id).toBeGreaterThan(0); expect(p.mistake, p.id).toBeTruthy();
  }
});
test('every theory rule has all parts of the tutor style', () => {
  for (const c of chapters) for (const r of readFileSync(`src/content/generated/lessons/${c.id}.mdx`, 'utf8').split(/^#### Big picture$/m).slice(1))
    for (const part of ['In one line:', '#### The formula', '\\boxed', '**Step 1:', '#### What if the interviewer changes something?', 'kind="caution"', 'kind="try"', '<summary>Hint</summary>']) expect(r, c.id).toContain(part);
});
test('every question has steps, an answer and a topic that exists', () => {
  expect(new Set(all.map((p: any) => p.id)).size).toBe(all.length);
  for (const p of all) {
    expect(p.answer, p.id).toBeTruthy();
    if (p.type !== 'mcq') expect(p.steps.length, p.id).toBeGreaterThan(0);
    expect(chapters.find((c: any) => c.id === p.chapter).topics.some((t: any) => t.id === p.topic), p.id).toBe(true);
  }
});
test('multiple-choice questions have 4 options, 1 right one and 4 reasons', () => {
  for (const p of all.filter((x: any) => x.type === 'mcq')) {
    expect(p.options.length, p.id).toBe(4);
    expect(p.options.filter((o: any) => o.correct).length, p.id).toBe(1);
    expect(p.options.every((o: any) => o.why && o.text), p.id).toBe(true);
    expect(new Set(p.options.map((o: any) => o.text)).size, p.id).toBe(4);
  }
});
test('the right option is not always at the same place', () => {
  for (const m of mocks) { const k = [0, 0, 0, 0]; m.mcqs.forEach((q: any) => k[q.options.findIndex((o: any) => o.correct)]++); expect(Math.max(...k)).toBeLessThanOrEqual(4); expect(Math.min(...k)).toBeGreaterThan(0); }
});
test('mock tests follow the plan', () => {
  expect(mocks.length).toBe(2);
  for (const m of mocks) {
    expect(m.mcqs.length).toBe(10); expect(m.written.length).toBe(12);
    const n = (c: string) => m.written.filter((p: any) => p.chapter === c).length;
    expect([n('optics'), n('em'), n('fourier'), n('waves'), n('quantum')]).toEqual([5, 2, 2, 1, 2]);
    for (const p of m.written) expect(p.steps.reduce((a: number, s: any) => a + s.marks, 0), p.id).toBe(10);
  }
});
test('no question is called a past or official one, and no source reference is left', () => {
  const files = readdirSync('src/content/generated/lessons').map((f) => readFileSync('src/content/generated/lessons/' + f, 'utf8'));
  for (const t of [JSON.stringify(all), ...files]) expect(t).not.toMatch(/past (paper|question|exam)|official (question|exam)|\bPDF \d|undefined/i);
  expect(JSON.stringify(all)).not.toContain('NaN');
});
