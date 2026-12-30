import type { Block, Venue } from '@metastadium/geometry';
import { describeSeat, middleRow, seatsAcross, type SeatView } from './seat';
import { seatSunShare, type SunWindow } from './sun';

export interface GroupFilters {
  partySize: number;
  underRoof: boolean;
  /** Only applied when an event time is set and the sun is up for it. */
  shaded: boolean;
  nearGate: boolean;
  sort: 'closest' | 'sightline';
}

export interface GroupResult {
  block: Block;
  row: number;
  seats: number;
  seat: SeatView;
  sun: number | null;
}

/** Straight-line metres from the seat to a mapped gate. A quarter of the big bowl qualifies. */
export const NEAR_GATE_M = 60;
/** Out of direct sun for at least 80% of the event. */
const SHADED_BELOW = 0.2;

/**
 * Blocks where a group could sit in one row. There is no live seat inventory
 * (Docs/PRD.md §5), so this says which blocks suit the group, not what is left.
 */
export function findGroupSeating(venue: Venue, filters: GroupFilters, window: SunWindow | null): GroupResult[] {
  return venue.blocks
    .map((block): GroupResult => {
      const row = middleRow(block);
      const seat = describeSeat(venue, block, row);
      return {
        block,
        row,
        seats: seatsAcross(venue, block),
        seat,
        sun: seatSunShare(venue, seat.eye, window),
      };
    })
    .filter((r) => r.seats >= filters.partySize)
    .filter((r) => !filters.underRoof || r.seat.underRoof)
    .filter((r) => !filters.nearGate || (r.seat.nearestGate !== null && r.seat.nearestGate.distanceM <= NEAR_GATE_M))
    .filter((r) => !filters.shaded || r.sun === null || r.sun < SHADED_BELOW)
    .sort((a, b) => filters.sort === 'closest'
      ? a.seat.metrics.distanceM - b.seat.metrics.distanceM
      : b.seat.metrics.cValueMm - a.seat.metrics.cValueMm);
}
