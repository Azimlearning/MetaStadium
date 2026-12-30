'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { NEAR_GATE_M, findGroupSeating, type GroupFilters } from '@/lib/groupFinder';
import { usePlan } from '@/lib/plan';
import { BAND_TEXT, rowName, seatHref } from '@/lib/seat';
import { sunWindow } from '@/lib/sun';
import { getVenue } from '@/lib/venues';
import { BowlPlan } from './BowlPlan';
import { EventForm } from './EventForm';
import { Figure } from './Metric';

const PAGE = 12;
const MAX_PARTY = 40;

export function GroupFinder({ venueId }: { venueId: string }) {
  const venue = getVenue(venueId)!;
  const outdoor = venue.type === 'outdoor_bowl';
  const { event } = usePlan();
  const [filters, setFilters] = useState<GroupFilters>({ partySize: 4, underRoof: false, shaded: false, nearGate: false, sort: 'closest' });
  const [shown, setShown] = useState(PAGE);
  const window = useMemo(() => (event && outdoor ? sunWindow(venue, event) : null), [event, outdoor, venue]);
  const results = useMemo(() => findGroupSeating(venue, filters, window), [venue, filters, window]);
  const matching = useMemo(() => new Set(results.map((r) => r.block.id)), [results]);

  const set = (change: Partial<GroupFilters>) => {
    setFilters((f) => ({ ...f, ...change }));
    setShown(PAGE);
  };
  const canShade = window !== null && !window.dark;
  const toggle = (key: 'underRoof' | 'shaded' | 'nearGate', label: string, disabled = false) => (
    <label className={`flex min-h-11 items-center gap-3 ${disabled ? 'text-text-dim' : 'cursor-pointer'}`}>
      <input type="checkbox" className="h-5 w-5 accent-accent" checked={filters[key] && !disabled} disabled={disabled} onChange={(e) => set({ [key]: e.target.checked })} />
      {label}
    </label>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[2fr_3fr]">
      <form data-tour="group-filters" className="flex flex-col gap-5" onSubmit={(e) => e.preventDefault()}>
        <div>
          <span className="label" id="party">People sitting together</span>
          <div className="mt-2 flex items-center gap-3" role="group" aria-labelledby="party">
            <button type="button" className="btn w-11 px-0" aria-label="One fewer" disabled={filters.partySize <= 1} onClick={() => set({ partySize: filters.partySize - 1 })}>−</button>
            <output className="tabular-num w-10 text-center text-xl">{filters.partySize}</output>
            <button type="button" className="btn w-11 px-0" aria-label="One more" disabled={filters.partySize >= MAX_PARTY} onClick={() => set({ partySize: filters.partySize + 1 })}>+</button>
          </div>
        </div>
        {outdoor && <EventForm />}
        <fieldset>
          <legend className="label">Only show blocks</legend>
          {outdoor && toggle('underRoof', 'Under the roof')}
          {outdoor && toggle('shaded', canShade ? 'Out of direct sun for the event' : window?.dark ? 'Out of the sun (it has set by then)' : 'Out of the sun (add your event first)', !canShade)}
          {venue.gates.length > 0 && toggle('nearGate', `Within ${NEAR_GATE_M} m of a gate`)}
          {!outdoor && venue.gates.length === 0 && <p className="mt-2 text-sm text-text-dim">Nothing to filter here: it is all indoors and we have no mapped gates.</p>}
        </fieldset>
        <label className="flex flex-col gap-2">
          <span className="label">Best first</span>
          <select className="field" value={filters.sort} onChange={(e) => set({ sort: e.target.value as GroupFilters['sort'] })}>
            <option value="closest">Closest to the centre</option>
            <option value="sightline">Best view over heads</option>
          </select>
        </label>
      </form>

      <div className="flex flex-col gap-4">
        <BowlPlan venue={venue} colorOf={(b) => (matching.has(b.id) ? '#4FD1C5' : '#2A323B')} title={`${results.length} matching blocks at ${venue.name}`} className="panel h-64 w-full p-3" />
        <p role="status">
          {results.length === 0 ? 'No block fits all of that. Turn off a filter or split the group.' : `${results.length} of ${venue.blocks.length} blocks fit.`}
        </p>
        <p className="text-sm text-text-dim">We cannot see which seats are still for sale. This shows blocks that suit your group, from the middle row of each.</p>
        <ol className="flex flex-col" data-tour="group-results">
          {results.slice(0, shown).map(({ block, row, seats, seat, sun }) => (
            <li key={block.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-border py-3">
              <Link prefetch={false} href={seatHref(venue.id, block.id, row)} className="text-link">{block.label}, row {rowName(venue, row)}</Link>
              <p className="flex flex-wrap gap-x-4 text-sm">
                <Figure estimated>{Math.round(seat.metrics.distanceM)} m</Figure>
                <span><Figure estimated>{Math.round(seat.metrics.cValueMm)} mm</Figure> {BAND_TEXT[seat.metrics.cValueBand]}</span>
                {sun !== null && <Figure estimated>{Math.round(sun * 100)}% sun</Figure>}
                <span className="text-text-dim"><Figure estimated>{seats}</Figure> seats a row</span>
              </p>
            </li>
          ))}
        </ol>
        {results.length > shown && <button type="button" className="btn self-start" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, results.length - shown)} more</button>}
      </div>
    </div>
  );
}
