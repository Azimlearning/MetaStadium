'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { daysUntil, toggleSeat, usePlan, type SavedSeat } from '@/lib/plan';
import { compareHref, describeSeat, rowName, seatHref } from '@/lib/seat';
import { gettingStarted } from '@/lib/steps';
import { seatSunShare, sunWindow } from '@/lib/sun';
import { requireSeat, venues } from '@/lib/venues';
import { reportingOpen } from '@/lib/reports/config';
import { EventForm } from './EventForm';
import { Figure } from './Metric';
import { depressionText } from './Verdict';

function countdown(days: number): string {
  if (days > 1) return `${days} days to go`;
  if (days === 1) return 'Tomorrow';
  if (days === 0) return 'Today';
  return 'Your event has passed';
}

function SavedRow({ saved, passed }: { saved: SavedSeat; passed: boolean }) {
  const { event } = usePlan();
  const { venue, block } = requireSeat(saved.venueId, saved.blockId);
  const seat = useMemo(() => describeSeat(venue, block, saved.row), [venue, block, saved.row]);
  const sun = useMemo(() => seatSunShare(venue, seat.eye, event && sunWindow(venue, event)), [venue, seat, event]);

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border py-3 last:border-b-0">
      <div>
        <Link className="text-link font-medium" href={seatHref(venue.id, block.id, saved.row)}>
          {block.label}, row {rowName(venue, saved.row)}
        </Link>
        <p className="text-sm text-text-dim">{venue.name}</p>
      </div>
      <p className="flex flex-wrap gap-x-4 text-sm">
        <Figure estimated>{Math.round(seat.metrics.distanceM)} m</Figure>
        <Figure estimated>{depressionText(seat.metrics.depressionAngleDeg)}</Figure>
        {sun !== null && <Figure estimated>{Math.round(sun * 100)}% sun</Figure>}
      </p>
      <div className="flex gap-2">
        {passed && reportingOpen && (
          <Link className="btn" href={`/venues/${venue.id}/${block.id}/report`}>Report what blocked it</Link>
        )}
        <button type="button" className="btn" onClick={() => toggleSeat(saved)} aria-label={`Remove ${block.label}, row ${rowName(venue, saved.row)}`}>Remove</button>
      </div>
    </li>
  );
}

/**
 * Starts as a short checklist and turns into the visitor's own plan. There are
 * no accounts or messages, so the reason to return is what is kept here.
 */
export function PlanPanel() {
  const plan = usePlan();
  const steps = gettingStarted(plan);
  const done = steps.filter((s) => s.done).length;
  const complete = done === steps.length;
  const days = plan.event ? daysUntil(plan.event, venues[0]!.location.timezone) : null;
  const pair = plan.seats.find((s, i) => plan.seats.findIndex((o) => o.venueId === s.venueId) !== i);
  const partner = pair && plan.seats.find((s) => s.venueId === pair.venueId);

  return (
    <section id="plan" aria-labelledby="plan-title" className="panel grid gap-6 p-4 sm:p-6 lg:grid-cols-2" data-tour="plan">
      <div>
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="plan-title" className="font-display text-xl">{complete ? 'Your plan' : 'Getting started'}</h2>
          {complete
            ? <p className="tabular-num text-accent">{countdown(days!)}</p>
            : <p className="tabular-num text-text-dim">{done} of {steps.length}</p>}
        </div>
        {complete ? (
          <p className="mt-2 text-text-dim">
            {days! < 0
              ? 'Change the date to plan your next one.'
              : 'Kept in this browser. Come back when tickets go on sale and pick from your list.'}
          </p>
        ) : (
          <ol className="mt-4 flex flex-col gap-3">
            {steps.map((step, i) => (
              <li key={step.id} className="flex gap-3">
                <span aria-hidden className={`tabular-num flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border text-sm ${step.done ? 'border-good text-good' : 'border-border-strong text-text-dim'}`}>
                  {step.done ? '✓' : i + 1}
                </span>
                <div>
                  <p className={step.done ? 'text-text-dim' : ''}>{step.title}{step.done && <span className="sr-only"> (done)</span>}</p>
                  {!step.done && <p className="text-sm text-text-dim">{step.why}</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
        <div className="mt-6"><EventForm /></div>
      </div>

      <div>
        <h3 className="label">Saved seats</h3>
        {plan.seats.length === 0 ? (
          <p className="mt-3 text-text-dim">None yet. Open any block, find your row, then press “Save to your plan”.</p>
        ) : (
          <ul className="mt-1">
            {plan.seats.map((s) => <SavedRow key={`${s.venueId}/${s.blockId}/${s.row}`} saved={s} passed={days !== null && days < 0} />)}
          </ul>
        )}
        {pair && partner && <Link className="btn mt-3" href={compareHref(partner, pair)}>Compare the first two at one venue</Link>}
      </div>
    </section>
  );
}
