'use client';

import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Block, Venue } from '@metastadium/geometry';
import { BG } from '@/lib/colors';
import { buildStands, paintBlock, paintStands } from './stands';
import { Field, Lights, Roof } from './Venue3D';

const FOV = 45;

function Orbit({ size }: { size: number }) {
  const { camera, gl, invalidate } = useThree();
  const aspect = useThree((s) => s.size.width / s.size.height);
  useEffect(() => {
    // Far enough back for the long side to fit, whatever shape the picture is.
    const halfWidth = Math.tan((FOV / 2) * (Math.PI / 180)) * Math.min(aspect, 1.6);
    camera.position.set(-0.17, 0.67, 0.72).multiplyScalar((size * 1.25) / halfWidth);
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enablePan = false;
    controls.enableZoom = false; // the wheel belongs to the page
    controls.minPolarAngle = 0.15;
    controls.maxPolarAngle = 1.35;
    controls.addEventListener('change', () => invalidate());
    // OrbitControls takes every touch; give vertical swipes back to the page.
    gl.domElement.style.touchAction = 'pan-y';
    controls.update();
    return () => controls.dispose();
  }, [camera, gl, invalidate, size, aspect]);
  return null;
}

function SelectableStands({ venue, colorOf, onHover, onSelect }: {
  venue: Venue;
  colorOf: (block: Block) => string;
  onHover: (block: Block | null) => void;
  onSelect: (block: Block) => void;
}) {
  const { invalidate, gl } = useThree();
  const stands = useMemo(() => buildStands(venue), [venue]);
  const [hovered, setHovered] = useState(-1);

  useEffect(() => () => stands.geometry.dispose(), [stands]);
  useEffect(() => {
    paintStands(stands, venue, colorOf);
    invalidate();
  }, [stands, venue, colorOf, invalidate]);
  useEffect(() => {
    onHover(venue.blocks[hovered] ?? null);
    gl.domElement.style.cursor = hovered >= 0 ? 'pointer' : 'grab';
    if (hovered < 0) return;
    paintBlock(stands, venue, hovered, '#E6EAEF');
    invalidate();
    return () => {
      paintBlock(stands, venue, hovered, colorOf(venue.blocks[hovered]!));
      invalidate();
    };
  }, [hovered, stands, venue, colorOf, onHover, invalidate, gl]);

  const at = (e: ThreeEvent<PointerEvent | MouseEvent>) => stands.blockAtFace(e.faceIndex ?? -1);
  return (
    <mesh
      geometry={stands.geometry}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse' && e.buttons === 0) setHovered(at(e));
      }}
      onPointerOut={() => setHovered(-1)}
      onClick={(e) => {
        const block = venue.blocks[at(e)];
        // `delta` is how far the pointer travelled: a drag to orbit is not a click.
        if (block && e.delta < 6) onSelect(block);
      }}
    >
      <meshStandardMaterial vertexColors side={THREE.DoubleSide} />
    </mesh>
  );
}

export default function BowlScene({ venue, colorOf, onHover, onSelect }: {
  venue: Venue;
  colorOf: (block: Block) => string;
  onHover: (block: Block | null) => void;
  onSelect: (block: Block) => void;
}) {
  const size = venue.buildingHalfExtentsM[0];
  return (
    <Canvas frameloop="demand" dpr={[1, 1.75]} camera={{ fov: FOV, near: 1, far: 3000 }} aria-hidden>
      <color attach="background" args={[BG]} />
      <Lights />
      <Orbit size={size} />
      <Field venue={venue} />
      <SelectableStands venue={venue} colorOf={colorOf} onHover={onHover} onSelect={onSelect} />
      <Roof venue={venue} opacity={0.14} />
    </Canvas>
  );
}
