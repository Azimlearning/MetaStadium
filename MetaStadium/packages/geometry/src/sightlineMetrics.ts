import { cValue, cValueBand } from './cValue.js';
import type { OffsetLabel, Point3, SightlineMetrics } from './types.js';

const RAD2DEG = 180 / Math.PI;

/** Straight-line distance between two 3D points, metres. */
export function distance3(a: Point3, b: Point3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/**
 * How far down you're looking, in degrees. Positive = looking down at the
 * target (the normal case: eye is above the point of focus).
 */
export function depressionAngleDeg(eye: Point3, target: Point3): number {
  const horizontal = Math.hypot(eye[0] - target[0], eye[2] - target[2]);
  const vertical = eye[1] - target[1];
  return Math.atan2(vertical, horizontal) * RAD2DEG;
}

/**
 * Angle in degrees between the eye→target vector (projected to the XZ
 * plane) and the +X long axis, folded into [0, 90] since only the
 * magnitude matters.
 *
 * 0°  = eye→target is parallel to the long axis  → you're roughly behind a goal/end.
 * 90° = eye→target is perpendicular to the long axis → you're roughly at halfway.
 */
export function horizontalOffsetDeg(eye: Point3, target: Point3): number {
  const vx = target[0] - eye[0];
  const vz = target[2] - eye[2];
  if (vx === 0 && vz === 0) return 0;
  const raw = Math.abs(Math.atan2(vz, vx) * RAD2DEG); // [0, 180]
  return raw > 90 ? 180 - raw : raw;
}

/**
 * Where a seat is around the pitch, in words. Past the goal line it is behind
 * the goal, or near a corner if it is also outside the touchlines. Alongside
 * the pitch, the middle third (our own choice) counts as halfway.
 */
export function offsetLabel([x, , z]: Point3, lengthM: number, widthM: number): OffsetLabel {
  if (Math.abs(x) > lengthM / 2) return Math.abs(z) > widthM / 2 ? 'corner' : 'behind_goal';
  return Math.abs(x) <= lengthM / 6 ? 'halfway' : 'off_halfway';
}

/**
 * The closest point of the playing area to a seat: where a C-value is
 * measured, because the near touchline is the first thing the row in front
 * hides. Measured to the pitch centre instead, every seat passes.
 */
export function nearestFieldPoint(eye: Point3, lengthM: number, widthM: number, surfaceY = 0): Point3 {
  const clamp = (v: number, half: number) => Math.max(-half, Math.min(half, v));
  return [clamp(eye[0], lengthM / 2), surfaceY, clamp(eye[2], widthM / 2)];
}

/**
 * Full metrics bundle for a seat.
 *
 * `target` is what you are looking at (distance and viewing angle). `focus` is
 * the point the C-value is measured to; see `nearestFieldPoint`. `field` is
 * what "behind the goal" and "halfway" are relative to.
 */
export function sightlineMetrics(
  eye: Point3,
  target: Point3,
  rowRise: number,
  rowRun: number,
  focus: Point3,
  field: { readonly lengthM: number; readonly widthM: number }
): SightlineMetrics {
  const focusDistance = Math.hypot(eye[0] - focus[0], eye[2] - focus[2]);
  // One row down and forward from this eye is the eye in front.
  const cMm = cValue(focusDistance - rowRun, rowRise, rowRun, eye[1] - rowRise - focus[1]);

  return {
    distanceM: distance3(eye, target),
    depressionAngleDeg: depressionAngleDeg(eye, target),
    horizontalOffsetDeg: horizontalOffsetDeg(eye, [0, 0, 0]),
    offsetLabel: offsetLabel(eye, field.lengthM, field.widthM),
    cValueMm: cMm,
    cValueBand: cValueBand(cMm),
  };
}
