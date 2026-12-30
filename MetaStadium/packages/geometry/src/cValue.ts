import type { CValueBand } from './types.js';

/**
 * The C-value sightline clearance metric (Docs/ARCHITECTURE.md §4.3):
 *
 *   C = ( D × (N + R) ) / (D + T) − R
 *
 *   D = horizontal distance from the eye IN FRONT to the point of focus (m)
 *   N = riser height of your row (rowRise, m)
 *   T = row depth / tread (rowRun, m)
 *   R = height of the eye IN FRONT above the point of focus (m)
 *
 * So your own eye is at D + T and R + N, and C is how far the line from it to
 * the focus passes above the eye in front.
 *
 * Inputs are metres; the raw formula result is metres too (typically a few
 * centimetres), so this returns it in **millimetres** to match the venue
 * schema's `cValueMm` field and the documented 60/90/120mm bands.
 */
export function cValue(D: number, N: number, T: number, R: number): number {
  const metres = (D * (N + R)) / (D + T) - R;
  return metres * 1000;
}

/**
 * Bands a C-value. 60 / 90 / 120mm are the commonly quoted absolute minimum,
 * recommended minimum and optimum (Docs/ARCHITECTURE.md §4.3 has the source
 * and its limits):
 *   < 60mm       → poor
 *   60 – 89mm    → acceptable
 *   90 – 119mm   → good
 *   ≥ 120mm      → excellent
 * A C-value is about SEATED spectators. No band here means you can see over
 * somebody who is standing up.
 */
export function cValueBand(cMm: number): CValueBand {
  if (cMm < 60) return 'poor';
  if (cMm < 90) return 'acceptable';
  if (cMm < 120) return 'good';
  return 'excellent';
}
