'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { updatePlan } from '@/lib/plan';
import { clampRow, compareHref, describeSeat, getTarget, middleRow, straightLineM } from '@/lib/seat';
import { requireSeat } from '@/lib/venues';
import { BlockReports } from './BlockReports';
import { Figure } from './Metric';
import { QuerySync } from './QuerySync';
import { RowSlider } from './RowSlider';
import { SaveSeat } from './SaveSeat';
import { SeatPicture } from './SeatPicture';
import { SunTimeline } from './SunTimeline';
import { TargetPicker } from './TargetPicker';
import { Verdict } from './Verdict';

export function SeatPage({ venueId, blockId }: { venueId: string; blockId: string }) {
  const { venue, block } = requireSeat(venueId, blockId);
  const [row, setRow] = useState(middleRow(block));
  const [targetId, setTargetId] = useState(venue.targets[0]!.id);
  const seat = useMemo(() => describeSeat(venue, block, row, targetId), [venue, block, row, targetId]);
  useEffect(() => updatePlan({ lookedUpBlock: true }), []);

  const at = targetId === venue.targets[0]!.id ? null : targetId;
  const moveRow = (next: number) => {
    setRow(next);
    updatePlan({ movedRow: true });
  };

  return (
    <div className="flex flex-col gap-6">
      <QuerySync
        values={{ row: String(row), at }}
        onRead={(q) => {
          setRow(q.has('row') ? clampRow(block, Number(q.get('row') || NaN)) : middleRow(block));
          setTargetId(getTarget(venue, q.get('at')).id);
        }}
      />
      <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-4">
          <SeatPicture venue={venue} block={block} seat={seat} className="h-[45vh] min-h-64 lg:h-[30rem]" />
          <RowSlider venue={venue} block={block} row={row} distanceM={seat.metrics.distanceM} onChange={moveRow} />
        </div>
        <div className="flex flex-col gap-4">
          <Verdict venue={venue} block={block} seat={seat} />
          <ul className="flex flex-wrap gap-2 text-sm">
            <li className="rounded-sm border border-border px-3 py-1.5">
              {venue.type === 'indoor_arena' ? 'Indoors' : <Figure estimated className="font-body">{seat.underRoof ? 'Under the roof' : 'Open to rain and sun'}</Figure>}
            </li>
          </ul>
          <TargetPicker venue={venue} targetId={targetId} onChange={setTargetId} />
          <div className="flex flex-wrap gap-3">
            <SaveSeat seat={{ venueId, blockId: block.id, row }} />
            <Link className="btn" href={compareHref({ venueId, blockId: block.id, row }, undefined, at)}>Compare with another</Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="panel p-4 md:col-span-2" aria-labelledby="sun"><h2 id="sun" className="mb-3 font-display text-lg">Sun and shade</h2><SunTimeline venue={venue} eye={seat.eye} /></section>
        <div className="flex flex-col gap-4">
          <section className="panel p-4" aria-labelledby="reports"><h2 id="reports" className="mb-3 font-display text-lg">Anything in the way?</h2><BlockReports venueId={venueId} blockId={block.id} /></section>
          <section className="panel p-4" aria-labelledby="exit">
            <h2 id="exit" className="mb-3 font-display text-lg">Getting out</h2>
            {seat.nearestGate || venue.station ? (
              <ul className="flex flex-col gap-1.5">
                {seat.nearestGate && <li>{seat.nearestGate.gate.label}: <Figure estimated>{Math.round(seat.nearestGate.distanceM)} m</Figure></li>}
                {venue.station && <li>{venue.station.name}: <Figure estimated>{Math.round(straightLineM(seat.eye, venue.station.position) / 10) * 10} m</Figure></li>}
              </ul>
            ) : <p>We have no mapped gates or station for this venue.</p>}
            <p className="mt-2 text-sm text-text-dim">
              {(seat.nearestGate || venue.station) && 'Straight lines, so the walk is longer. '}Go in by the gate printed on your ticket.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
