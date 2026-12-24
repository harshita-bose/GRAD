import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const gen = 'src/content/generated';
const block = z.discriminatedUnion('type', [
  z.object({ type: z.literal('md'), text: z.string().min(1) }),
  z.object({ type: z.literal('figure'), name: z.string(), caption: z.string() }),
]);
const problem = z.object({
  id: z.string().regex(/^(mock-\d-[pq]\d+|[a-z]+-[xm]?\d\d)$/), chapter: z.string(), n: z.number(), title: z.string(),
  origin: z.enum(['original', 'mit', 'mock']), topic: z.string(), type: z.enum(['written', 'numerical', 'mcq']),
  difficulty: z.number().int().min(1).max(3), section: z.string().min(1),
  question: z.array(block).min(1),
  steps: z.array(z.object({ title: z.string(), body: z.array(block), marks: z.number().optional() })).min(1),
  answer: z.string().min(1), idea: z.string(), mistake: z.string(),
  guide: z.object({ intro: z.string().min(1), formula: z.string().min(1), use: z.string().min(1), head: z.array(z.string()), rows: z.array(z.array(z.string())), remember: z.array(z.string()).min(1) }),
  options: z.array(z.object({ text: z.string(), why: z.string().min(1), correct: z.boolean() })).length(4).optional(),
  value: z.number().optional(), tolerance: z.number().optional(), unit: z.string().optional(),
  marks: z.number().optional(),
  source: z.object({ id: z.string(), course: z.string(), term: z.string(), by: z.string(), ref: z.string(), url: z.url(), home: z.url(), changes: z.string().min(1), solution: z.enum(['mit', 'site']) }).optional(),
}).refine((p) => (p.origin === 'mit') === !!p.source, 'An MIT question needs its credit, and only an MIT question has one');
const topic = z.object({ id: z.string(), title: z.string(), section: z.string() });

export const collections = {
  chapters: defineCollection({ loader: file(`${gen}/chapters.json`), schema: z.object({ order: z.number(), title: z.string(), summary: z.string(), topics: z.array(topic) }) }),
  problems: defineCollection({ loader: file(`${gen}/problems.json`), schema: problem }),
  formulas: defineCollection({ loader: file(`${gen}/formulas.json`), schema: z.object({ chapter: z.string(), title: z.string(), section: z.string(), body: z.string() }) }),
  mocks: defineCollection({ loader: file(`${gen}/mocks.json`), schema: z.object({ n: z.number(), minutes: z.number(), mcqs: z.array(problem).length(10), written: z.array(problem).length(12) }) }),
  lessons: defineCollection({ loader: glob({ base: `./${gen}/lessons`, pattern: '*.mdx' }), schema: z.object({}) }),
};
export type Block = z.infer<typeof block>;
export type Problem = z.infer<typeof problem>;
