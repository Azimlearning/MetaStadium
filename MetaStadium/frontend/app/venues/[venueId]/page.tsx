import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Accuracy } from '@/components/Accuracy';
import { VenueOverview } from '@/components/VenueOverview';
import { getVenue, venues } from '@/lib/venues';

type Props = { params: { venueId: string } };

export const dynamicParams = false;
export const generateStaticParams = () => venues.map((v) => ({ venueId: v.id }));

export function generateMetadata({ params }: Props): Metadata {
  const venue = getVenue(params.venueId);
  if (!venue) return {};
  return { title: `${venue.name} seat views`, description: `See the view from any block at ${venue.name}${venue.formerName ? ` (${venue.formerName})` : ''}, ${venue.city}.` };
}

export default function VenuePage({ params }: Props) {
  const venue = getVenue(params.venueId) ?? notFound();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-medium sm:text-3xl">{venue.name}</h1>
        <p className="mt-1 text-text-dim">
          {venue.formerName && `Formerly ${venue.formerName}. `}{venue.city}, <span className="tabular-num">{venue.publishedCapacity.toLocaleString('en')}</span> seats.
        </p>
      </div>
      <VenueOverview venueId={venue.id} />
      <Accuracy venue={venue} />
    </div>
  );
}
