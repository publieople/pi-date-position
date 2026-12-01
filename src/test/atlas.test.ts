import { describe, expect, it } from 'vitest';
import { buildAtlasStats } from '../lib/atlas';
import type { Cell, YearAnswers } from '../lib/types';

function yearWith(rows: Cell[][]): YearAnswers {
  return {
    year: 2026,
    depth: 1_000_000_000,
    slots: [],
    labels: [],
    days: rows,
  };
}

describe('buildAtlasStats', () => {
  it('only reads the requested slot', () => {
    const data = yearWith([
      [[100, 3], [10_000_000, 2]],
      [[200, 3], [90_000_000, 2]],
      [null, [50_000_000, 2]],
    ]);
    const first = buildAtlasStats(data, 0);
    const second = buildAtlasStats(data, 1);
    expect(first.max).toBe(200);
    expect(second.max).toBe(90_000_000);
    expect(first.missing).toBe(1);
    expect(second.missing).toBe(0);
    expect(first.total).toBe(3);
    expect(second.total).toBe(3);
  });

  it('spreads levels across the year instead of clustering', () => {
    const rows: Cell[][] = [];
    for (let index = 0; index < 100; index += 1) {
      rows.push([[1000 + index * 1000, 1], null]);
    }
    const stats = buildAtlasStats(yearWith(rows), 0);
    const levels = new Set(rows.map((row) => stats.levelFor((row[0] as [number, number])[0])));
    expect(levels.size).toBeGreaterThanOrEqual(8);
    expect(Math.min(...levels)).toBe(1);
    expect(Math.max(...levels)).toBe(9);
  });

  it('maps missing cells to level 0', () => {
    const stats = buildAtlasStats(yearWith([[null, null]]), 0);
    expect(stats.levelFor(null)).toBe(0);
  });
});
