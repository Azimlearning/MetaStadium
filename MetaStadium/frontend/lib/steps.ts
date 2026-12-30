import type { Plan } from './plan';

export interface Step {
  id: string;
  title: string;
  why: string;
  done: boolean;
}

/** Four steps from "what is this" to a shortlist worth coming back to. */
export function gettingStarted(plan: Plan): Step[] {
  return [
    { id: 'block', title: 'Open the block on your ticket', why: 'Search by the number printed on it.', done: plan.lookedUpBlock },
    { id: 'row', title: 'Slide to your row', why: 'The view and the figures change with it.', done: plan.movedRow },
    { id: 'seats', title: 'Save two seats to choose between', why: 'They stay here until tickets go on sale.', done: plan.seats.length >= 2 },
    { id: 'event', title: 'Add your event date', why: 'You get a countdown, and which of your seats are in the sun.', done: plan.event !== null },
  ];
}
