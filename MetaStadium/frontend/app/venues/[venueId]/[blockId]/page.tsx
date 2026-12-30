import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Accuracy } from '@/components/Accuracy';
import { SeatPage } from '@/components/SeatPage';
import { getBlock, getTier, getVenue, venues } from '@/lib/venues';

type Props = { params: { venueId: string; blockId: string } };

export const dynamicParams = false;
export const generateStaticParams = () => venues.flatMap((v) => v.blocks.map((b) => ({ venueId: v.id, blockId: b.id })));

function find({ params }: Props) {
  const venue = getVenue(params.venueId);
  const block = venue && getBlock(venue, params.blockId);
  return venue && block ? { venue, block } : null;
}

export function generateMetadata(props: Props): Metadata {
  const found = find(props);
  if (!found) return {};
  const title = `${found.block.label}, ${found.venue.name}`;
  return { title, description: `The estimated view and sightline from ${title}${found.venue.type === 'outdoor_bowl' ? ', and when it is in the sun' : ''}.` };
}

export default function BlockPage(props: Props) {
  const { venue, block } = find(props) ?? notFound();
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href={`/venues/${venue.id}`} className="text-link inline-flex min-h-11 items-center text-sm">{venue.name}</Link>
        <h1 className="font-display text-2xl font-medium">
          {block.label} <span className="text-base text-text-dim">{getTier(venue, block).label}</span>
        </h1>
      </div>
      <SeatPage venueId={venue.id} blockId={block.id} />
      <Accuracy venue={venue} />
    </div>
  );
}
