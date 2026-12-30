import type { Venue } from '@metastadium/geometry';

/** What is measured, what is a guess, and where it came from. In the open, not behind a tooltip. */
export function Accuracy({ venue }: { venue: Venue }) {
  return (
    <section aria-labelledby="accuracy" className="panel p-4" data-tour="accuracy">
      <h2 id="accuracy" className="font-display text-lg">How sure are these figures?</h2>
      <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-text-dim">
        {venue.accuracy.map((line) => <li key={line}>{line}</li>)}
        <li>{venue.blockNames.note}</li>
      </ul>
      <p className="mt-3 text-sm text-text-dim">
        A figure marked <span className="tabular-num confidence-estimated text-text">~</span> rests on at least one estimate.
      </p>
      <details className="mt-3 text-sm">
        <summary className="min-h-11 cursor-pointer py-2.5 text-accent">Sources</summary>
        <ul className="mt-1 flex flex-col gap-2 text-text-dim">
          {venue.sources.map((s) => (
            <li key={s.field}>
              <span className="tabular-num text-text">{s.field}</span>{' '}
              {s.url ? <a className="text-link" href={s.url} target="_blank" rel="noreferrer">{new URL(s.url).hostname}</a> : 'no source'}
              {s.note && `. ${s.note}`}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
