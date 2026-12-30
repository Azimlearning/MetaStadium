import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GroupFinder } from '@/components/GroupFinder';
import { getVenue, venues } from '@/lib/venues';

type Props = { params: { venueId: string } };

export const dynamicParams = false;
export const generateStaticParams = () => venues.map((v) => ({ venueId: v.id }));

export function generateMetadata({ params }: Props): Metadata {
  return { title: `Find seats for a group at ${getVenue(params.venueId)?.name}`, description: 'Blocks where your group fits in one row.' };
}

export default function Page({ params }: Props) {
  const venue = getVenue(params.venueId) ?? notFound();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href={`/venues/${venue.id}`} className="text-link inline-flex min-h-11 items-center text-sm">{venue.name}</Link>
        <h1 className="font-display text-2xl font-medium">Find seats for a group</h1>
      </div>
      <GroupFinder venueId={venue.id} />
    </div>
  );
}
