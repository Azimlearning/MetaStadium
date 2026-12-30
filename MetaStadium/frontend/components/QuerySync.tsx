'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef } from 'react';

function Sync({ values, onRead }: { values: Record<string, string | null>; onRead: (q: URLSearchParams) => void }) {
  const query = useSearchParams().toString();
  const written = useRef<string | null>(null);
  const read = useRef(onRead);
  read.current = onRead;

  useEffect(() => {
    if (query !== written.current) read.current(new URLSearchParams(query));
    written.current = query;
  }, [query]);

  const next = new URLSearchParams(Object.entries(values).flatMap(([k, v]) => (v ? [[k, v]] : []))).toString();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false; // the address wins on arrival
      return;
    }
    // Wait for a pause: Safari refuses more than 100 address changes in 30 seconds.
    const timer = setTimeout(() => {
      if (next === window.location.search.slice(1)) return;
      written.current = next;
      window.history.replaceState(null, '', `${window.location.pathname}${next ? `?${next}` : ''}${window.location.hash}`);
    }, 250);
    // Changing the address while a link is loading would cancel that link.
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('a')) clearTimeout(timer);
    };
    window.addEventListener('click', onClick, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('click', onClick, true);
    };
  }, [next]);
  return null;
}

/**
 * Keeps the address in step with what is on screen, so a copied link opens the
 * same view. In its own Suspense so the rest of the page is still in the HTML.
 */
export function QuerySync(props: { values: Record<string, string | null>; onRead: (q: URLSearchParams) => void }) {
  return (
    <Suspense>
      <Sync {...props} />
    </Suspense>
  );
}
