'use client';

import { useId } from 'react';
import type { Block, Venue } from '@metastadium/geometry';
import { rowName } from '@/lib/seat';

/** Moves the camera while it is dragged, not on release: that movement is the point. */
export function RowSlider({ venue, block, row, distanceM, onChange }: {
  venue: Venue;
  block: Block;
  row: number;
  distanceM: number;
  onChange: (row: number) => void;
}) {
  const id = useId();
  const step = (by: number) => onChange(Math.min(block.rowEnd, Math.max(block.rowStart, row + by)));
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="font-display text-lg">
          Row <span className="tabular-num text-accent">{rowName(venue, row)}</span>
          <span className="ml-2 text-sm text-text-dim">counted from the front</span>
        </label>
        <div className="flex gap-2">
          <button type="button" className="btn w-11 px-0" onClick={() => step(-1)} disabled={row <= block.rowStart} aria-label="One row forward">−</button>
          <button type="button" className="btn w-11 px-0" onClick={() => step(1)} disabled={row >= block.rowEnd} data-tour="row-back" aria-label="One row back">+</button>
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={block.rowStart}
        max={block.rowEnd}
        value={row}
        aria-valuetext={`Row ${rowName(venue, row)}, about ${Math.round(distanceM)} metres away`}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <div className="flex justify-between text-xs text-text-dim" aria-hidden>
        <span>Front, row {rowName(venue, block.rowStart)}</span>
        <span>Back, row ~{rowName(venue, block.rowEnd)}</span>
      </div>
      <p className="mt-1 text-xs text-text-dim">The number of rows is estimated. If yours is higher, use the last one.</p>
    </div>
  );
}
