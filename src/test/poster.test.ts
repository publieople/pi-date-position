import { describe, expect, it } from 'vitest';
import { POSTER_HEIGHT, POSTER_WIDTH, posterPalette, slicePosterRibbon } from '../lib/poster';

describe('posterPalette', () => {
  it('keeps ribbon text readable against the ribbon background in both themes', () => {
    (['light', 'dark'] as const).forEach((theme) => {
      const palette = posterPalette(theme);
      expect(palette.ribbonText).not.toBe(palette.ribbonBg);
      expect(palette.paper).not.toBe(palette.ribbonBg);
    });
  });

  it('uses a distinct vermilion for the highlighted target', () => {
    (['light', 'dark'] as const).forEach((theme) => {
      const palette = posterPalette(theme);
      expect(palette.ribbonTarget).not.toBe(palette.ribbonText);
    });
  });
});

describe('poster canvas size', () => {
  it('is exactly 3:4', () => {
    expect(POSTER_WIDTH * 4).toBe(POSTER_HEIGHT * 3);
  });
});

describe('slicePosterRibbon', () => {
  const digits = '0123456789'.repeat(6);

  it('centres the target and keeps 30 digits', () => {
    const sliced = slicePosterRibbon(30, digits, 1, 30);
    expect(sliced).not.toBeNull();
    expect(sliced!.ribbon.length).toBe(30);
    expect(sliced!.ribbonStart).toBe(22);
  });

  it('clamps to the window start near the very beginning of pi', () => {
    const sliced = slicePosterRibbon(2, digits, 1, 30);
    expect(sliced!.ribbonStart).toBe(1);
    expect(sliced!.ribbon.length).toBe(30);
  });

  it('clamps to the window end near the boundary of the depth', () => {
    const sliced = slicePosterRibbon(95, digits, 40, 30);
    expect(sliced!.ribbonStart).toBe(70);
    expect(sliced!.ribbon.length).toBe(30);
  });

  it('returns the whole window when it is shorter than 30 digits', () => {
    const sliced = slicePosterRibbon(503, '0123456789', 500, 30);
    expect(sliced!.ribbonStart).toBe(500);
    expect(sliced!.ribbon.length).toBe(10);
  });

  it('returns null when the target is outside the window', () => {
    expect(slicePosterRibbon(5, digits, 40, 30)).toBeNull();
    expect(slicePosterRibbon(500, digits, 1, 30)).toBeNull();
  });
});
