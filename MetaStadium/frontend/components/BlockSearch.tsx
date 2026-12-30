'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import type { Block, Venue } from '@metastadium/geometry';
import { seatHref } from '@/lib/seat';

/** "Blok 112", "block112" and "112" all find Blok 112. */
export function matchBlocks(blocks: readonly Block[], text: string): Block[] {
  const plain = (s: string) => s.toLowerCase().replace(/\b(blok|block|seksyen|section|sec)(\b\.?|(?=\d))/g, '').replace(/[^a-z0-9]/g, '');
  const wanted = plain(text);
  if (!wanted) return [...blocks];
  const hits = blocks.filter((b) => plain(b.label).includes(wanted));
  return hits.sort((a, b) => Number(plain(b.label) === wanted) - Number(plain(a.label) === wanted));
}

export function BlockSearch({ venue, note }: { venue: Venue; note?: (block: Block) => string | null }) {
  const [text, setText] = useState('');
  const id = useId();
  const found = matchBlocks(venue.blocks, text);
  return (
    <div data-tour="block-search">
      <label htmlFor={id} className="label">{venue.blockNames.confidence === 'sourced' ? 'Block on your ticket' : 'Find a block'}</label>
      <input id={id} type="search" autoComplete="off" className="field mt-2 w-full" placeholder={`For example ${venue.blocks[0]!.label}`} value={text} onChange={(e) => setText(e.target.value)} />
      <p className="mt-2 text-sm text-text-dim" role="status">
        {found.length === 0
          ? `No block matches “${text}” here. Floor and standing areas are not included.`
          : text ? `${found.length} ${found.length === 1 ? 'match' : 'matches'}` : `${found.length} blocks`}
      </p>
      <p className="mt-1 text-sm text-text-dim">{venue.blockNames.note}</p>
      <ul className="mt-2 grid max-h-72 grid-cols-2 gap-2 overflow-y-auto p-1 sm:grid-cols-3">
        {found.map((block) => {
          const extra = note?.(block);
          return (
            <li key={block.id}>
              <Link prefetch={false} href={seatHref(venue.id, block.id)} className="btn h-full w-full flex-col gap-0 px-2 py-1 text-center">
                {block.label}
                {extra && <span className="text-xs text-text-dim">{extra}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
