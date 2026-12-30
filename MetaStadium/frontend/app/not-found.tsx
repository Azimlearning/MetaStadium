import Link from 'next/link';
import { venues } from '@/lib/venues';

export default function NotFound() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="font-display text-2xl">We don’t have that page</h1>
      <p className="text-text-dim">If you typed a block number, pick the venue and search for it there.</p>
      <ul className="flex flex-wrap gap-3">
        {venues.map((v) => <li key={v.id}><Link className="btn" href={`/venues/${v.id}`}>{v.name}</Link></li>)}
      </ul>
    </div>
  );
}
