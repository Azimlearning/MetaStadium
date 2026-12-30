import * as THREE from 'three';
import { pointBehind, type Block, type Venue } from '@metastadium/geometry';
import { blockArcs } from '@/lib/plan-view';
import { getTier } from '@/lib/venues';

export interface StandsGeometry {
  geometry: THREE.BufferGeometry;
  /** Vertices per block, in `venue.blocks` order, to recolour one without rebuilding. */
  ranges: { start: number; count: number }[];
  blockAtFace: (faceIndex: number) => number;
}

/**
 * All the stands as one mesh: a sloped strip per row, alternating slightly in
 * shade so rows read as rows. One mesh is one draw call, where a mesh per
 * block would be a hundred.
 */
export function buildStands(venue: Venue): StandsGeometry {
  const positions: number[] = [];
  const ranges: { start: number; count: number }[] = [];

  for (const block of venue.blocks) {
    const tier = getTier(venue, block);
    const start = positions.length / 3;
    const arcs = blockArcs(block);
    const edges = Array.from({ length: tier.rows + 1 }, (_, r) =>
      arcs.map((arc): [number, number, number] => {
        const [x, z] = pointBehind(tier.footprint, r * tier.rowRun, arc);
        return [x, tier.baseY + r * tier.rowRise, z];
      })
    );
    for (let r = 0; r < tier.rows; r++) {
      for (let i = 0; i < arcs.length - 1; i++) {
        const a = edges[r]![i]!;
        const b = edges[r]![i + 1]!;
        const c = edges[r + 1]![i + 1]!;
        const d = edges[r + 1]![i]!;
        positions.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
    }
    ranges.push({ start, count: positions.length / 3 - start });
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(positions.length), 3));
  geometry.computeVertexNormals();

  return {
    geometry,
    ranges,
    blockAtFace: (face) => ranges.findIndex((r) => face * 3 < r.start + r.count),
  };
}

const VERTICES_PER_ROW = 6;

export function paintBlock(stands: StandsGeometry, venue: Venue, index: number, hex: string): void {
  const { start, count } = stands.ranges[index]!;
  const { rows } = getTier(venue, venue.blocks[index]!);
  const perRow = count / rows;
  const colors = stands.geometry.getAttribute('color') as THREE.BufferAttribute;
  const base = new THREE.Color(hex);
  for (let v = 0; v < count; v += VERTICES_PER_ROW) {
    const shade = Math.floor(v / perRow) % 2 ? 0.8 : 1;
    for (let k = 0; k < VERTICES_PER_ROW; k++) {
      colors.setXYZ(start + v + k, base.r * shade, base.g * shade, base.b * shade);
    }
  }
  colors.needsUpdate = true;
}

export function paintStands(stands: StandsGeometry, venue: Venue, colorOf: (block: Block) => string): void {
  venue.blocks.forEach((block, i) => paintBlock(stands, venue, i, colorOf(block)));
}
