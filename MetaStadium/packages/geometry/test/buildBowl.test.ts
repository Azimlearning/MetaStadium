import { describe, expect, it } from 'vitest';
import { buildTierRows, expandSections, seatPosition, seatsPerRow } from '../src/buildBowl.js';
import type { TierSpec } from '../src/types.js';

// A 10 × 10 square tier, chosen so every number is hand-checkable.
const tier: TierSpec = {
  id: 'test',
  rows: 3,
  rowRun: 1,
  rowRise: 0.4,
  baseY: 1,
  seatWidth: 0.5,
  eyeHeight: 1.2,
  footprint: [[0, 0], [10, 0], [10, 10], [0, 10]],
};

describe('buildTierRows', () => {
  it('raises each row and lengthens it as it steps back', () => {
    const rows = buildTierRows(tier);
    expect(rows.map((r) => Number(r.y.toFixed(9)))).toEqual([2.2, 2.6, 3.0]);
    // Offset 0, 1, 2 m each side: squares of 10, 12 and 14 m → 40, 48, 56 m round.
    expect(rows.map((r) => Number(r.length.toFixed(9)))).toEqual([40, 48, 56]);
    expect(seatsPerRow(tier, rows[1]!)).toBe(96); // 48 m / 0.5 m
  });
});

describe('seatPosition', () => {
  it('row 2, 5 m along the front row → directly behind the middle of that side', () => {
    // 5 m along (0,0)→(10,0) is its midpoint. Row 2's side runs (-1,-1)→(11,-1),
    // midpoint (5,-1). y = 1 + 0.4 + 1.2 = 2.6.
    const [x, y, z] = seatPosition(tier, 1, 5);
    expect(x).toBeCloseTo(5, 9);
    expect(y).toBeCloseTo(2.6, 9);
    expect(z).toBeCloseTo(-1, 9);
  });

  it('stays in the same wedge on the last side, where the old drift was worst', () => {
    // 35 m along the front row is the middle of the fourth side, (0, 5).
    // Row 3 sits 2 m behind it at (-2, 5).
    const [x, , z] = seatPosition(tier, 2, 35);
    expect(x).toBeCloseTo(-2, 9);
    expect(z).toBeCloseTo(5, 9);
  });

  it('wraps, so a block may start before the first vertex', () => {
    expect(seatPosition(tier, 0, -5)).toEqual(seatPosition(tier, 0, 35));
  });

  it('rejects rows that do not exist', () => {
    expect(() => seatPosition(tier, 3, 0)).toThrow(RangeError);
    expect(() => seatPosition(tier, -1, 0)).toThrow(RangeError);
  });
});

describe('expandSections', () => {
  it('numbers sections and puts the aisle where the anchor says', () => {
    // 4 sections of 10 m; the aisle between sections 1 and 2 is at arc 0.
    const blocks = expandSections(tier, {
      tierId: 'test', count: 4, labelPrefix: 'Blok', firstNumber: 101, arcZeroSection: 1.5,
    });
    expect(blocks.map((b) => b.label)).toEqual(['Blok 101', 'Blok 102', 'Blok 103', 'Blok 104']);
    expect(blocks.map((b) => [b.arcStartM, b.arcEndM])).toEqual([[-10, 0], [0, 10], [10, 20], [20, 30]]);
    expect(blocks[0]).toMatchObject({ id: '101', rowStart: 1, rowEnd: 3 });
  });
});
