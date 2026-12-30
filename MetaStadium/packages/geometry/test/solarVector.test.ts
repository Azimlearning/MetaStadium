import { describe, expect, it } from 'vitest';
import { suncalcAzimuthToCompassDeg, sunDirection } from '../src/solarVector.js';

const HALF_PI = Math.PI / 2;

describe('suncalcAzimuthToCompassDeg', () => {
  it.each([
    ['south', 0, 180],
    ['west', HALF_PI, 270],
    ['east', -HALF_PI, 90],
  ])('%s', (_name, azimuth, compass) => {
    expect(suncalcAzimuthToCompassDeg(azimuth)).toBeCloseTo(compass, 9);
  });
});

describe('sunDirection', () => {
  // +X is the bearing the venue points along; +Z is 90° clockwise from it.
  it.each([
    // name, suncalc azimuth, venue bearing, expected [x, y, z]
    ['+X north, sun in the south → -X', 0, 0, [-1, 0, 0]],
    ['+X north, sun in the east → +Z', -HALF_PI, 0, [0, 0, 1]],
    ['+X north, sun in the west → -Z', HALF_PI, 0, [0, 0, -1]],
    ['+X east, sun in the east → +X', -HALF_PI, 90, [1, 0, 0]],
    ['+X east, sun in the south → +Z', 0, 90, [0, 0, 1]],
  ] as const)('%s', (_name, azimuth, bearing, expected) => {
    const d = sunDirection(0, azimuth, bearing);
    expected.forEach((v, i) => expect(d[i]).toBeCloseTo(v, 9));
  });

  it('30° up in the east: horizontal part cos 30° = 0.8660, height sin 30° = 0.5', () => {
    const d = sunDirection(Math.PI / 6, -HALF_PI, 0);
    expect(d[1]).toBeCloseTo(0.5, 9);
    expect(d[2]).toBeCloseTo(0.8660254, 6);
  });
});
