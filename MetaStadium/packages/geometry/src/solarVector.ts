import type { Point3 } from './types.js';

/**
 * Pure trig for turning sun position into a scene-space direction
 * (Docs/ARCHITECTURE.md §5.1). Deliberately does NOT depend on `suncalc` —
 * this package has zero runtime dependencies. The caller (frontend) gets
 * `{ altitude, azimuth }` from `suncalc.getPosition(...)` and passes the
 * raw radians in here.
 */

const RAD2DEG = 180 / Math.PI;
const DEG2RAD = Math.PI / 180;

/**
 * suncalc's `azimuth` is radians measured from SOUTH, increasing westward.
 * Converts it to a standard compass bearing: degrees clockwise from north.
 *
 * Hand check: south (0 rad) → 180° compass. West (+π/2) → 270°. East (−π/2) → 90°.
 */
export function suncalcAzimuthToCompassDeg(azimuthRad: number): number {
  const deg = azimuthRad * RAD2DEG + 180;
  return ((deg % 360) + 360) % 360;
}

/**
 * Unit vector pointing FROM the venue TOWARD the sun, in scene space.
 *
 * `venueOrientationDeg` is the compass bearing of the scene's +X axis. +Z is
 * 90° clockwise from +X, so a sun on the +X bearing gives [1, 0, 0] and one
 * 90° further round gives [0, 0, 1].
 */
export function sunDirection(
  altitudeRad: number,
  azimuthRad: number,
  venueOrientationDeg: number
): Point3 {
  const fromX = (suncalcAzimuthToCompassDeg(azimuthRad) - venueOrientationDeg) * DEG2RAD;
  return [
    Math.cos(altitudeRad) * Math.cos(fromX),
    Math.sin(altitudeRad),
    Math.cos(altitudeRad) * Math.sin(fromX),
  ];
}
