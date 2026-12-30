import { offsetPolyline, pointBehind, polylineLength } from './offsetPolyline.js';
import type { Block, Point3, RowPath, SectionRing, TierSpec } from './types.js';

/**
 * Generates every row's offset footprint path and eye-height for a tier
 * (Docs/ARCHITECTURE.md §4.2 generation algorithm).
 */
export function buildTierRows(tier: TierSpec): RowPath[] {
  const rows: RowPath[] = [];
  for (let r = 0; r < tier.rows; r++) {
    const path = offsetPolyline(tier.footprint, r * tier.rowRun);
    rows.push({
      rowIndex: r,
      y: tier.baseY + r * tier.rowRise + tier.eyeHeight,
      path,
      length: polylineLength(path),
    });
  }
  return rows;
}

/**
 * A seat's eye position.
 *
 * `rowIndex` is 0-indexed (the front row is rowIndex 0). `arcM` is measured
 * along the FRONT row's footprint from its first vertex, and the seat is the
 * one directly behind that point in the given row.
 */
export function seatPosition(tier: TierSpec, rowIndex: number, arcM: number): Point3 {
  if (!Number.isInteger(rowIndex) || rowIndex < 0 || rowIndex >= tier.rows) {
    throw new RangeError(`rowIndex ${rowIndex} out of range for tier "${tier.id}" (${tier.rows} rows)`);
  }
  const [x, z] = pointBehind(tier.footprint, rowIndex * tier.rowRun, arcM);
  return [x, tier.baseY + rowIndex * tier.rowRise + tier.eyeHeight, z];
}

/** Seats in a whole row: how many `seatWidth`s fit along its length. */
export function seatsPerRow(tier: TierSpec, row: RowPath): number {
  return Math.floor(row.length / tier.seatWidth);
}

/**
 * Splits a tier into equal sections, the way published seat maps number them.
 * Section `i` (1-based) is centred `(i - arcZeroSection) * width` metres from
 * the footprint's first vertex, so `arcZeroSection` 5.5 puts the aisle between
 * the 5th and 6th sections exactly there.
 */
export function expandSections(tier: TierSpec, ring: SectionRing): Block[] {
  const width = polylineLength(tier.footprint) / ring.count;
  return Array.from({ length: ring.count }, (_, index): Block => {
    const centre = (index + 1 - ring.arcZeroSection) * width;
    const code = ring.names?.[index] ?? String((ring.firstNumber ?? 1) + index);
    return {
      id: `${ring.idPrefix ?? ''}${code}`.toLowerCase(),
      label: `${ring.labelPrefix} ${code}`,
      tierId: tier.id,
      rowStart: 1,
      rowEnd: tier.rows,
      arcStartM: centre - width / 2,
      arcEndM: centre + width / 2,
    };
  });
}
