'use client';

import { useEffect, useState } from 'react';
import type { Aggregate } from './aggregate';
import { reportingOpen } from './config';

export type AggregatesState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; byBlock: Record<string, Aggregate> };

const NONE: AggregatesState = { status: 'ready', byBlock: {} };

export function useAggregates(venueId: string): AggregatesState {
  const [state, setState] = useState<AggregatesState>(reportingOpen ? { status: 'loading' } : NONE);
  useEffect(() => {
    if (!reportingOpen) return;
    let live = true;
    setState({ status: 'loading' });
    import('./store')
      .then((store) => store.loadAggregates(venueId))
      .then((byBlock) => live && setState({ status: 'ready', byBlock }))
      .catch(() => live && setState({ status: 'error' }));
    return () => {
      live = false;
    };
  }, [venueId]);
  return state;
}
