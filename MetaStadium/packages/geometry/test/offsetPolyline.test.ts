import { describe, expect, it } from 'vitest';
import { offsetPolyline, pointBehind, polylineLength } from '../src/offsetPolyline.js';

describe('offsetPolyline', () => {
  it('offsets a 10×10 CCW square outward by 2, by hand', () => {
    // Square (0,0)→(10,0)→(10,10)→(0,10), shoelace area = +100 → CCW.
    // Each edge's outward normal is worked by hand in the file comment;
    // offsetting every edge by 2 and mitring the corners gives:
    //   bottom edge  z=0  → z=-2
    //   right edge   x=10 → x=12
    //   top edge     z=10 → z=12
    //   left edge    x=0  → x=-2
    // and the four mitred corners are exactly where those offset lines cross.
    const square: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]];
    const result = offsetPolyline(square, 2);

    expect(result[0]![0]).toBeCloseTo(-2, 9);
    expect(result[0]![1]).toBeCloseTo(-2, 9);
    expect(result[1]![0]).toBeCloseTo(12, 9);
    expect(result[1]![1]).toBeCloseTo(-2, 9);
    expect(result[2]![0]).toBeCloseTo(12, 9);
    expect(result[2]![1]).toBeCloseTo(12, 9);
    expect(result[3]![0]).toBeCloseTo(-2, 9);
    expect(result[3]![1]).toBeCloseTo(12, 9);
  });

  it('offsetting by 0 returns the same shape', () => {
    const square: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]];
    expect(offsetPolyline(square, 0)).toEqual(square);
  });

  it('rejects fewer than 3 points', () => {
    expect(() => offsetPolyline([[0, 0], [1, 1]], 1)).toThrow(RangeError);
  });
});

describe('polylineLength', () => {
  it('sums a closed square perimeter by hand: 4 × 10 = 40', () => {
    const square: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]];
    expect(polylineLength(square)).toBeCloseTo(40, 9);
  });
});

describe('pointBehind', () => {
  const square: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]];
  it('steps straight back from the point on the outline, and wraps', () => {
    // 15 m round is the middle of the second side, (10, 5). 2 m behind: (12, 5).
    for (const arc of [15, 55, -25]) {
      const p = pointBehind(square, 2, arc);
      expect(p[0]).toBeCloseTo(12, 9);
      expect(p[1]).toBeCloseTo(5, 9);
    }
  });
  it('refuses an outline with a repeated point', () => {
    expect(() => pointBehind([[0, 0], [0, 0], [10, 0], [10, 10]], 1, 0)).toThrow(RangeError);
  });
});
