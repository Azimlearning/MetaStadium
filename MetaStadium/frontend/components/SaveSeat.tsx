'use client';

import { MAX_SAVED, sameSeat, toggleSeat, usePlan, type SavedSeat } from '@/lib/plan';

export function SaveSeat({ seat }: { seat: SavedSeat }) {
  const { seats } = usePlan();
  const saved = seats.some((s) => sameSeat(s, seat));
  const full = !saved && seats.length >= MAX_SAVED;
  return (
    <button type="button" className={`btn ${saved ? '' : 'btn-primary'}`} aria-pressed={saved} disabled={full} onClick={() => toggleSeat(seat)} data-tour="save-seat">
      {saved ? 'Saved to your plan' : full ? `Plan is full (${MAX_SAVED})` : 'Save to your plan'}
    </button>
  );
}
