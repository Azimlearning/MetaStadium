'use client';

import { lazy, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { Block, Venue } from '@metastadium/geometry';
import type { SeatView } from '@/lib/seat';
import { getTier } from '@/lib/venues';
import { BowlPlan } from './BowlPlan';
import { Scene3D } from './Scene3D';
import type { Look } from './scene/SeatScene';

const SeatScene = lazy(() => import('./scene/SeatScene'));

const AHEAD: Look = { yaw: 0, pitch: 0 };
const KEYS: Record<string, Look> = {
  ArrowLeft: { yaw: 0.1, pitch: 0 },
  ArrowRight: { yaw: -0.1, pitch: 0 },
  ArrowUp: { yaw: 0, pitch: 0.06 },
  ArrowDown: { yaw: 0, pitch: -0.06 },
};
const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));

/** The view from a seat. `overlay` sits on top of the picture and takes the pointer. */
export function SeatPicture({ venue, block, seat, className, overlay }: {
  venue: Venue;
  block: Block;
  seat: SeatView;
  className: string;
  overlay?: ReactNode;
}) {
  const [look, setLook] = useState(AHEAD);
  const turn = (by: Look) => setLook((l) => ({ yaw: clamp(l.yaw + by.yaw, 2.4), pitch: clamp(l.pitch + by.pitch, 0.9) }));
  const turned = look.yaw !== 0 || look.pitch !== 0;

  const onKeyDown = (e: KeyboardEvent) => {
    const by = KEYS[e.key];
    if (!by) return;
    e.preventDefault();
    turn(by);
  };

  return (
    <div className={`panel relative overflow-hidden ${className}`} data-tour="seat-view">
      <div
        className="absolute inset-0 focus-visible:outline-offset-[-3px]"
        tabIndex={overlay ? undefined : 0}
        role={overlay ? undefined : 'group'}
        aria-label={`Computer drawing of the view from ${block.label}. Arrow keys look around.`}
        onKeyDown={overlay ? undefined : onKeyDown}
      >
        <Scene3D
          plan={<BowlPlan venue={venue} highlight={block.id} seat={seat.eye} target={seat.target.point} title={`Plan of ${venue.name} showing ${block.label}`} className="absolute inset-0 h-full w-full p-3" />}
        >
          <SeatScene
            venue={venue}
            eye={seat.eye}
            eyeInFront={seat.eyeInFront}
            seatWidth={getTier(venue, block).seatWidth}
            target={seat.target.point}
            isStage={seat.target.kind === 'stage'}
            look={look}
            onLook={turn}
          />
        </Scene3D>
      </div>
      {overlay ?? (turned && (
        <button type="button" className="btn absolute right-2 top-2 bg-bg/80" onClick={() => setLook(AHEAD)}>
          Face the {seat.target.kind === 'stage' ? 'stage' : 'field'}
        </button>
      ))}
    </div>
  );
}
