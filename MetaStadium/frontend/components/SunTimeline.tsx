'use client';

import { useMemo } from 'react';
import type { Point3, Venue } from '@metastadium/geometry';
import { usePlan } from '@/lib/plan';
import { seatSun, sunWindow } from '@/lib/sun';
import { EventForm } from './EventForm';
import { Figure } from './Metric';

/** "In direct sun from 17:00 to 18:30", from one flag per half hour. */
export function sunSentence(clocks: readonly string[], sunny: readonly boolean[]): string {
  if (sunny.every((s) => !s)) return 'Out of direct sun for the whole event';
  if (sunny.every(Boolean)) return 'In direct sun for the whole event';
  const spells: string[] = [];
  for (let i = 0; i < sunny.length; i++) {
    if (!sunny[i]) continue;
    const from = i;
    while (i + 1 < sunny.length && sunny[i + 1]) i++;
    const start = from === 0 ? 'the start' : clocks[from];
    const end = i === sunny.length - 1 ? 'the end' : clocks[i + 1];
    spells.push(`from ${start} to ${end}`);
  }
  return `In direct sun ${spells.join(' and ')}`;
}

export function SunTimeline({ venue, eye }: { venue: Venue; eye: Point3 }) {
  const { event } = usePlan();
  const window = useMemo(() => (event ? sunWindow(venue, event) : null), [venue, event]);
  if (venue.type === 'indoor_arena') return <p>Indoors: no sun or rain at any seat.</p>;

  const sunny = window && seatSun(venue, eye, window);
  return (
    <div className="flex flex-col gap-4">
      <EventForm />
      {window && sunny && (window.dark ? (
        <p>The sun is down for this event. Sunset is at <span className="tabular-num">{window.sunset}</span>.</p>
      ) : (
        <div>
          <p className="mb-3">
            <Figure estimated className="font-body">{sunSentence(window.instants.map((i) => i.clock), sunny)}</Figure>, if the sky is clear.
            Sunset is at <span className="tabular-num">{window.sunset}</span>.
          </p>
          <ol className="grid grid-cols-7 gap-1">
            {window.instants.map(({ clock }, i) => (
              <li key={clock} className="text-center text-xs">
                <span className={`block rounded-sm py-2 ${sunny[i] ? 'bg-sun text-bg' : 'bg-shade text-text'}`}>~{sunny[i] ? 'Sun' : 'Shade'}</span>
                <span className="tabular-num text-text-dim">{clock}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
