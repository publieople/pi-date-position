import { clampDate, isInRange, parseISODate, toDateKey, todayParts } from './date';
import { SLOT_IDS } from './types';
import type { DateParts, SlotId } from './types';

export interface InitialState {
  date: DateParts;
  slot: SlotId;
  pinned: boolean;
}

export function parseInitialState(search: string, now?: Date): InitialState {
  const params = new URLSearchParams(search);
  const rawDate = params.get('date');
  const parsed = rawDate ? parseISODate(rawDate) : null;
  const validDate = parsed && isInRange(parsed) ? clampDate(parsed) : null;
  const date = validDate || todayParts(now);
  const rawSlot = params.get('slot');
  const slot = rawSlot && (SLOT_IDS as readonly string[]).indexOf(rawSlot) >= 0 ? (rawSlot as SlotId) : 'yyyyMMdd';
  return {
    date: date,
    slot: slot,
    pinned: Boolean(validDate),
  };
}

export function readInitialState(): InitialState {
  return parseInitialState(window.location.search);
}

export function formatNextUrl(currentHref: string, date: DateParts, slot: SlotId, pinned: boolean): string {
  const url = new URL(currentHref);
  if (pinned) {
    url.searchParams.set('date', toDateKey(date));
  } else {
    url.searchParams.delete('date');
  }
  if (slot !== 'yyyyMMdd') {
    url.searchParams.set('slot', slot);
  } else {
    url.searchParams.delete('slot');
  }
  return url.pathname + url.search + url.hash;
}

export function writeParams(date: DateParts, slot: SlotId, pinned: boolean): void {
  const next = formatNextUrl(window.location.href, date, slot, pinned);
  const current = window.location.pathname + window.location.search + window.location.hash;
  if (next !== current) {
    window.history.replaceState(null, '', next);
  }
}
