import Link from 'next/link';
import { BowlPlan } from '@/components/BowlPlan';
import { PlanPanel } from '@/components/PlanPanel';
import { venues } from '@/lib/venues';

export default function HomePage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="max-w-2xl font-display text-2xl font-medium sm:text-3xl">See what you would see from a seat, before you buy the ticket.</h1>
      <ul className="grid gap-4 md:grid-cols-3" data-tour="venues">
        {venues.map((venue) => (
          <li key={venue.id}>
            <Link href={`/venues/${venue.id}`} className="panel group flex h-full gap-4 p-4 transition-colors hover:border-accent md:flex-col">
              <BowlPlan venue={venue} title={`${venue.name} from above`} className="h-24 w-28 shrink-0 md:h-44 md:w-full" />
              <div>
                <h2 className="font-display text-lg group-hover:text-accent">{venue.name}</h2>
                {venue.formerName && <p className="text-sm text-text-dim">Formerly {venue.formerName}</p>}
                <p className="mt-1 text-sm text-text-dim">{venue.city}, <span className="tabular-num">{venue.publishedCapacity.toLocaleString('en')}</span> seats</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <PlanPanel />
    </div>
  );
}
