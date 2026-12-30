import { useId } from 'react';
import type { Venue } from '@metastadium/geometry';
import { getTarget } from '@/lib/seat';

/** What you are looking at: the middle, a goal or a stage. */
export function TargetPicker({ venue, targetId, onChange }: { venue: Venue; targetId: string; onChange: (id: string) => void }) {
  const id = useId();
  const { note } = getTarget(venue, targetId);
  return (
    <div data-tour="looking-at">
      <p className="label mb-2" id={id}>Looking at</p>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
        {venue.targets.map((t) => (
          <button key={t.id} type="button" className="btn" aria-pressed={t.id === targetId} onClick={() => onChange(t.id)}>{t.label}</button>
        ))}
      </div>
      {note && <p className="mt-2 text-sm text-text-dim">{note}</p>}
    </div>
  );
}
