'use client';

import { useSyncExternalStore } from 'react';
import { getBlock, getVenue } from './venues';
import { clampRow } from './seat';
import { isValidEvent, type EventTime } from './sun';

/**
 * The visitor's own shortlist, event and progress. Kept in this browser only:
 * there are no accounts for browsing (Docs/PRD.md §5).
 */
export interface SavedSeat {
  venueId: string;
  blockId: string;
  row: number;
}

export interface Plan {
  seats: SavedSeat[];
  event: EventTime | null;
  lookedUpBlock: boolean;
  movedRow: boolean;
}

export const MAX_SAVED = 6;
const KEY = 'metastadium.plan.v1';
const EMPTY: Plan = { seats: [], event: null, lookedUpBlock: false, movedRow: false };

/** Anything may be in storage: an old version, a hand edit, a block that no longer exists. */
export function parsePlan(raw: string | null): Plan {
  try {
    const p = JSON.parse(raw ?? '{}') as Partial<Record<keyof Plan, unknown>> | null;
    const seats = (Array.isArray(p?.seats) ? p.seats : []).flatMap((s: Partial<SavedSeat> | null): SavedSeat[] => {
      const venue = typeof s?.venueId === 'string' ? getVenue(s.venueId) : undefined;
      const block = venue && typeof s?.blockId === 'string' ? getBlock(venue, s.blockId) : undefined;
      return venue && block ? [{ venueId: venue.id, blockId: block.id, row: clampRow(block, Number(s?.row)) }] : [];
    });
    const event = p?.event as EventTime | null | undefined;
    return {
      seats: seats.slice(0, MAX_SAVED),
      event: isValidEvent(event) ? { date: event.date, start: event.start } : null,
      lookedUpBlock: p?.lookedUpBlock === true,
      movedRow: p?.movedRow === true,
    };
  } catch {
    return EMPTY;
  }
}

let current: Plan | null = null;
const listeners = new Set<() => void>();

/** The stored plan, outside React. */
export function getPlan(): Plan {
  if (!current) {
    try {
      current = parsePlan(localStorage.getItem(KEY));
    } catch {
      current = EMPTY; // storage blocked: keep the plan for this visit only
    }
  }
  return current;
}

export function updatePlan(change: Partial<Plan>): void {
  const before = getPlan();
  if (Object.entries(change).every(([k, v]) => before[k as keyof Plan] === v)) return;
  current = { ...before, ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Full or blocked storage: the change still applies to this visit.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== KEY) return;
    current = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** Empty during the server render and the first paint, then the stored plan. */
export function usePlan(): Plan {
  return useSyncExternalStore(subscribe, getPlan, () => EMPTY);
}

export const sameSeat = (a: SavedSeat, b: SavedSeat) =>
  a.venueId === b.venueId && a.blockId === b.blockId && a.row === b.row;

export function toggleSeat(seat: SavedSeat): void {
  const { seats } = getPlan();
  if (seats.some((s) => sameSeat(s, seat))) updatePlan({ seats: seats.filter((s) => !sameSeat(s, seat)) });
  else if (seats.length < MAX_SAVED) updatePlan({ seats: [...seats, seat] });
}

/** Whole days from today to the event, by the venue's calendar. Negative once it has passed. */
export function daysUntil(event: EventTime, timeZone: string, now = new Date()): number {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  return Math.round((Date.parse(event.date) - Date.parse(today)) / 86_400_000);
}
