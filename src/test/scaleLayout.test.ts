import { describe, expect, it } from 'vitest';
import { depthRulerHeight, layoutDepthMarkers, percentForPosition } from '../lib/scaleLayout';

describe('percentForPosition', () => {
  it('maps 1..1e9 onto 0..100', () => {
    expect(percentForPosition(1)).toBe(0);
    expect(percentForPosition(1_000_000_000)).toBe(100);
    expect(percentForPosition(1_000)).toBeCloseTo((3 / 9) * 100, 6);
  });

  it('clamps out-of-range values', () => {
    expect(percentForPosition(0)).toBe(0);
    expect(percentForPosition(5_000_000_000)).toBe(100);
  });
});

describe('layoutDepthMarkers', () => {
  it('keeps markers in the same lane at least minGap apart', () => {
    const markers = layoutDepthMarkers([
      { slot: 'a', position: 80_000_000 },
      { slot: 'b', position: 90_000_000 },
      { slot: 'c', position: 95_000_000 },
    ]);
    const byLane = new Map<number, number[]>();
    markers.forEach((marker) => {
      const list = byLane.get(marker.lane) ?? [];
      list.push(marker.percent);
      byLane.set(marker.lane, list);
    });
    byLane.forEach((percents) => {
      const sorted = percents.slice().sort((a, b) => a - b);
      for (let index = 1; index < sorted.length; index += 1) {
        expect(sorted[index] - sorted[index - 1]).toBeGreaterThanOrEqual(11);
      }
    });
  });

  it('aligns edge markers away from the viewport edge', () => {
    const markers = layoutDepthMarkers([
      { slot: 'left', position: 1 },
      { slot: 'mid', position: 10_000_000 },
      { slot: 'right', position: 900_000_000 },
    ]);
    expect(markers.find((m) => m.slot === 'left')?.align).toBe('left');
    expect(markers.find((m) => m.slot === 'mid')?.align).toBe('center');
    expect(markers.find((m) => m.slot === 'right')?.align).toBe('right');
  });

  it('drops non-positive positions and caps lane count', () => {
    const many = Array.from({ length: 12 }, (_, index) => ({
      slot: 's' + index,
      position: 1000 + index * 10,
    }));
    const markers = layoutDepthMarkers([...many, { slot: 'zero', position: 0 }]);
    expect(markers.length).toBe(12);
    const lanes = new Set(markers.map((marker) => marker.lane));
    expect(lanes.size).toBeLessThanOrEqual(5);
  });
});

describe('depthRulerHeight', () => {
  it('grows with lane count and never shrinks below the base height', () => {
    expect(depthRulerHeight(1)).toBe(196);
    expect(depthRulerHeight(3)).toBe(196);
    expect(depthRulerHeight(5)).toBeGreaterThan(depthRulerHeight(3));
  });
});
