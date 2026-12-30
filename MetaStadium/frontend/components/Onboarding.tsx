'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { getPlan } from '@/lib/plan';

const VENUE = '/venues/bukit-jalil';
const BOWL = '<g fill="none" stroke="#4FD1C5" stroke-width="3"><rect x="14" y="18" width="132" height="84" rx="42"/><rect x="38" y="38" width="84" height="44" rx="22"/></g>';

// Text for public/onboarding/ob-tour.js. Targets are `data-tour` attributes in the components.
const CONFIG = {
  app: 'MetaStadium',
  user: 'visitor',
  storageKey: 'metastadium.tour',
  version: 1,
  launcher: { label: 'Tour' },
  slides: [
    { title: 'See the view before you pay', body: ['Pick a block and a row, and stand in that seat. It works for football, badminton and concerts.'], picture: `${BOWL}<rect x="58" y="50" width="44" height="20" fill="#24523A" stroke="#C9D3DC"/>` },
    { title: 'Figures you can compare', body: ['How far away you are, how steeply you look down, and whether the head in front is in your way.'], picture: `${BOWL}<path d="M30 88 80 60" stroke="#E6EAEF" stroke-width="3"/><circle cx="30" cy="88" r="6" fill="#E6EAEF"/>` },
    { title: 'Honest about what we know', body: ['A <b>~</b> marks an estimate. If nobody has reported a pillar, we say “No reports yet”.'], picture: `${BOWL}<text x="80" y="75" font-size="46" text-anchor="middle" fill="#E6EAEF" font-family="monospace">~</text>` },
  ],
  chapters: [
    { id: 'venue', title: 'Pick a venue', summary: 'Three to choose from', route: '/', steps: [
      { target: 'venues', title: 'Start with the venue', text: 'Two were renamed in 2026, so the old name is shown too.' },
    ] },
    { id: 'block', title: 'Find your block', summary: 'By number, on the bowl, or by shade', route: VENUE, steps: [
      { target: 'block-search', title: 'Type the number on your ticket', text: '“112” is enough.' },
      { target: 'bowl', title: 'Or tap a block', text: 'Drag to turn the stadium. Tapping a block puts you in it.' },
      { target: 'mode-sun', title: 'Will you sit in the sun?', text: 'Press this to colour the blocks by sun and shade.', action: 'click' },
      { target: 'event-form', title: 'Add your event', text: 'With a date and start time you can slide through the event and watch the shade move.' },
    ] },
    { id: 'seat', title: 'Sit in the seat', summary: 'The view and its figures', route: `${VENUE}/112`, steps: [
      { target: 'seat-view', title: 'This is the view', text: 'Drag, or use the arrow keys, to look around. The heads in front are at real size.' },
      { target: 'row-back', title: 'Go one row back', text: 'Press + and watch the view rise. The slider below does the same, faster.', action: 'click' },
      { target: 'verdict', title: 'The short answer', text: 'The C-value is how far your view passes above the eyes in front. Under 60 mm, expect to lean.' },
      { target: 'looking-at', title: 'Football or concert', text: 'Measure to a goal or to a stage instead of the middle.' },
      { target: 'save-seat', title: 'Keep the good ones', text: 'Saved seats go to your plan, in this browser only.' },
      { target: 'accuracy', title: 'How sure are we?', text: 'What was measured, what was estimated, and the sources.' },
    ] },
    { id: 'compare', title: 'Compare two seats', summary: 'Side by side', route: `${VENUE}/compare`, steps: [
      { target: 'compare-picks', title: 'Choose two', text: 'Any two blocks and rows. The link remembers them, so you can send it to a friend.' },
      { target: 'compare-table', title: 'Green is better', text: 'Lines with no colour are a matter of taste.' },
    ] },
    { id: 'group', title: 'Sit together', summary: 'Blocks that fit your group', route: `${VENUE}/group`, steps: [
      { target: 'group-filters', title: 'Say how many you are', text: 'Then keep only blocks with a roof, in the shade or near a gate.' },
      { target: 'group-results', title: 'Blocks that fit', text: 'Best first. We cannot see which seats are already sold.' },
    ] },
    { id: 'plan', title: 'Your plan', summary: 'Why to come back', route: '/', steps: [
      { target: 'plan', title: 'Come back to this', text: 'Your saved seats and event wait here until tickets go on sale.' },
    ] },
  ],
};

/**
 * First-visit slides and a tour that can be replayed from the "Tour" button.
 * They open by themselves only on the start page: a link to a seat must show
 * the seat (Docs/DESIGN.md §1).
 */
export function Onboarding() {
  const router = useRouter();
  useEffect(() => {
    if (document.getElementById('ob-tour')) return;
    Object.assign(window, {
      OB_CONFIG: {
        ...CONFIG,
        canStart: () => window.location.pathname === '/' && !getPlan().lookedUpBlock,
        navigate: (route: string) => router.push(route),
        onRoute: (route: string) => window.location.pathname === route,
      },
    });
    const script = Object.assign(document.createElement('script'), { id: 'ob-tour', src: '/onboarding/ob-tour.js' });
    document.body.appendChild(script);
  }, [router]);
  return null;
}
