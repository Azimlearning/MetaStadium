import type { Point2, Point3, Rim, Roof } from './types.js';

/** Even-odd point-in-polygon test. */
export function pointInPolygon(p: Point2, polygon: readonly Point2[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, zi] = polygon[i]!;
    const [xj, zj] = polygon[j]!;
    if (zi > p[1] !== zj > p[1] && p[0] < ((xj - xi) * (p[1] - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Is this spot in the horizontal plane beneath the roof (and not under its opening)? */
export function isUnderRoof(p: Point2, roof: Roof): boolean {
  return pointInPolygon(p, roof.outer) && !(roof.inner && pointInPolygon(p, roof.inner));
}

/** Distance from a point inside a closed outline to the outline, along a horizontal unit direction. */
function distanceToOutline(p: Point2, dir: Point2, outline: readonly Point2[]): number | null {
  let nearest: number | null = null;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i]!;
    const b = outline[(i + 1) % outline.length]!;
    const ex = b[0] - a[0];
    const ez = b[1] - a[1];
    const denom = dir[0] * ez - dir[1] * ex;
    if (Math.abs(denom) < 1e-12) continue;
    const ax = a[0] - p[0];
    const az = a[1] - p[1];
    const t = (ax * ez - az * ex) / denom; // along the ray
    const u = (ax * dir[1] - az * dir[0]) / denom; // along the edge
    if (t > 0 && u >= 0 && u <= 1 && (nearest === null || t < nearest)) nearest = t;
  }
  return nearest;
}

/**
 * Is a seat out of direct sun? `sunDir` points toward the sun. A sun at or
 * below the horizon gives no direct light, so everything is shaded.
 *
 * Two things block the sun: a roof the ray passes through on its way up, and
 * the stand on the sunny side when the sun is lower than its back edge.
 */
export function isShaded(seat: Point3, sunDir: Point3, roofs: readonly Roof[], rim?: Rim): boolean {
  if (sunDir[1] <= 0) return true;

  for (const roof of roofs) {
    if (roof.y <= seat[1]) continue;
    const t = (roof.y - seat[1]) / sunDir[1];
    if (isUnderRoof([seat[0] + t * sunDir[0], seat[2] + t * sunDir[2]], roof)) return true;
  }

  const horizontal = Math.hypot(sunDir[0], sunDir[2]);
  if (rim && horizontal > 1e-9) {
    const d = distanceToOutline(
      [seat[0], seat[2]],
      [sunDir[0] / horizontal, sunDir[2] / horizontal],
      rim.outline
    );
    if (d !== null && seat[1] + (d * sunDir[1]) / horizontal < rim.topY) return true;
  }
  return false;
}
