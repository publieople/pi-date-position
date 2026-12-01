import type { YearAnswers } from './types';

export interface AtlasStats {
  max: number;
  missing: number;
  total: number;
  levels: number;
  levelFor: (position: number | null) => number;
}

export function buildAtlasStats(data: YearAnswers, slotIndex: number): AtlasStats {
  let max = 0;
  let missing = 0;
  const positions: number[] = [];
  data.days.forEach((row) => {
    const cell = row[slotIndex] || null;
    if (cell === null) {
      missing += 1;
      return;
    }
    positions.push(cell[0]);
    if (cell[0] > max) {
      max = cell[0];
    }
  });

  const sorted = positions.slice().sort((a, b) => a - b);
  const levelByPosition = new Map<number, number>();
  sorted.forEach((position, order) => {
    const level =
      sorted.length <= 1
        ? 9
        : 1 + Math.floor((order / (sorted.length - 1)) * 8.999);
    if (!levelByPosition.has(position)) {
      levelByPosition.set(position, Math.min(9, Math.max(1, level)));
    }
  });

  return {
    max: max,
    missing: missing,
    total: data.days.length,
    levels: 9,
    levelFor: (position: number | null) => {
      if (position === null) {
        return 0;
      }
      const known = levelByPosition.get(position);
      if (known !== undefined) {
        return known;
      }
      return Math.min(9, Math.max(1, Math.round(1 + (Math.log10(position) / 9) * 8)));
    },
  };
}
