'use client';

import { useEffect, useId, useState } from 'react';
import { EVENT_HOURS, isValidEvent } from '@/lib/sun';
import { updatePlan, usePlan } from '@/lib/plan';

/** One event date for the whole visit: sun, group finder and the plan all use it. */
export function EventForm() {
  const { event } = usePlan();
  const id = useId();
  const [date, setDate] = useState('');
  const [start, setStart] = useState('');
  useEffect(() => {
    if (!event) return;
    setDate(event.date);
    setStart(event.start);
  }, [event]);

  const change = (next: { date: string; start: string }) => {
    setDate(next.date);
    setStart(next.start);
    updatePlan({ event: isValidEvent(next) ? next : null });
  };
  return (
    <fieldset data-tour="event-form">
      <legend className="label mb-2">Your event, in local time</legend>
      <div className="flex flex-wrap items-end gap-3">
        <label htmlFor={`${id}-date`} className="flex flex-col gap-1 text-sm text-text-dim">
          Date
          <input id={`${id}-date`} type="date" className="field" value={date} onChange={(e) => change({ date: e.target.value, start })} />
        </label>
        <label htmlFor={`${id}-start`} className="flex flex-col gap-1 text-sm text-text-dim">
          Start
          <input id={`${id}-start`} type="time" className="field" value={start} onChange={(e) => change({ date, start: e.target.value })} />
        </label>
        {(date || start) && (
          <button type="button" className="btn" onClick={() => change({ date: '', start: '' })}>Clear</button>
        )}
      </div>
      <p className="mt-2 text-sm text-text-dim">
        {(date || start) && !event ? 'Add both a date and a start time.' : `Covers ${EVENT_HOURS} hours from the start.`}
      </p>
    </fieldset>
  );
}
