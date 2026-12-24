import { expect, test } from 'vitest';
import { calculate } from '../src/lib/calc';
import { applyFilter, empty, parseProgress, readFilter, statusOf, writeFilter, type IndexItem } from '../src/lib/store';

test('calculator', () => {
  const c = (s: string, deg = false) => calculate(s, deg);
  expect(c('2+3*4')).toBe(14); expect(c('-2^2')).toBe(-4); expect(c('2^3^2')).toBe(512); expect(c('2^-1')).toBe(0.5);
  expect(c('sin(30)', true)).toBeCloseTo(0.5); expect(c('asin(1)', true)).toBeCloseTo(90); expect(c('2π')).toBeCloseTo(2 * Math.PI);
  expect(c('1.6E-19×2')).toBeCloseTo(3.2e-19, 30); expect(c('√(16)÷2−1')).toBe(1); expect(c('3(2+1)')).toBe(9); expect(calculate('Ans*2', true, 21)).toBe(42);
  expect(c('2e')).toBeCloseTo(2 * Math.E); expect(c('sin(π/2')).toBeCloseTo(1);
  for (const s of ['2+', '*2', '2)', 'foo(2)', 'constructor(1)', '√(-1)', '1..2']) expect(() => c(s), s).toThrow();
});
const items: IndexItem[] = [
  { id: 'optics-01', title: 'Step-index fibre', ch: 'optics', topic: 'fibres', type: 'written', d: 1, n: 1, origin: 'original' },
  { id: 'optics-x01', title: 'Magnifying glass', ch: 'optics', topic: 'lenses', type: 'numerical', d: 1, n: 1, origin: 'mit' },
  { id: 'em-x05', title: 'Charge at rest', ch: 'em', topic: 'motion', type: 'mcq', d: 1, n: 1, origin: 'original' },
];
test('filters', () => {
  const p = empty(); p.problems['em-x05'] = { status: 'partly', bookmark: true }; p.problems['optics-01'] = { status: 'solved' };
  const ids = (q: string) => applyFilter(items, readFilter(q), p).map((i) => i.id);
  expect(ids('')).toHaveLength(3); expect(ids('?ch=optics')).toEqual(['optics-01', 'optics-x01']); expect(ids('?topic=optics/lenses')).toEqual(['optics-x01']);
  expect(ids('?status=review')).toEqual(['em-x05']); expect(ids('?status=new')).toEqual(['optics-x01']); expect(ids('?status=bookmarked')).toEqual(['em-x05']);
  expect(ids('?q=glass')).toEqual(['optics-x01']); expect(ids('?type=mcq&origin=mit')).toEqual([]); expect(ids('?origin=mit')).toEqual(['optics-x01']);
  expect(readFilter(writeFilter(readFilter('?ch=em,optics&q=a%26b')))).toEqual(readFilter('?ch=em,optics&q=a%26b'));
});
test('saved progress is checked before use', () => {
  expect(parseProgress(null)).toBeNull(); expect(parseProgress({ v: 2 })).toBeNull(); expect(parseProgress([])).toBeNull();
  const good = empty(); good.problems['optics-01'] = { status: 'solved', note: 'ok' };
  expect(parseProgress(JSON.parse(JSON.stringify(good)))).toEqual(good);
  expect(statusOf(undefined)).toBe('new'); expect(statusOf({ status: 'failed' })).toBe('review');
});
