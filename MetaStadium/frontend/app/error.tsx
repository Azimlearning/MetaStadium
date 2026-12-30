'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="font-display text-2xl">This page stopped working</h1>
      <p className="text-text-dim">Your saved seats are safe. Try again, or go back to the start.</p>
      <div className="flex gap-3">
        <button type="button" className="btn btn-primary" onClick={reset}>Try again</button>
        {/* A full reload on purpose: it clears whatever broke. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="btn" href="/">Start page</a>
      </div>
    </div>
  );
}
