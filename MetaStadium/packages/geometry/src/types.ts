/**
 * Shared types for @metastadium/geometry.
 *
 * Coordinate convention (see Docs/ARCHITECTURE.md §4.1):
 * right-handed, Y-up, metres, origin at pitch/court centre at surface level.
 * +X runs along the long axis; its compass bearing is the venue's
 * `orientationDeg`. +Z is 90° clockwise from +X seen from above, which is what
 * right-handed and Y-up force: with +X north, +Z is east.
 */

/** A point in the horizontal plane: [x, z], metres. */
export type Point2 = readonly [number, number];

/** A point in 3D scene space: [x, y, z], metres. */
export type Point3 = readonly [number, number, number];

/** One tier's generation parameters, matching Docs/DATA_MODEL.md `tiers[]`. */
export interface TierSpec {
  readonly id: string;
  /** Number of rows in the tier. */
  readonly rows: number;
  /** Horizontal depth per row (tread), metres. */
  readonly rowRun: number;
  /** Vertical gain per row (riser), metres. */
  readonly rowRise: number;
  /** Height of row 0's tread above pitch level, metres. */
  readonly baseY: number;
  /** Metres of arc length per seat along a row. */
  readonly seatWidth: number;
  /** Seated eye height above the tread, metres. */
  readonly eyeHeight: number;
  /** Closed polyline tracing the front edge of row 0, metres, [x, z] pairs. */
  readonly footprint: readonly Point2[];
}

/** A generated row: the offset path seats sit along, and its height. */
export interface RowPath {
  /** 0-indexed row number (row 1 on the ticket is rowIndex 0). */
  readonly rowIndex: number;
  /** Eye height (baseY + rowIndex*rowRise + eyeHeight), metres. */
  readonly y: number;
  /** The row's offset footprint polyline, metres, [x, z] pairs. */
  readonly path: readonly Point2[];
  /** Perimeter length of `path`, metres. */
  readonly length: number;
}

export type OffsetLabel = 'halfway' | 'off_halfway' | 'corner' | 'behind_goal';
export type CValueBand = 'poor' | 'acceptable' | 'good' | 'excellent';

export interface SightlineMetrics {
  readonly distanceM: number;
  readonly depressionAngleDeg: number;
  /** Angle in degrees, folded to [0, 90], between the eye→target vector and the +X (long) axis. */
  readonly horizontalOffsetDeg: number;
  readonly offsetLabel: OffsetLabel;
  readonly cValueMm: number;
  readonly cValueBand: CValueBand;
}

/** Equal sections around one tier. See `expandSections`. */
export interface SectionRing {
  readonly tierId: string;
  readonly count: number;
  readonly labelPrefix: string;
  /** Number of the first section. Ignored when `names` is given. */
  readonly firstNumber?: number;
  readonly names?: readonly string[];
  readonly idPrefix?: string;
  /** Which 1-based section position sits at the footprint's first vertex. */
  readonly arcZeroSection: number;
}

export interface Block {
  readonly id: string;
  readonly label: string;
  readonly tierId: string;
  /** 1-indexed, inclusive. */
  readonly rowStart: number;
  readonly rowEnd: number;
  /** Metres along the tier's front-row footprint. May run past the start or end; it wraps. */
  readonly arcStartM: number;
  readonly arcEndM: number;
}

/** A roof seen from above: `outer`, minus an `inner` opening if there is one, at one height. */
export interface Roof {
  readonly outer: readonly Point2[];
  readonly inner?: readonly Point2[];
  readonly y: number;
}

/** The back edge of the highest stand, which blocks low sun. */
export interface Rim {
  readonly outline: readonly Point2[];
  readonly topY: number;
}
