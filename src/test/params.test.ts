import { describe, expect, it } from 'vitest';
import { formatNextUrl, parseInitialState } from '../lib/params';

const NOW = new Date(2026, 11, 1);

describe('parseInitialState', () => {
  it('defaults to today and yyyyMMdd without any params', () => {
    const state = parseInitialState('', NOW);
    expect(state.date).toEqual({ year: 2026, month: 12, day: 1 });
    expect(state.slot).toBe('yyyyMMdd');
    expect(state.pinned).toBe(false);
  });

  it('treats a slot-only URL as not pinned', () => {
    const state = parseInitialState('?slot=mmDd', NOW);
    expect(state.date).toEqual({ year: 2026, month: 12, day: 1 });
    expect(state.slot).toBe('mmDd');
    expect(state.pinned).toBe(false);
  });

  it('treats an explicit valid date as pinned', () => {
    const state = parseInitialState('?date=2026-10-18&slot=ddMm', NOW);
    expect(state.date).toEqual({ year: 2026, month: 10, day: 18 });
    expect(state.slot).toBe('ddMm');
    expect(state.pinned).toBe(true);
  });

  it('falls back to today for out-of-range or malformed dates', () => {
    expect(parseInitialState('?date=1800-01-01', NOW).pinned).toBe(false);
    expect(parseInitialState('?date=2026-02-30', NOW).pinned).toBe(false);
    expect(parseInitialState('?date=2026-02-30', NOW).date).toEqual({ year: 2026, month: 12, day: 1 });
  });
});

describe('formatNextUrl', () => {
  const base = 'https://example.com/pi/';

  it('keeps only the slot when the date is not pinned', () => {
    const next = formatNextUrl(base, { year: 2026, month: 10, day: 18 }, 'mmDd', false);
    expect(next).toBe('/pi/?slot=mmDd');
  });

  it('writes the date when pinned and drops the default slot', () => {
    const next = formatNextUrl(base, { year: 2026, month: 10, day: 18 }, 'yyyyMMdd', true);
    expect(next).toBe('/pi/?date=2026-10-18');
  });

  it('drops both params for today in the default encoding', () => {
    const next = formatNextUrl(base + '?date=2026-10-18&slot=mmDd', { year: 2026, month: 12, day: 1 }, 'yyyyMMdd', false);
    expect(next).toBe('/pi/');
  });
});
