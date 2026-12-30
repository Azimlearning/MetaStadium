'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { Point2, Venue } from '@metastadium/geometry';

const LINE = '#C9D3DC';

/** Points of a circle or part of one, flat on the pitch. */
function arc(cx: number, cz: number, r: number, from = 0, to = Math.PI * 2): Point2[] {
  return Array.from({ length: 33 }, (_, i) => {
    const a = from + ((to - from) * i) / 32;
    return [cx + r * Math.cos(a), cz + r * Math.sin(a)];
  });
}

const rect = (x0: number, z0: number, x1: number, z1: number): Point2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];

/** Football markings use the fixed sizes in the Laws of the Game; the arena shows one badminton court. */
function markings(venue: Venue): Point2[][] {
  const l = venue.field.lengthM / 2;
  const w = venue.field.widthM / 2;
  if (venue.field.type === 'court') {
    const cl = venue.field.focus.lengthM / 2;
    const cw = venue.field.focus.widthM / 2;
    return [rect(-cl, -cw, cl, cw), [[0, -cw], [0, cw]]];
  }
  const boxes = [1, -1].flatMap((s) => {
    const spread = Math.acos((16.5 - 11) / 9.15);
    const facing = s > 0 ? Math.PI : 0;
    return [
      rect(s * l, -20.16, s * (l - 16.5), 20.16),
      rect(s * l, -9.16, s * (l - 5.5), 9.16),
      arc(s * (l - 11), 0, 9.15, facing - spread, facing + spread),
    ];
  });
  return [rect(-l, -w, l, w), [[0, -w], [0, w]], arc(0, 0, 9.15), ...boxes];
}

/** 7.32 × 2.44 m, a size everybody knows, so it doubles as the scale reference. */
function goal(x: number): [number, number, number][] {
  return [[x, 0, -3.66], [x, 2.44, -3.66], [x, 2.44, 3.66], [x, 0, 3.66]];
}

function useLines(venue: Venue) {
  return useMemo(() => {
    const points: number[] = [];
    const add = (line: [number, number, number][]) => {
      for (let i = 0; i < line.length - 1; i++) points.push(...line[i]!, ...line[i + 1]!);
    };
    markings(venue).forEach((line) => add(line.map(([x, z]) => [x, 0.05, z])));
    if (venue.field.type === 'football') [1, -1].forEach((s) => add(goal((s * venue.field.lengthM) / 2)));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return geometry;
  }, [venue]);
}

/** A 1.7 m person at the spot being looked at. */
function Person({ at }: { at: readonly [number, number, number] }) {
  return (
    <mesh position={[at[0], at[1] + 0.85, at[2]]}>
      <capsuleGeometry args={[0.25, 1.2, 4, 8]} />
      <meshBasicMaterial color="#E6EAEF" />
    </mesh>
  );
}

export function Field({ venue, stage, personAt }: {
  venue: Venue;
  /** Draw a generic end stage here. */
  stage?: readonly [number, number, number];
  personAt?: readonly [number, number, number];
}) {
  const lines = useLines(venue);
  useEffect(() => () => lines.dispose(), [lines]);
  const football = venue.field.type === 'football';
  const front = venue.tiers[0]!.footprint;
  const apron = useMemo(() => {
    const shape = new THREE.Shape(front.map(([x, z]) => new THREE.Vector2(x, z)));
    return new THREE.ShapeGeometry(shape);
  }, [front]);
  useEffect(() => () => apron.dispose(), [apron]);

  return (
    <group>
      {/* Shapes are drawn in X/Y; turning them this way maps their Y onto +Z. */}
      <mesh geometry={apron} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <meshBasicMaterial color={football ? '#3A2A24' : '#2A323B'} side={THREE.DoubleSide} />
      </mesh>
      {football && (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[venue.field.lengthM, venue.field.widthM]} />
          <meshBasicMaterial color="#24523A" />
        </mesh>
      )}
      <lineSegments geometry={lines}>
        <lineBasicMaterial color={LINE} />
      </lineSegments>
      {stage && (
        <mesh position={[stage[0], stage[1] / 2, stage[2]]}>
          <boxGeometry args={[12, stage[1], 24]} />
          <meshStandardMaterial color="#8A97A5" />
        </mesh>
      )}
      {personAt && <Person at={personAt} />}
    </group>
  );
}

export function Roof({ venue, opacity }: { venue: Venue; opacity: number }) {
  const parts = useMemo(() => venue.roofs.map((roof) => {
    const shape = new THREE.Shape(roof.outer.map(([x, z]) => new THREE.Vector2(x, z)));
    if (roof.inner) shape.holes.push(new THREE.Path(roof.inner.map(([x, z]) => new THREE.Vector2(x, z))));
    return { y: roof.y, geometry: new THREE.ShapeGeometry(shape) };
  }), [venue]);
  useEffect(() => () => parts.forEach((p) => p.geometry.dispose()), [parts]);

  return (
    <>
      {parts.map((p, i) => (
        <mesh key={i} geometry={p.geometry} rotation={[Math.PI / 2, 0, 0]} position={[0, p.y, 0]} raycast={() => null}>
          <meshBasicMaterial color="#4A5663" side={THREE.DoubleSide} transparent={opacity < 1} opacity={opacity} depthWrite={opacity === 1} />
        </mesh>
      ))}
    </>
  );
}

export function Lights() {
  return (
    <>
      <hemisphereLight args={['#E6EAEF', '#2A323B', 1.6]} />
      <directionalLight position={[60, 160, 90]} intensity={1.4} />
    </>
  );
}
