import type { ReportStatus } from './reports/aggregate';

// Values from Docs/DESIGN.md §2, for places Tailwind classes cannot reach (SVG fills, WebGL).
export const TIER_COLORS = ['#4FD1C5', '#8A97A5', '#5FBF7F'];
export const BG = '#0B0D10';
export const SUN = [0xf6, 0xc4, 0x53] as const;
export const SHADE = [0x3e, 0x5c, 0x76] as const;
export const NO_DATA = '#2A323B';

/** From --shade (0) to --sun (1). */
export function sunColor(share: number): string {
  const mix = SHADE.map((from, i) => Math.round(from + (SUN[i]! - from) * share));
  return `#${mix.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export const STATUS_COLORS: Record<ReportStatus, string> = {
  unknown: NO_DATA,
  reported: '#E8873A',
  disputed: '#E8873A',
  confirmed: '#DC5B4A',
};
