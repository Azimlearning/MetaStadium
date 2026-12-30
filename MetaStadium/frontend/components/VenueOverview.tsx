'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { lazy, useCallback, useEffect, useMemo, useState } from 'react';
import type { Block } from '@metastadium/geometry';
import { NO_DATA, STATUS_COLORS, TIER_COLORS, sunColor } from '@/lib/colors';
import { usePlan } from '@/lib/plan';
import { NO_REPORTS, statusText } from '@/lib/reports/aggregate';
import { useAggregates } from '@/lib/reports/useAggregates';
import { seatHref } from '@/lib/seat';
import { blockSun, sunWindow } from '@/lib/sun';
import { getVenue } from '@/lib/venues';
import { BlockSearch } from './BlockSearch';
import { BowlPlan } from './BowlPlan';
import { EventForm } from './EventForm';
import { Scene3D } from './Scene3D';

const BowlScene = lazy(() => import('./scene/BowlScene'));

type Mode = 'blocks' | 'sun' | 'reports';
const MODES: { id: Mode; label: string }[] = [
  { id: 'blocks', label: 'Blocks' },
  { id: 'sun', label: 'Sun & shade' },
  { id: 'reports', label: 'Obstructions' },
];

function Key({ items }: { items: [string, string][] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-text-dim">
      {items.map(([color, label]) => (
        <li key={label} className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-3 rounded-sm" style={{ background: color }} />{label}
        </li>
      ))}
    </ul>
  );
}

export function VenueOverview({ venueId }: { venueId: string }) {
  const venue = getVenue(venueId)!;
  const router = useRouter();
  const { event } = usePlan();
  const [mode, setMode] = useState<Mode>('blocks');
  const [step, setStep] = useState(0);
  const [hovered, setHovered] = useState<Block | null>(null);
  const reports = useAggregates(venueId);
  const indoor = venue.type === 'indoor_arena';
  const modes = indoor ? MODES.filter((m) => m.id !== 'sun') : MODES;

  const sun = useMemo(() => {
    if (mode !== 'sun' || !event) return null;
    const window = sunWindow(venue, event);
    return { window, byBlock: new Map(venue.blocks.map((b) => [b.id, blockSun(venue, b, window)])) };
  }, [mode, event, venue]);
  useEffect(() => setStep(0), [event]);

  const reportOf = useCallback(
    (block: Block) => (reports.status === 'ready' && reports.byBlock[block.id]) || NO_REPORTS,
    [reports]
  );
  const tierColor = useCallback((block: Block) => TIER_COLORS[venue.tiers.findIndex((t) => t.id === block.tierId)]!, [venue]);
  const colorOf = useCallback((block: Block) => {
    if (mode === 'sun') return sun ? sunColor(sun.byBlock.get(block.id)![step]!) : NO_DATA;
    if (mode === 'reports') return STATUS_COLORS[reportOf(block).status];
    return tierColor(block);
  }, [mode, sun, step, reportOf, tierColor]);

  const note = (block: Block): string | null => {
    if (mode === 'sun') return sun && !sun.window.dark ? `~${Math.round(sun.byBlock.get(block.id)![step]! * 100)}% sun` : null;
    if (mode === 'reports' && reports.status === 'ready') return statusText(reportOf(block));
    return null;
  };
  const open = useCallback((block: Block) => router.push(seatHref(venueId, block.id)), [router, venueId]);
  const hoverNote = hovered && note(hovered);

  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <div className="flex flex-col gap-3">
        <div className="panel relative h-[45vh] min-h-72 overflow-hidden lg:h-[32rem]" data-tour="bowl">
          <Scene3D plan={<BowlPlan venue={venue} colorOf={mode === 'blocks' ? undefined : colorOf} href={(b) => seatHref(venue.id, b.id)} showGates title={`${venue.name} from above`} className="absolute inset-0 h-full w-full p-3" />}>
            <BowlScene venue={venue} colorOf={colorOf} onHover={setHovered} onSelect={open} />
          </Scene3D>
          {hovered && (
            <p className="pointer-events-none absolute left-2 top-2 rounded-sm border border-border-strong bg-bg/90 px-3 py-1.5 text-sm">
              {hovered.label}{hoverNote && `, ${hoverNote}`}
            </p>
          )}
        </div>
        <p className="text-sm text-text-dim">Drag to turn it. Tap a block to sit in it.</p>
        {mode === 'blocks' && <Key items={venue.tiers.map((t, i): [string, string] => [TIER_COLORS[i]!, t.label])} />}
        {mode === 'sun' && sun && !sun.window.dark && <Key items={[[sunColor(1), 'All in sun'], [sunColor(0.5), 'Half and half'], [sunColor(0), 'All in shade']]} />}
        {mode === 'reports' && <Key items={[[STATUS_COLORS.unknown, 'No reports yet'], [STATUS_COLORS.reported, 'Reported'], [STATUS_COLORS.confirmed, 'Confirmed by 3 or more']]} />}
      </div>

      <div className="flex flex-col gap-5">
        <div role="group" aria-label="Colour the blocks by" className="flex flex-wrap gap-2">
          {modes.map((m) => (
            <button key={m.id} type="button" className="btn" aria-pressed={mode === m.id} data-tour={`mode-${m.id}`} onClick={() => setMode(m.id)}>{m.label}</button>
          ))}
        </div>

        {mode === 'sun' && (
          <div className="panel flex flex-col gap-4 p-4">
            <EventForm />
            {!event && <p>Add a date and start time to see where the sun falls.</p>}
            {sun?.window.dark && <p>The sun is down for this event. Sunset is at <span className="tabular-num">{sun.window.sunset}</span>.</p>}
            {sun && !sun.window.dark && (
              <label className="text-sm text-text-dim">
                Time <span className="tabular-num text-base text-text">{sun.window.instants[step]!.clock}</span>, sunset <span className="tabular-num">{sun.window.sunset}</span>
                <input type="range" min={0} max={sun.window.instants.length - 1} value={step} aria-valuetext={sun.window.instants[step]!.clock} onChange={(e) => setStep(Number(e.target.value))} />
                Assumes a clear sky. Roof and stand heights are estimated.
              </label>
            )}
          </div>
        )}
        {mode === 'reports' && (
          <p className="panel p-4 text-text-dim">
            {reports.status === 'loading' && 'Loading reports.'}
            {reports.status === 'error' && 'Reports could not be loaded. Check your connection and reload the page.'}
            {reports.status === 'ready' && (Object.keys(reports.byBlock).length === 0
              ? 'No reports yet for this venue. That only means nobody has told us, so a pillar or railing may still be in the way.'
              : 'A block with no reports may still have something in the way.')}
          </p>
        )}

        <BlockSearch venue={venue} note={mode === 'blocks' ? undefined : note} />
        <div className="flex flex-wrap gap-3">
          <Link className="btn" href={`/venues/${venue.id}/group`}>Find seats for a group</Link>
          <Link className="btn" href={`/venues/${venue.id}/compare`}>Compare two blocks</Link>
        </div>
      </div>
    </div>
  );
}
