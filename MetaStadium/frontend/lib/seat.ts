import {
  isUnderRoof, nearestFieldPoint, seatPosition, sightlineMetrics,
  type Block, type CValueBand, type OffsetLabel, type Point2, type Point3, type SightlineMetrics,
  type Venue, type VenueGate, type VenueTarget,
} from '@metastadium/geometry';
import { getTier } from './venues';

export interface SeatView {
  eye: Point3;
  /** Eye of the person one row ahead. Null in the front row. */
  eyeInFront: Point3 | null;
  target: VenueTarget;
  metrics: SightlineMetrics;
  position: string;
  underRoof: boolean;
  nearestGate: { gate: VenueGate; distanceM: number } | null;
}

const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

const OFFSET_TEXT: Record<Venue['field']['type'], Record<OffsetLabel, string>> = {
  football: { halfway: 'On halfway', off_halfway: 'Off halfway', corner: 'Near a corner', behind_goal: 'Behind a goal' },
  court: { halfway: 'Centre of the long side', off_halfway: 'Off centre, long side', corner: 'Near a corner', behind_goal: 'Behind one end' },
};

export const BAND_TEXT: Record<CValueBand, string> = {
  poor: 'poor',
  acceptable: 'acceptable',
  good: 'good',
  excellent: 'excellent',
};

export function middleRow(block: Block): number {
  return Math.round((block.rowStart + block.rowEnd) / 2);
}

export function clampRow(block: Block, row: number): number {
  return Number.isFinite(row) ? Math.min(block.rowEnd, Math.max(block.rowStart, Math.round(row))) : middleRow(block);
}

const ROW_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O

/** The row as printed on tickets, where we know how the venue does it. */
export function rowName(venue: Venue, row: number): string {
  return venue.rowLabels === 'letters_skip_io' ? (ROW_LETTERS[row - 1] ?? String(row)) : String(row);
}

export function compassSide(venue: Venue, [x, , z]: Point3): string {
  const bearing = venue.location.orientationDeg + (Math.atan2(z, x) * 180) / Math.PI;
  return WINDS[(((Math.round(bearing / 45) % 8) + 8) % 8)]!;
}

/** Where the seat is relative to a stage, which does not care about goals. */
function stagePosition(eye: Point3, stage: Point3): string {
  const facing = Math.sign(-stage[0]) || 1; // stages stand at one end and face the other
  const ahead = (eye[0] - stage[0]) * facing;
  const angle = (Math.atan2(Math.abs(eye[2] - stage[2]), ahead) * 180) / Math.PI;
  if (angle < 30) return 'Facing the stage';
  if (angle < 75) return 'Angled to the stage';
  if (angle < 105) return 'Side of the stage';
  return 'Behind the stage';
}

export function getTarget(venue: Venue, targetId?: string | null): VenueTarget {
  return venue.targets.find((t) => t.id === targetId) ?? venue.targets[0]!;
}

/** Metres on the ground from a seat to a mapped point, as the crow flies. */
export function straightLineM(eye: Point3, [x, z]: Point2): number {
  return Math.hypot(eye[0] - x, eye[2] - z);
}

/**
 * Everything the app says about a block and row. A block is represented by the
 * seat in the middle of the row: good enough for "what is this block like",
 * not for one exact seat number.
 */
export function describeSeat(venue: Venue, block: Block, row: number, targetId?: string | null): SeatView {
  const tier = getTier(venue, block);
  const arc = (block.arcStartM + block.arcEndM) / 2;
  const eye = seatPosition(tier, row - 1, arc);
  const plan: Point2 = [eye[0], eye[2]];
  const target = getTarget(venue, targetId);

  const focus = target.kind === 'stage'
    ? target.point
    : nearestFieldPoint(eye, venue.field.focus.lengthM, venue.field.focus.widthM);

  const metrics = sightlineMetrics(eye, target.point, tier.rowRise, tier.rowRun, focus, venue.field);
  const gates = venue.gates
    .map((gate) => ({ gate, distanceM: straightLineM(eye, gate.position) }))
    .sort((a, b) => a.distanceM - b.distanceM);

  return {
    eye,
    eyeInFront: row > block.rowStart ? seatPosition(tier, row - 2, arc) : null,
    target,
    metrics,
    position: target.kind === 'stage'
      ? stagePosition(eye, target.point)
      : `${OFFSET_TEXT[venue.field.type][metrics.offsetLabel]}, ${compassSide(venue, eye)} side`,
    underRoof: venue.type === 'indoor_arena' || venue.roofs.some((roof) => isUnderRoof(plan, roof)),
    nearestGate: gates[0] ?? null,
  };
}

export function seatsAcross(venue: Venue, block: Block): number {
  return Math.floor((block.arcEndM - block.arcStartM) / getTier(venue, block).seatWidth);
}

export function seatHref(venueId: string, blockId: string, row?: number): string {
  return `/venues/${venueId}/${blockId}${row ? `?row=${row}` : ''}`;
}

/** Two seats at the same venue, side by side. */
export function compareHref(
  a: { venueId: string; blockId: string; row: number },
  b?: { blockId: string; row: number },
  targetId?: string | null
): string {
  return `/venues/${a.venueId}/compare?a=${a.blockId}&ra=${a.row}${b ? `&b=${b.blockId}&rb=${b.row}` : ''}${targetId ? `&at=${targetId}` : ''}`;
}
