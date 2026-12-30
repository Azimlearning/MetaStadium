'use client';

import Link from 'next/link';
import { NO_REPORTS, statusText } from '@/lib/reports/aggregate';
import { reportingOpen } from '@/lib/reports/config';
import { useAggregates } from '@/lib/reports/useAggregates';

export function BlockReports({ venueId, blockId }: { venueId: string; blockId: string }) {
  const reports = useAggregates(venueId);
  return (
    <div className="flex flex-col items-start gap-3">
      {reports.status === 'loading' && <p className="text-text-dim">Loading reports.</p>}
      {reports.status === 'error' && <p>Reports could not be loaded. Check your connection and reload the page.</p>}
      {reports.status === 'ready' && (
        <>
          <p>{statusText(reports.byBlock[blockId] ?? NO_REPORTS)}</p>
          <p className="text-sm text-text-dim">The picture shows stands, roof and heads. It does not know about pillars, railings, nets or screens.</p>
        </>
      )}
      {reportingOpen && <Link className="btn" href={`/venues/${venueId}/${blockId}/report`}>Report something in the way</Link>}
    </div>
  );
}
