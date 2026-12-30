import { expandSections } from './buildBowl.js';
import { offsetPolyline } from './offsetPolyline.js';
import type { Block, Point2, Point3, Rim, Roof, SectionRing, TierSpec } from './types.js';

/**
 * The venue file format (Docs/DATA_MODEL.md §1) and its one expansion step.
 * Files hold the few numbers a person can source and review; footprints and
 * blocks are worked out from them here.
 */

export type Confidence = 'sourced' | 'estimated';

/** Two straights joined by half circles: the outline of a running track, and of most bowls. */
export interface OvalShape {
  readonly straightHalfM: number;
  readonly endRadiusM: number;
}

export interface VenueTarget {
  readonly id: string;
  readonly label: string;
  readonly kind: 'field' | 'stage';
  readonly point: Point3;
  readonly note?: string;
}

export interface VenueGate {
  readonly id: string;
  readonly label: string;
  /** [x, z] in scene metres. */
  readonly position: Point2;
}

export interface VenueSource {
  readonly field: string;
  readonly url: string | null;
  readonly accessed?: string;
  readonly note?: string;
}

interface VenueCommon {
  readonly schemaVersion: 2;
  readonly id: string;
  readonly name: string;
  readonly formerName?: string;
  readonly aliases?: readonly string[];
  readonly city: string;
  readonly type: 'outdoor_bowl' | 'indoor_arena';
  readonly location: {
    readonly lat: number;
    readonly lon: number;
    readonly timezone: string;
    /** Compass bearing of the scene's +X axis. */
    readonly orientationDeg: number;
    readonly orientationConfidence: Confidence;
  };
  readonly publishedCapacity: number;
  /** Seats this file sets out to model, when that is not the whole published capacity. */
  readonly modelledSeats?: number;
  /** Half-extents of the building as mapped. Every tier has to fit inside. */
  readonly buildingHalfExtentsM: Point2;
  readonly field: {
    readonly type: 'football' | 'court';
    /** The whole pitch or arena floor. */
    readonly lengthM: number;
    readonly widthM: number;
    /** What C-values are measured to: the near edge of this rectangle, centred on the field. */
    readonly focus: { readonly label: string; readonly lengthM: number; readonly widthM: number };
  };
  readonly targets: readonly VenueTarget[];
  readonly blockNames: {
    readonly confidence: Confidence;
    readonly note: string;
  };
  /** How rows are printed on tickets. `letters_skip_io`: A, B … H, J … N, P … */
  readonly rowLabels: 'number' | 'letters_skip_io';
  readonly gates: readonly VenueGate[];
  readonly station: { readonly name: string; readonly position: Point2 } | null;
  readonly sources: readonly VenueSource[];
  readonly lastValidated: string | null;
  /** Shown to users: what is measured and what is estimated, in plain words. */
  readonly accuracy: readonly string[];
}

export interface VenueTier extends TierSpec {
  readonly label: string;
  readonly confidence: Confidence;
}

export interface VenueRoof extends Roof {
  readonly planConfidence: Confidence;
  readonly heightConfidence: Confidence;
}

export interface VenueFile extends VenueCommon {
  readonly tiers: readonly (Omit<VenueTier, 'footprint'> & { readonly footprint: OvalShape })[];
  readonly sections: readonly SectionRing[];
  readonly roofs: readonly (Omit<VenueRoof, 'outer' | 'inner'> & {
    readonly outer: OvalShape | readonly Point2[];
    readonly inner?: OvalShape;
  })[];
}

export interface Venue extends VenueCommon {
  readonly tiers: readonly VenueTier[];
  readonly blocks: readonly Block[];
  readonly roofs: readonly VenueRoof[];
  readonly rim: Rim;
}

const SEGMENTS_PER_END = 12;

/** Closed outline of an oval, starting at the middle of the +X end and running toward +Z. */
export function ovalOutline({ straightHalfM: s, endRadiusM: r }: OvalShape): Point2[] {
  const points: Point2[] = [];
  const quarter = SEGMENTS_PER_END / 2;
  const add = (from: number, to: number, shift: number) => {
    for (let i = from; i <= to; i++) {
      const a = (i / SEGMENTS_PER_END) * Math.PI;
      points.push([shift + r * Math.cos(a), r * Math.sin(a)]);
    }
  };
  add(0, quarter, s);
  add(quarter, 3 * quarter, -s);
  add(3 * quarter, 4 * quarter - 1, s);
  return points;
}

const isOval = (shape: OvalShape | readonly Point2[]): shape is OvalShape => 'endRadiusM' in shape;

export function compileVenue(file: VenueFile): Venue {
  const { sections, tiers: tierFiles, roofs: roofFiles, ...common } = file;
  const tiers = tierFiles.map((t): VenueTier => ({ ...t, footprint: ovalOutline(t.footprint) }));

  const blocks = sections.flatMap((ring) => {
    const tier = tiers.find((t) => t.id === ring.tierId);
    if (!tier) throw new Error(`${file.id}: sections refer to unknown tier "${ring.tierId}"`);
    return expandSections(tier, ring);
  });

  const top = tiers.reduce((a, b) => (b.baseY + b.rows * b.rowRise > a.baseY + a.rows * a.rowRise ? b : a));
  return {
    ...common,
    tiers,
    blocks,
    roofs: roofFiles.map((r): VenueRoof => ({
      ...r,
      outer: isOval(r.outer) ? ovalOutline(r.outer) : r.outer,
      inner: r.inner && ovalOutline(r.inner),
    })),
    rim: {
      outline: offsetPolyline(top.footprint, top.rows * top.rowRun),
      topY: top.baseY + top.rows * top.rowRise,
    },
  };
}
