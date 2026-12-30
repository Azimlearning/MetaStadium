import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ReportForm } from '@/components/ReportForm';
import { seatHref } from '@/lib/seat';
import { getBlock, getVenue, venues } from '@/lib/venues';

type Props = { params: { venueId: string; blockId: string } };

export const dynamicParams = false;
export const generateStaticParams = () => venues.flatMap((v) => v.blocks.map((b) => ({ venueId: v.id, blockId: b.id })));
export const metadata: Metadata = { title: 'Report something in the way', robots: { index: false } };

export default function ReportPage({ params }: Props) {
  const venue = getVenue(params.venueId) ?? notFound();
  const block = getBlock(venue, params.blockId) ?? notFound();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <Link href={seatHref(venue.id, block.id)} className="text-link inline-flex min-h-11 items-center text-sm">{block.label}, {venue.name}</Link>
        <h1 className="font-display text-2xl font-medium">Report something in the way</h1>
      </div>
      <ReportForm venueId={venue.id} blockId={block.id} />
    </div>
  );
}
