import { describe, expect, it } from 'vitest';
import { cValue, cValueBand } from '../src/cValue.js';

describe('cValue', () => {
  it('hand-computed: D=10, N=0.5, T=1, R=2 → 3/11 m = 272.7272… mm', () => {
    // C = (D*(N+R))/(D+T) - R = (10*2.5)/11 - 2 = 25/11 - 2 = 3/11 m
    // 3/11 * 1000 = 272.7272727... mm
    expect(cValue(10, 0.5, 1, 2)).toBeCloseTo(272.727, 2);
  });

  it('hand-computed: D=30, N=0.35, T=0.85, R=15 → ≈ -72.93 mm (poor, negative)', () => {
    // C = (30*(0.35+15))/(30+0.85) - 15 = 460.5/30.85 - 15 = 14.927066… - 15
    //   = -0.072934 m = -72.934 mm
    expect(cValue(30, 0.35, 0.85, 15)).toBeCloseTo(-72.93, 1);
  });

  it('D=0 degenerates to -R (eye at the point of focus), in mm: -2000', () => {
    // metres = (0*(N+R))/(0+T) - R = -R = -2m → cValue returns mm, so -2000.
    expect(cValue(0, 0.5, 1, 2)).toBeCloseTo(-2000, 9);
  });
});

describe('cValueBand', () => {
  it.each([
    [-72.93, 'poor'], [59.99, 'poor'], [60, 'acceptable'], [89.99, 'acceptable'],
    [90, 'good'], [119.99, 'good'], [120, 'excellent'],
  ])('%d mm → %s', (mm, band) => expect(cValueBand(mm)).toBe(band));
});
