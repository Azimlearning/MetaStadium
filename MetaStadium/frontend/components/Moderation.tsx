'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { OBSTRUCTIONS } from '@/lib/reports/aggregate';
import { reportingOpen } from '@/lib/reports/config';
import type { StoredReport } from '@/lib/reports/store';
import { seatHref } from '@/lib/seat';
import { getBlock, getVenue } from '@/lib/venues';
import { SignIn, useAccount } from './account';

export function Moderation() {
  const account = useAccount();
  const uid = account.status === 'in' ? account.user.uid : null;
  const [state, setState] = useState<'loading' | 'denied' | 'error' | StoredReport[]>('loading');
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!uid) return;
    let live = true;
    (async () => {
      const store = await import('@/lib/reports/store');
      const next = (await store.isModerator(uid)) ? await store.loadPending() : 'denied';
      if (live) setState(next);
    })().catch(() => live && setState('error'));
    return () => {
      live = false;
    };
  }, [uid]);

  if (!reportingOpen) return <p>Reporting is not open yet, so there is nothing to review.</p>;
  if (!uid) return <SignIn account={account} reason="Sign in with a moderator account." />;
  if (state === 'loading') return <p className="text-text-dim">Loading reports.</p>;
  if (state === 'error') return <p role="alert">Reports could not be loaded. Reload the page to try again.</p>;
  if (state === 'denied') return <p>This account is not a moderator. Its id is <span className="tabular-num break-all">{uid}</span>.</p>;
  if (state.length === 0) return <p>Nothing waiting for review.</p>;

  const decide = async (report: StoredReport, decision: 'approved' | 'rejected') => {
    setBusy(report.id);
    setFailed(false);
    try {
      const store = await import('@/lib/reports/store');
      await store.moderate(report, decision);
      const left = state.filter((r) => r.id !== report.id);
      setState(left.length ? left : await store.loadPending()); // only the first 50 were loaded
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  };
  return (
    <>
      {failed && <p role="alert">That decision was not saved. Somebody may have decided it already: reload the page, then try again.</p>}
      <ul className="flex flex-col gap-4">
        {state.map((r) => {
          const venue = getVenue(r.venueId);
          const block = venue && getBlock(venue, r.blockId);
          return (
            <li key={r.id} className="panel flex flex-col gap-3 p-4">
              <p className="font-medium">
                {OBSTRUCTIONS.find((o) => o.id === r.obstructionType)?.label},{' '}
                {venue && block ? <Link className="text-link" href={seatHref(venue.id, block.id, r.rowStart)}>{block.label}, row {r.rowStart}, {venue.name}</Link> : `${r.venueId}/${r.blockId}`}
              </p>
              {r.description && <p className="whitespace-pre-wrap break-words text-text-dim">{r.description}</p>}
              <div className="flex gap-3">
                <button type="button" className="btn btn-primary" disabled={busy !== null || !block} onClick={() => decide(r, 'approved')}>Approve</button>
                <button type="button" className="btn" disabled={busy !== null} onClick={() => decide(r, 'rejected')}>Reject</button>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
