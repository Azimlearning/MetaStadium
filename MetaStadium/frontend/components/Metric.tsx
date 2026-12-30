import type { ReactNode } from 'react';

/** A computed figure. Estimated ones get "~" and a dotted underline, everywhere (Docs/DESIGN.md §4). */
export function Figure({ children, estimated, className = '' }: { children: ReactNode; estimated: boolean; className?: string }) {
  return (
    <span className={`tabular-num ${estimated ? 'confidence-estimated' : ''} ${className}`} title={estimated ? 'Estimated' : undefined}>
      {estimated && <><span aria-hidden>~</span><span className="sr-only">estimated </span></>}
      {children}
    </span>
  );
}

export function MetricRow({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-border py-2.5 last:border-b-0">
      <dt className="label">{label}</dt>
      <dd className="text-right">{children}</dd>
      {hint && <p className="w-full text-sm text-text-dim">{hint}</p>}
    </div>
  );
}
