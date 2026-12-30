import { describe, expect, it } from 'vitest';
import { compileVenue, ovalOutline, polylineLength, type VenueFile } from '../src/index.js';

const file = {
  id: 'test',
  tiers: [{ id: 'low', label: 'Low', rows: 10, rowRun: 0.8, rowRise: 0.5, baseY: 2, seatWidth: 0.5, eyeHeight: 1.2, confidence: 'estimated', footprint: { straightHalfM: 40, endRadiusM: 30 } }],
  sections: [{ tierId: 'low', count: 4, labelPrefix: 'Blok', firstNumber: 1, arcZeroSection: 1 }],
  roofs: [
    { outer: { straightHalfM: 40, endRadiusM: 45 }, inner: { straightHalfM: 40, endRadiusM: 30 }, y: 20 },
    { outer: [[0, 0], [1, 0], [1, 1]], y: 9 },
  ],
} as unknown as VenueFile; // only the parts compileVenue reads

describe('ovalOutline', () => {
  const outline = ovalOutline({ straightHalfM: 40, endRadiusM: 30 });
  it('starts at the +X tip and turns toward +Z', () => {
    expect(outline[0]).toEqual([70, 0]);
    expect(outline[1]![1]).toBeGreaterThan(0);
  });
  it('reaches 40 + 30 along X and 30 along Z, on both sides', () => {
    const xs = outline.map((p) => p[0]);
    const zs = outline.map((p) => p[1]);
    [Math.max(...xs), -Math.min(...xs)].forEach((v) => expect(v).toBeCloseTo(70, 9));
    [Math.max(...zs), -Math.min(...zs)].forEach((v) => expect(v).toBeCloseTo(30, 9));
  });
  it('is just shorter than the true perimeter, 4 x 40 + 2 x pi x 30 = 348.5 m', () => {
    expect(polylineLength(outline)).toBeGreaterThan(347.5);
    expect(polylineLength(outline)).toBeLessThan(348.5);
  });
  it('repeats no point', () => expect(new Set(outline.map((p) => p.map((v) => v.toFixed(6)).join())).size).toBe(outline.length));
});

describe('compileVenue', () => {
  const venue = compileVenue(file);
  it('expands sections into blocks that share the front row', () => {
    expect(venue.blocks.map((b) => b.label)).toEqual(['Blok 1', 'Blok 2', 'Blok 3', 'Blok 4']);
    const covered = venue.blocks.reduce((sum, b) => sum + b.arcEndM - b.arcStartM, 0);
    expect(covered).toBeCloseTo(polylineLength(venue.tiers[0]!.footprint), 6);
  });
  it('puts the rim behind the last row: 10 x 0.8 = 8 m out and 2 + 10 x 0.5 = 7 m up', () => {
    expect(venue.rim.topY).toBe(7);
    expect(Math.max(...venue.rim.outline.map((p) => p[1]))).toBeCloseTo(38, 1);
  });
  it('accepts roofs drawn as an oval ring or as plain corners', () => {
    expect(venue.roofs[0]!.inner).toHaveLength(venue.roofs[0]!.outer.length);
    expect(venue.roofs[1]!.outer).toEqual([[0, 0], [1, 0], [1, 1]]);
  });
  it('refuses sections on a tier that does not exist', () => {
    expect(() => compileVenue({ ...file, sections: [{ ...file.sections[0]!, tierId: 'up' }] })).toThrow(/unknown tier "up"/);
  });
});
