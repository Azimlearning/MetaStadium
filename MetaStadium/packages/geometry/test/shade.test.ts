import { describe, expect, it } from 'vitest';
import { isShaded, isUnderRoof } from '../src/shade.js';
import type { Point2, Rim, Roof } from '../src/types.js';

const square = (h: number): Point2[] => [[-h, -h], [h, -h], [h, h], [-h, h]];

// A 200 × 200 m roof at 30 m with a 100 × 100 m opening over the pitch.
const ring: Roof = { outer: square(100), inner: square(50), y: 30 };
const DEG = Math.PI / 180;
/** Sun due +X at the given altitude. */
const sunAlongX = (altitude: number) => [Math.cos(altitude * DEG), Math.sin(altitude * DEG), 0] as const;

describe('isUnderRoof', () => {
  it('covers the ring but not the opening or the outside', () => {
    expect(isUnderRoof([75, 0], ring)).toBe(true);
    expect(isUnderRoof([10, 10], ring)).toBe(false);
    expect(isUnderRoof([120, 0], ring)).toBe(false);
  });
});

describe('isShaded: roof', () => {
  it('overhead sun: shaded under the ring, lit under the opening', () => {
    expect(isShaded([75, 10, 0], [0, 1, 0], [ring])).toBe(true);
    expect(isShaded([0, 10, 0], [0, 1, 0], [ring])).toBe(false);
  });

  it('45° sun comes in through the opening onto the far stand', () => {
    // Seat at x = -60, 10 m up; the roof is 20 m higher, so at 45° the ray
    // reaches it 20 m further along: x = -40, inside the opening → lit.
    expect(isShaded([-60, 10, 0], sunAlongX(45), [ring])).toBe(false);
    // From x = -80 it reaches x = -60, which is roof → shaded.
    expect(isShaded([-80, 10, 0], sunAlongX(45), [ring])).toBe(true);
  });

  it('ignores a roof below the seat', () => {
    expect(isShaded([75, 40, 0], [0, 1, 0], [ring])).toBe(false);
  });
});

describe('isShaded: the stand on the sunny side', () => {
  // Back edge at x = 100, 40 m high. From x = -100, y = 0 it is 200 m away,
  // so it hides the sun below atan(40/200) = 11.31°.
  const rim: Rim = { outline: square(100), topY: 40 };
  it('hides the sun below 11.31° and not above', () => {
    expect(isShaded([-99.999, 0, 0], sunAlongX(11), [], rim)).toBe(true);
    expect(isShaded([-99.999, 0, 0], sunAlongX(12), [], rim)).toBe(false);
  });
  it('protects nearer seats from a higher sun: 50 m away → 38.66°', () => {
    expect(isShaded([50, 0, 0], sunAlongX(38), [], rim)).toBe(true);
    expect(isShaded([50, 0, 0], sunAlongX(39), [], rim)).toBe(false);
  });
});

it('a set sun lights nothing', () => {
  expect(isShaded([0, 10, 0], sunAlongX(-1), [])).toBe(true);
});
