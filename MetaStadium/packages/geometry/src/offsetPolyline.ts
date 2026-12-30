import type { Point2 } from './types.js';

/**
 * Offsets a CLOSED polyline outward by `distance`, using a naive per-segment
 * normal offset with mitred joints (Docs/ARCHITECTURE.md §4.2).
 *
 * "Outward" is determined from the polygon's winding order (shoelace signed
 * area): for a counter-clockwise polygon the outward normal of an edge
 * (dx, dz) is (dz, -dx); for clockwise it's the negation.
 *
 * Adequate for the convex, roughly-oval stadium footprints this product
 * targets. Concave corners can produce self-intersections — the venue
 * validator (scripts/validate-venue.ts) checks for that per-venue rather
 * than this function trying to fix it up. If it becomes a real problem,
 * Clipper.js is the documented escape hatch (ARCHITECTURE.md §4.2).
 */
export function offsetPolyline(points: readonly Point2[], distance: number): Point2[] {
  const n = points.length;
  if (n < 3) {
    throw new RangeError('offsetPolyline requires a closed polygon with at least 3 points');
  }
  if (distance === 0) {
    return points.map((p): Point2 => [p[0], p[1]]);
  }

  const orientation = signedArea(points) >= 0 ? 1 : -1; // 1 = CCW, -1 = CW

  const edges: { p1: Point2; p2: Point2 }[] = [];
  for (let i = 0; i < n; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % n]!;
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len === 0) continue; // skip duplicate/degenerate points

    const nx = (orientation === 1 ? dz : -dz) / len;
    const nz = (orientation === 1 ? -dx : dx) / len;

    edges.push({
      p1: [a[0] + nx * distance, a[1] + nz * distance],
      p2: [b[0] + nx * distance, b[1] + nz * distance],
    });
  }

  const m = edges.length;
  const result: Point2[] = [];
  for (let i = 0; i < m; i++) {
    const prev = edges[(i - 1 + m) % m]!;
    const curr = edges[i]!;
    result.push(lineIntersection(prev.p1, prev.p2, curr.p1, curr.p2) ?? curr.p1);
  }
  return result;
}

/** Shoelace signed area. Positive = counter-clockwise winding. */
function signedArea(points: readonly Point2[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return sum / 2;
}

/** Intersection of two infinite lines, each defined by two points. Null if parallel. */
function lineIntersection(p1: Point2, p2: Point2, p3: Point2, p4: Point2): Point2 | null {
  const [x1, y1] = p1;
  const [x2, y2] = p2;
  const [x3, y3] = p3;
  const [x4, y4] = p4;

  const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(denom) < 1e-9) return null;

  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
  return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
}

/** Perimeter length of a closed polyline. */
export function polylineLength(path: readonly Point2[]): number {
  let total = 0;
  for (let i = 0; i < path.length; i++) {
    const a = path[i]!;
    const b = path[(i + 1) % path.length]!;
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return total;
}

/**
 * The point on the outline offset outward by `distance` that sits directly
 * behind the point `arcM` metres along the ORIGINAL outline.
 *
 * Seats are addressed this way because a block is a wedge: its rows stack up
 * behind each other. Walking `arcM` metres along each row's own (longer) path
 * instead would slide the seat sideways around the bowl as the row number
 * goes up, by tens of metres in the back rows.
 */
export function pointBehind(outline: readonly Point2[], distance: number, arcM: number): Point2 {
  const length = polylineLength(outline);
  const offset = offsetPolyline(outline, distance);
  if (length === 0 || offset.length !== outline.length) {
    throw new RangeError('pointBehind requires an outline without duplicate points');
  }

  let remaining = ((arcM % length) + length) % length;
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    const a = outline[i]!;
    const b = outline[j]!;
    const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (remaining <= segLen) {
      const t = remaining / segLen;
      const oa = offset[i]!;
      const ob = offset[j]!;
      return [oa[0] + (ob[0] - oa[0]) * t, oa[1] + (ob[1] - oa[1]) * t];
    }
    remaining -= segLen;
  }
  return offset[0]!;
}
