import { describe, expect, it } from 'vitest';
import { matchBlocks } from '@/components/BlockSearch';
import { sunSentence } from '@/components/SunTimeline';
import { findGroupSeating, type GroupFilters } from '@/lib/groupFinder';
import { MAX_SAVED, daysUntil, parsePlan } from '@/lib/plan';
import { aggregate, onePerPerson, statusText } from '@/lib/reports/aggregate';
import { clampRow, describeSeat, rowName, seatsAcross } from '@/lib/seat';
import { gettingStarted } from '@/lib/steps';
import { average, blockSun, clockAt, isValidEvent, seatSunShare, sunWindow, zonedInstant } from '@/lib/sun';
import { getBlock, getVenue } from '@/lib/venues';

const kl = getVenue('bukit-jalil')!;
const arena = getVenue('axiata-arena')!;
const perak = getVenue('stadium-perak')!;
const block = (venue: typeof kl, id: string) => getBlock(venue, id)!;
const ALL: GroupFilters = { partySize: 1, underRoof: false, shaded: false, nearGate: false, sort: 'closest' };

describe('time at the venue', () => {
  it('reads the wall clock in Malaysia (UTC+8), whatever zone this runs in', () => {
    expect(zonedInstant({ date: '2026-06-21', start: '20:45' }, 'Asia/Kuala_Lumpur').toISOString()).toBe('2026-06-21T12:45:00.000Z');
    expect(zonedInstant({ date: '2026-06-21', start: '03:00' }, 'Asia/Kuala_Lumpur').toISOString()).toBe('2026-06-20T19:00:00.000Z');
    expect(clockAt(new Date('2026-06-21T12:45:00Z'), 'Asia/Kuala_Lumpur')).toBe('20:45');
  });
  it.each([
    [{ date: '2026-02-30', start: '20:00' }, false],
    [{ date: '2026-02-28', start: '24:00' }, false],
    [{ date: '', start: '20:00' }, false],
    [{ date: '0002-06-15', start: '20:00' }, false], // what a date field sends while "2027" is typed
    [{ date: '0202-06-15', start: '20:00' }, false],
    [null, false],
    [{ date: '2028-02-29', start: '20:00' }, true],
  ])('accepts only real dates and times: %o', (event, ok) => expect(isValidEvent(event)).toBe(ok));
  it('counts calendar days in Malaysia, not days on this device', () => {
    const event = { date: '2027-01-02', start: '20:00' };
    expect(daysUntil(event, 'Asia/Kuala_Lumpur', new Date('2026-12-31T15:59:00Z'))).toBe(2); // 23:59 on the 31st there
    expect(daysUntil(event, 'Asia/Kuala_Lumpur', new Date('2026-12-31T16:01:00Z'))).toBe(1); // 00:01 on the 1st there
    expect(daysUntil(event, 'Asia/Kuala_Lumpur', new Date('2027-01-03T10:00:00Z'))).toBe(-1);
  });
});

describe('sun', () => {
  it('is down for a usual evening kick-off', () => {
    const window = sunWindow(kl, { date: '2026-12-30', start: '20:30' });
    expect(window.dark).toBe(true);
    expect(window.sunset).toMatch(/^19:1\d$/);
  });
  it('comes from the west in the afternoon: the east stand is lit first and longest', () => {
    const window = sunWindow(perak, { date: '2026-03-20', start: '15:00' });
    const exposure = (id: string) => average(blockSun(perak, block(perak, id), window));
    expect(exposure('lower-e')).toBeGreaterThan(0.8);
    expect(exposure('lower-w')).toBeLessThan(0.3);
  });
  it('is worked out for the row asked about, not the whole block', () => {
    const window = sunWindow(kl, { date: '2026-06-20', start: '16:00' });
    const share = (row: number) => seatSunShare(kl, describeSeat(kl, block(kl, '334'), row).eye, window);
    expect(share(1)).not.toBe(share(25));
  });
  it('says when the sun reaches a seat in words', () => {
    const clocks = ['17:00', '17:30', '18:00', '18:30'];
    expect(sunSentence(clocks, [false, false, false, false])).toBe('Out of direct sun for the whole event');
    expect(sunSentence(clocks, [true, true, false, false])).toBe('In direct sun from the start to 18:00');
    expect(sunSentence(clocks, [false, true, false, true])).toBe('In direct sun from 17:30 to 18:00 and from 18:30 to the end');
  });
});

describe('a seat', () => {
  it('names the side of the ground it is on', () => {
    expect(describeSeat(perak, block(perak, 'lower-w'), 1).position).toBe('On halfway, west side');
    expect(describeSeat(perak, block(perak, 'lower-n'), 1).position).toBe('Behind a goal, north side');
  });
  it('is under a roof at Stadium Perak in the west and east stands, not behind the goals', () => {
    expect(describeSeat(perak, block(perak, 'upper-w'), 5).underRoof).toBe(true);
    expect(describeSeat(perak, block(perak, 'upper-e'), 5).underRoof).toBe(true);
    expect(describeSeat(perak, block(perak, 'upper-n'), 5).underRoof).toBe(false);
  });
  it('has nobody ahead in the front row, and somebody lower and nearer in every other', () => {
    expect(describeSeat(kl, block(kl, '112'), 1).eyeInFront).toBeNull();
    const seat = describeSeat(kl, block(kl, '112'), 10);
    expect(seat.eyeInFront![1]).toBeLessThan(seat.eye[1]);
  });
  it('stays in line with the block all the way up', () => {
    // Regression: back rows used to drift sideways by tens of metres.
    const b = block(perak, 'lower-w');
    expect(Math.abs(describeSeat(perak, b, 24).eye[0] - describeSeat(perak, b, 1).eye[0])).toBeLessThan(0.1);
  });
  it('is described against the stage when that is what you look at', () => {
    expect(describeSeat(kl, block(kl, '101'), 5, 'stage').position).toMatch(/stage$/);
    expect(describeSeat(kl, block(kl, '101'), 5, 'nonsense').target.id).toBe('centre');
  });
  it('uses the row letters printed at Unifi Arena, which skip I and O', () => {
    expect([1, 8, 9, 13, 14].map((r) => rowName(arena, r))).toEqual(['A', 'H', 'J', 'N', 'P']);
    expect(rowName(kl, 9)).toBe('9');
  });
  it.each([[0, 1], [999, 22], [7.6, 8]])('clamps row %d to %d', (given, row) => expect(clampRow(block(kl, '112'), given)).toBe(row));
  it('falls back to the middle row for text', () => expect(clampRow(block(kl, '112'), NaN)).toBe(12));
});

describe('block search', () => {
  it.each(['112', 'Blok 112', 'block112', ' BLOK 112 ', 'sec112'])('finds Blok 112 from "%s"', (text) => {
    expect(matchBlocks(kl.blocks, text).map((b) => b.label)).toEqual(['Blok 112']);
  });
  it('puts an exact name before longer ones', () => expect(matchBlocks(perak.blocks, 'lower n')[0]!.label).toBe('Lower N'));
  it('finds nothing for a block that does not exist', () => expect(matchBlocks(kl.blocks, '999')).toEqual([]));
});

describe('group finder', () => {
  it('drops blocks whose rows are too short', () => {
    const party = seatsAcross(kl, block(kl, '112')) + 1;
    expect(findGroupSeating(kl, { ...ALL, partySize: party }, null).map((r) => r.block.id)).not.toContain('112');
  });
  it('filters by roof and by gate, and each filter really removes some', () => {
    for (const [venue, filter] of [[perak, 'underRoof'], [kl, 'nearGate']] as const) {
      const n = findGroupSeating(venue, { ...ALL, [filter]: true }, null).length;
      expect(n).toBeGreaterThan(0);
      expect(n).toBeLessThan(venue.blocks.length);
    }
  });
  it('keeps only shaded blocks in the afternoon, and ignores the filter after dark', () => {
    const at = (start: string) => findGroupSeating(perak, { ...ALL, shaded: true }, sunWindow(perak, { date: '2026-03-20', start }));
    const ids = at('15:00').map((r) => r.block.id);
    expect(ids).toContain('lower-w');
    expect(ids).not.toContain('lower-e');
    expect(at('20:30')).toHaveLength(perak.blocks.length);
  });
  it('sorts', () => {
    const near = findGroupSeating(kl, ALL, null).map((r) => r.seat.metrics.distanceM);
    expect(near).toEqual([...near].sort((a, b) => a - b));
    const over = findGroupSeating(kl, { ...ALL, sort: 'sightline' }, null).map((r) => r.seat.metrics.cValueMm);
    expect(over).toEqual([...over].sort((a, b) => b - a));
  });
});

describe('the saved plan', () => {
  it.each([null, '', '{', 'null', '[]', '{"seats":5,"event":"x"}', '{"seats":[null,{"venueId":"gone","blockId":"1"}]}'])('survives bad storage: %s', (raw) => {
    expect(parsePlan(raw)).toEqual({ seats: [], event: null, lookedUpBlock: false, movedRow: false });
  });
  it('repairs rows and caps the list', () => {
    const seat = { venueId: 'bukit-jalil', blockId: '112', row: 999 };
    const plan = parsePlan(JSON.stringify({ seats: Array(9).fill(seat) }));
    expect(plan.seats).toHaveLength(MAX_SAVED);
    expect(plan.seats[0]!.row).toBe(22);
  });
  it('ticks the checklist off one step at a time', () => {
    const seat = { venueId: 'bukit-jalil', blockId: '112', row: 3 };
    const plan = { seats: [seat], event: null, lookedUpBlock: true, movedRow: false };
    expect(gettingStarted(plan).map((s) => s.done)).toEqual([true, false, false, false]);
    expect(gettingStarted({ ...plan, seats: [seat, { ...seat, row: 4 }] })[2]!.done).toBe(true);
  });
});

describe('obstruction reports', () => {
  it('gives each person one vote, their latest', () => {
    const by = (person: string, type: 'pillar' | 'screen') => ({ person, type });
    expect(onePerPerson([by('a', 'pillar'), by('a', 'pillar'), by('a', 'pillar'), by('b', 'pillar')])).toEqual(['pillar', 'pillar']);
    expect(onePerPerson([by('a', 'pillar'), by('a', 'screen')])).toEqual(['screen']);
  });
  it.each([
    [[], 'unknown', 'No reports yet'],
    [['pillar'], 'reported', '1 report: pillar'],
    [['pillar', 'pillar'], 'reported', '2 reports, most say: pillar'],
    [['pillar', 'pillar', 'screen'], 'reported', '3 reports, most say: pillar'],
    [['pillar', 'pillar', 'pillar', 'screen'], 'confirmed', 'Confirmed: pillar, 3 reports'],
    [['pillar', 'screen', 'railing'], 'disputed', 'Mixed: 3 reports that do not agree'],
  ] as const)('%j is %s', (types, status, text) => {
    const result = aggregate(types);
    expect(result.status).toBe(status);
    expect(statusText(result)).toBe(text);
    expect(statusText(result)).not.toMatch(/clear/i);
  });
});
