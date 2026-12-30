import { describe, expect, it } from 'vitest';
import {
  depressionAngleDeg,
  distance3,
  horizontalOffsetDeg,
  nearestFieldPoint,
  offsetLabel,
  sightlineMetrics,
} from '../src/sightlineMetrics.js';

describe('distance3', () => {
  it('hand-computed: eye (0,10,0) to target (0,0,20) → √(10²+20²) = √500', () => {
    expect(distance3([0, 10, 0], [0, 0, 20])).toBeCloseTo(Math.sqrt(500), 9);
  });
});

describe('depressionAngleDeg', () => {
  it('hand-computed: eye (0,10,0), target (0,0,20) → atan(10/20) ≈ 26.565°', () => {
    // horizontal = 20, vertical = 10, atan(0.5) rad ≈ 0.463648 rad ≈ 26.565°
    expect(depressionAngleDeg([0, 10, 0], [0, 0, 20])).toBeCloseTo(26.565, 2);
  });

  it('is 0° when eye and target are level', () => {
    expect(depressionAngleDeg([0, 5, 0], [0, 5, 30])).toBeCloseTo(0, 9);
  });
});

describe('offsetLabel', () => {
  it.each([
    [[0, 5, 50], 'halfway'],
    [[-17, 5, 50], 'halfway'], // a third of 105 m is 17.5 m either way
    [[18, 5, -50], 'off_halfway'],
    [[52, 5, 90], 'off_halfway'],
    [[83, 20, 88], 'corner'], // past the goal line and outside the touchline
    [[-83, 20, 33], 'behind_goal'],
  ] as const)('%j is %s on a 105 x 68 m pitch', (eye, label) => expect(offsetLabel(eye, 105, 68)).toBe(label));
});

describe('horizontalOffsetDeg', () => {
  it('eye directly off the pitch centre on the Z axis → 90°', () => {
    // vector target-eye = (0,0,0) - (0,5,-50) → XZ = (0, 50) → atan2(50,0) = 90°
    const deg = horizontalOffsetDeg([0, 5, -50], [0, 0, 0]);
    expect(deg).toBeCloseTo(90, 9);
  });

  it('eye behind the goal along the +X axis → 0°', () => {
    // vector target-eye = (0,0,0) - (60,5,0) → XZ = (-60, 0) → atan2(0,-60) = 180°, folded to 0°
    const deg = horizontalOffsetDeg([60, 5, 0], [0, 0, 0]);
    expect(deg).toBeCloseTo(0, 9);
  });
});

describe('nearestFieldPoint', () => {
  it('is the near touchline beside the pitch, and the corner flag diagonally', () => {
    expect(nearestFieldPoint([10, 5, 50], 105, 68)).toEqual([10, 0, 34]);
    expect(nearestFieldPoint([-90, 5, -60], 105, 68)).toEqual([-52.5, 0, -34]);
  });
});

describe('sightlineMetrics', () => {
  const PITCH = { lengthM: 105, widthM: 68 };

  it('hand-computed: eye 50 m to the side, 3.7 m up, over a 68 m wide pitch', () => {
    // distance to centre = √(3.7² + 50²) = 50.137; down atan(3.7/50) = 4.232°.
    // The near touchline is 50 - 34 = 16 m away and 3.7 m down. The eye in front
    // is 15.15 m away and 3.35 m up, where my line is at 3.7 × 15.15 / 16 = 3.50344 m:
    //   3.50344 - 3.35 = 153.4 mm above it.
    const eye = [0, 3.7, 50] as const;
    const m = sightlineMetrics(eye, [0, 0, 0], 0.35, 0.85, nearestFieldPoint(eye, 105, 68), PITCH);
    expect(m.distanceM).toBeCloseTo(50.137, 2);
    expect(m.depressionAngleDeg).toBeCloseTo(4.232, 2);
    expect(m.offsetLabel).toBe('halfway');
    expect(m.cValueMm).toBeCloseTo(153.4, 1);
    expect(m.cValueBand).toBe('excellent');
  });

  it('position is relative to the pitch centre whatever you are looking at', () => {
    // Behind the +X goal, looking at the far goal.
    const m = sightlineMetrics([90, 5, 0], [-52.5, 0, 0], 0.35, 0.85, [52.5, 0, 0], PITCH);
    expect(m.offsetLabel).toBe('behind_goal');
    expect(m.distanceM).toBeCloseTo(Math.hypot(142.5, 5), 9);
  });
});
