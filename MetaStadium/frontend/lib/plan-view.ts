import { pointBehind, type Block, type Point2, type Venue } from '@metastadium/geometry';
import { getTier } from './venues';

/** Scene metres to drawing units with north up: [east, south]. */
export function toNorthUp(venue: Venue, [x, z]: Point2): Point2 {
  const o = (venue.location.orientationDeg * Math.PI) / 180;
  const north = x * Math.cos(o) - z * Math.sin(o);
  const east = x * Math.sin(o) + z * Math.cos(o);
  return [east, -north];
}

const AISLE_M = 0.5;
/** Points along a block's edge. More of them follow the curve of the ends better. */
export const ARC_STEPS = 4;

/** Metres along the front row, from one side of a block to the other, leaving an aisle. */
export function blockArcs(block: Block): number[] {
  const from = block.arcStartM + AISLE_M;
  const span = block.arcEndM - AISLE_M - from;
  return Array.from({ length: ARC_STEPS + 1 }, (_, i) => from + (span * i) / ARC_STEPS);
}

/** A block's outline seen from above, in scene metres. */
export function blockOutline(venue: Venue, block: Block): Point2[] {
  const tier = getTier(venue, block);
  const arcs = blockArcs(block);
  const depth = tier.rows * tier.rowRun;
  return [
    ...arcs.map((a) => pointBehind(tier.footprint, 0, a)),
    ...arcs.reverse().map((a) => pointBehind(tier.footprint, depth, a)),
  ];
}
