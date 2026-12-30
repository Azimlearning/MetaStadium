'use client';

import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Point3, Venue } from '@metastadium/geometry';
import { BG, TIER_COLORS } from '@/lib/colors';
import { buildStands, paintStands } from './stands';
import { Field, Lights, Roof } from './Venue3D';

export interface Look {
  yaw: number;
  pitch: number;
}

const FOV = 65;

/**
 * The camera never leaves the seat: moving rows moves the eye, dragging only
 * turns the head. The head turn is kept relative to the target, so sliding
 * through rows keeps whatever you were looking at.
 */
function SeatCamera({ eye, target, look }: { eye: Point3; target: Point3; look: Look }) {
  const { camera, invalidate } = useThree();
  useEffect(() => {
    const [dx, dy, dz] = [target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]];
    const yaw = Math.atan2(dx, dz) + look.yaw;
    const pitch = Math.max(-1.5, Math.min(1.5, Math.atan2(dy, Math.hypot(dx, dz)) + look.pitch));
    camera.position.set(...eye);
    camera.lookAt(
      eye[0] + Math.sin(yaw) * Math.cos(pitch),
      eye[1] + Math.sin(pitch),
      eye[2] + Math.cos(yaw) * Math.cos(pitch)
    );
    invalidate();
  }, [camera, invalidate, eye, target, look]);
  return null;
}

/** Drag anywhere on the picture to look around. */
function DragToLook({ onDrag }: { onDrag: (dx: number, dy: number) => void }) {
  const { gl } = useThree();
  const latest = useRef(onDrag);
  latest.current = onDrag;
  useEffect(() => {
    const el = gl.domElement;
    let last: { x: number; y: number } | null = null;
    // Sideways drags turn the head; vertical ones are left to scroll the page on touch.
    el.style.touchAction = 'pan-y';
    el.style.cursor = 'grab';
    const down = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
      el.style.cursor = 'grabbing';
    };
    const move = (e: PointerEvent) => {
      if (!last) return;
      latest.current(e.clientX - last.x, e.clientY - last.y);
      last = { x: e.clientX, y: e.clientY };
    };
    const up = () => {
      last = null;
      el.style.cursor = 'grab';
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [gl]);
  return null;
}

function Stands({ venue }: { venue: Venue }) {
  const { invalidate } = useThree();
  const stands = useMemo(() => {
    const built = buildStands(venue);
    paintStands(built, venue, (block) => TIER_COLORS[venue.tiers.findIndex((t) => t.id === block.tierId)]!);
    return built;
  }, [venue]);
  useEffect(() => {
    invalidate();
    return () => stands.geometry.dispose();
  }, [stands, invalidate]);
  return (
    <mesh geometry={stands.geometry}>
      <meshStandardMaterial vertexColors side={THREE.DoubleSide} color="#7A8794" />
    </mesh>
  );
}

/** The three people one row down: heads at their real place and size, on plain shoulders. */
function HeadsInFront({ eye, front, seatWidth }: { eye: Point3; front: Point3; seatWidth: number }) {
  const [dx, dz] = [front[0] - eye[0], front[2] - eye[2]];
  const len = Math.hypot(dx, dz) || 1;
  const side = [(-dz / len) * seatWidth, (dx / len) * seatWidth] as const;
  return (
    <>
      {[-1, 0, 1].map((i) => (
        <group key={i} position={[front[0] + side[0] * i, front[1], front[2] + side[1] * i]}>
          <mesh>
            <sphereGeometry args={[0.11, 20, 16]} />
            <meshStandardMaterial color="#5F6C79" />
          </mesh>
          <mesh position={[0, -0.48, 0]}>
            <capsuleGeometry args={[0.19, 0.35, 6, 16]} />
            <meshStandardMaterial color="#3B4651" />
          </mesh>
        </group>
      ))}
    </>
  );
}

export default function SeatScene({ venue, eye, eyeInFront, seatWidth, target, isStage, look, onLook }: {
  venue: Venue;
  eye: Point3;
  eyeInFront: Point3 | null;
  seatWidth: number;
  target: Point3;
  isStage: boolean;
  look: Look;
  onLook: (change: Look) => void;
}) {
  return (
    <Canvas frameloop="demand" dpr={[1, 1.75]} camera={{ fov: FOV, near: 0.1, far: 600, position: [...eye] }} aria-hidden>
      <color attach="background" args={[BG]} />
      <Lights />
      <SeatCamera eye={eye} target={target} look={look} />
      <DragToLook onDrag={(dx, dy) => onLook({ yaw: dx * 0.004, pitch: dy * 0.004 })} />
      <Field venue={venue} stage={isStage ? target : undefined} personAt={target} />
      <Stands venue={venue} />
      <Roof venue={venue} opacity={1} />
      {eyeInFront && <HeadsInFront eye={eye} front={eyeInFront} seatWidth={seatWidth} />}
    </Canvas>
  );
}
