import type { Block, Venue } from '@metastadium/geometry';
import { BAND_TEXT, type SeatView } from '@/lib/seat';
import { getTier } from '@/lib/venues';
import { Figure, MetricRow } from './Metric';

const BAND_COLOR = { poor: 'text-alert', acceptable: 'text-warn', good: 'text-good', excellent: 'text-good' };

export function depressionText(deg: number): string {
  const rounded = Math.round(deg);
  return `${Math.abs(rounded)}° ${rounded < 0 ? 'up' : 'down'}`;
}

/** The four figures the whole product is about, as plain text that works without 3D. */
export function Verdict({ venue, block, seat }: { venue: Venue; block: Block; seat: SeatView }) {
  const estimated = getTier(venue, block).confidence === 'estimated';
  const { metrics, target } = seat;
  return (
    <dl className="panel px-4 py-1" data-tour="verdict">
      <MetricRow label="Distance">
        <Figure estimated={estimated}>{Math.round(metrics.distanceM)} m</Figure>
        <span className="text-text-dim"> to {target.label.toLowerCase()}</span>
      </MetricRow>
      <MetricRow label="Viewing angle">
        <Figure estimated={estimated}>{depressionText(metrics.depressionAngleDeg)}</Figure>
      </MetricRow>
      <MetricRow label="Position">
        <Figure estimated={estimated}>{seat.position}</Figure>
      </MetricRow>
      <MetricRow
        label="C-value"
        hint={seat.eyeInFront
          ? `How far your sightline to ${target.kind === 'stage' ? 'the stage' : venue.field.focus.label} passes above the eyes of the person in front. 60 mm is the usual minimum, 90 mm is good.`
          : undefined}
      >
        {seat.eyeInFront ? (
          <>
            <Figure estimated={estimated}>{Math.round(metrics.cValueMm)} mm</Figure>
            <span className={BAND_COLOR[metrics.cValueBand]}> {BAND_TEXT[metrics.cValueBand]}</span>
          </>
        ) : (
          <span>Front row, nobody seated ahead</span>
        )}
      </MetricRow>
    </dl>
  );
}
