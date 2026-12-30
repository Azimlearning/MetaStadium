'use client';

import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import type { Venue } from '@metastadium/geometry';
import { usePlan } from '@/lib/plan';
import { BAND_TEXT, clampRow, describeSeat, getTarget, middleRow, rowName, seatHref } from '@/lib/seat';
import { seatSunShare, sunWindow } from '@/lib/sun';
import { getBlock, getVenue } from '@/lib/venues';
import { Figure } from './Metric';
import { QuerySync } from './QuerySync';
import { RowSlider } from './RowSlider';
import { SeatPicture } from './SeatPicture';
import { TargetPicker } from './TargetPicker';
import { depressionText } from './Verdict';

interface Choice { blockId: string; row: number }

function useSide(venue: Venue, choice: Choice, targetId: string) {
  const { event } = usePlan();
  const block = getBlock(venue, choice.blockId)!;
  const seat = useMemo(() => describeSeat(venue, block, choice.row, targetId), [venue, block, choice.row, targetId]);
  const sun = useMemo(() => seatSunShare(venue, seat.eye, event && sunWindow(venue, event)), [venue, seat, event]);
  return { block, seat, sun, name: `${block.label}, row ${rowName(venue, choice.row)}` };
}
type Side = ReturnType<typeof useSide>;

function Column({ venue, side, choice, onChange, label }: { venue: Venue; side: Side; choice: Choice; onChange: (c: Choice) => void; label: string }) {
  const id = useId();
  const at = side.seat.target.id === venue.targets[0]!.id ? '' : `&at=${side.seat.target.id}`;
  return (
    <section className="flex flex-col gap-4" aria-label={`${label}: ${side.name}`}>
      <label htmlFor={id} className="label">{label}</label>
      <select id={id} className="field" value={choice.blockId} onChange={(e) => onChange({ blockId: e.target.value, row: clampRow(getBlock(venue, e.target.value)!, choice.row) })}>
        {venue.tiers.map((tier) => (
          <optgroup key={tier.id} label={tier.label}>
            {venue.blocks.filter((b) => b.tierId === tier.id).map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
          </optgroup>
        ))}
      </select>
      <SeatPicture venue={venue} block={side.block} seat={side.seat} className="h-56 sm:h-72" />
      <RowSlider venue={venue} block={side.block} row={choice.row} distanceM={side.seat.metrics.distanceM} onChange={(row) => onChange({ ...choice, row })} />
      <Link className="text-link inline-flex min-h-11 items-center self-start" href={`${seatHref(venue.id, choice.blockId, choice.row)}${at}`}>Open {side.name}</Link>
    </section>
  );
}

/** Positive when `a` is better, negative when `b` is, 0 when it is a tie or a matter of taste. */
interface Line { label: string; text: (s: Side) => string; better: number }

export function Compare({ venueId }: { venueId: string }) {
  const venue = getVenue(venueId)!;
  const first = venue.blocks[0]!;
  const opposite = venue.blocks[Math.floor(venue.blocks.filter((b) => b.tierId === first.tierId).length / 4)]!;
  const [a, setA] = useState<Choice>({ blockId: first.id, row: middleRow(first) });
  const [b, setB] = useState<Choice>({ blockId: opposite.id, row: middleRow(opposite) });
  const [targetId, setTargetId] = useState(venue.targets[0]!.id);
  const [left, right] = [useSide(venue, a, targetId), useSide(venue, b, targetId)];

  const read = (q: URLSearchParams, key: string, set: (c: Choice) => void) => {
    const block = getBlock(venue, q.get(key) ?? '');
    if (block) set({ blockId: block.id, row: clampRow(block, Number(q.get(`r${key}`) || NaN)) });
  };
  const cText = ({ seat }: Side) => (seat.eyeInFront ? `${Math.round(seat.metrics.cValueMm)} mm, ${BAND_TEXT[seat.metrics.cValueBand]}` : 'Nobody ahead');
  const cScore = ({ seat }: Side) => (seat.eyeInFront ? Math.round(seat.metrics.cValueMm) : Infinity);
  const metres = (s: Side) => Math.round(s.seat.metrics.distanceM);
  const compare = (x: number, y: number) => (x === y ? 0 : x - y);

  const lines: Line[] = [
    { label: `Distance to ${left.seat.target.label.toLowerCase()}`, text: (s) => `${metres(s)} m`, better: compare(metres(right), metres(left)) },
    { label: 'Viewing angle', text: (s) => depressionText(s.seat.metrics.depressionAngleDeg), better: 0 },
    { label: 'Position', text: (s) => s.seat.position, better: 0 },
    { label: 'C-value', text: cText, better: compare(cScore(left), cScore(right)) },
  ];
  if (venue.type === 'outdoor_bowl') {
    lines.push({ label: 'Under the roof', text: (s) => (s.seat.underRoof ? 'Yes' : 'No'), better: Number(left.seat.underRoof) - Number(right.seat.underRoof) });
  }
  if (left.sun !== null && right.sun !== null) {
    const pct = (s: Side) => Math.round(s.sun! * 100);
    lines.push({ label: 'Event time in direct sun', text: (s) => `${pct(s)}%`, better: compare(pct(right), pct(left)) });
  }
  if (left.seat.nearestGate && right.seat.nearestGate) {
    const gate = (s: Side) => Math.round(s.seat.nearestGate!.distanceM);
    lines.push({ label: 'Nearest gate, straight line', text: (s) => `${s.seat.nearestGate!.gate.label}, ${gate(s)}\u00a0m`, better: compare(gate(right), gate(left)) });
  }

  const cell = (side: Side, line: Line, wins: boolean) => (
    <td className="py-3 pr-3 align-top">
      <Figure estimated className={wins ? 'text-good' : line.better !== 0 ? 'text-text-dim' : ''}>{line.text(side)}</Figure>
      {wins && <span className="block text-xs text-good">better</span>}
    </td>
  );

  return (
    <div className="flex flex-col gap-8">
      <QuerySync
        values={{ a: a.blockId, ra: String(a.row), b: b.blockId, rb: String(b.row), at: targetId === venue.targets[0]!.id ? null : targetId }}
        onRead={(q) => {
          read(q, 'a', setA);
          read(q, 'b', setB);
          setTargetId(getTarget(venue, q.get('at')).id);
          // Arriving with one seat: do not compare it with itself.
          if (!q.has('b') && q.get('a') === opposite.id) setB({ blockId: first.id, row: middleRow(first) });
        }}
      />
      <TargetPicker venue={venue} targetId={targetId} onChange={setTargetId} />
      <div className="grid gap-8 md:grid-cols-2" data-tour="compare-picks">
        <Column venue={venue} side={left} choice={a} onChange={setA} label="First seat" />
        <Column venue={venue} side={right} choice={b} onChange={setB} label="Second seat" />
      </div>
      <table data-tour="compare-table" className="w-full table-fixed text-left text-sm sm:text-base">
        <caption className="mb-3 text-left font-display text-lg">Side by side</caption>
        <thead>
          <tr className="border-b border-border-strong align-bottom">
            <td className="py-2" />
            <th scope="col" className="py-2 pr-3 font-medium">{left.name}</th>
            <th scope="col" className="py-2 font-medium">{right.name}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.label} className="border-b border-border">
              <th scope="row" className="py-3 pr-3 align-top font-normal text-text-dim">{line.label}</th>
              {cell(left, line, line.better > 0)}
              {cell(right, line, line.better < 0)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
