import SunCalc from 'suncalc';
import { isShaded, seatPosition, sunDirection, type Block, type Point3, type Venue } from '@metastadium/geometry';
import { getTier } from './venues';

export interface EventTime {
  /** YYYY-MM-DD, at the venue. */
  date: string;
  /** HH:MM, at the venue. */
  start: string;
}

export const EVENT_HOURS = 3;
const STEP_MIN = 30;

export function isValidEvent(e: EventTime | null | undefined): e is EventTime {
  // The year starts with 20 because a date field reports 0002, 0020 and 0202 on the way to 2027.
  return !!e && /^20\d{2}-\d{2}-\d{2}$/.test(e.date) && /^([01]\d|2[0-3]):[0-5]\d$/.test(e.start)
    && !Number.isNaN(Date.parse(`${e.date}T00:00:00Z`))
    && new Date(`${e.date}T00:00:00Z`).toISOString().startsWith(e.date);
}

/**
 * The instant a wall clock in `timeZone` shows this date and time. The phone
 * or server reading this may be in another zone, so its own clock is no use.
 */
export function zonedInstant({ date, start }: EventTime, timeZone: string): Date {
  const asUtc = Date.parse(`${date}T${start}:00Z`);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(asUtc);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  const shownThere = Date.parse(`${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:00Z`);
  return new Date(asUtc - (shownThere - asUtc));
}

export function clockAt(at: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).format(at);
}

export interface SunWindow {
  instants: { at: Date; clock: string; direction: Point3 }[];
  sunset: string;
  /** The sun is down for the whole event. */
  dark: boolean;
}

/** Where the sun is, every half hour from the start of the event. */
export function sunWindow(venue: Venue, event: EventTime): SunWindow {
  const { lat, lon, timezone, orientationDeg } = venue.location;
  const start = zonedInstant(event, timezone);
  const instants = Array.from({ length: (EVENT_HOURS * 60) / STEP_MIN + 1 }, (_, i) => {
    const at = new Date(start.getTime() + i * STEP_MIN * 60_000);
    const { altitude, azimuth } = SunCalc.getPosition(at, lat, lon);
    return { at, clock: clockAt(at, timezone), direction: sunDirection(altitude, azimuth, orientationDeg) };
  });
  const noon = zonedInstant({ ...event, start: '12:00' }, timezone);
  return {
    instants,
    sunset: clockAt(SunCalc.getTimes(noon, lat, lon).sunset, timezone),
    dark: instants.every((i) => i.direction[1] <= 0),
  };
}

/** Front, middle and back rows at both edges and the centre of the block. */
function samplePoints(venue: Venue, block: Block): Point3[] {
  const tier = getTier(venue, block);
  const rows = [block.rowStart, Math.round((block.rowStart + block.rowEnd) / 2), block.rowEnd];
  const arcs = [block.arcStartM, (block.arcStartM + block.arcEndM) / 2, block.arcEndM];
  return rows.flatMap((row) => arcs.map((arc) => seatPosition(tier, row - 1, arc)));
}

/** Is this one seat in direct sun at each instant, under a clear sky? */
export function seatSun(venue: Venue, eye: Point3, window: SunWindow): boolean[] {
  return window.instants.map(({ direction }) => !isShaded(eye, direction, venue.roofs, venue.rim));
}

/** Share of the event one seat spends in direct sun. Null when that is no question: indoors or after dark. */
export function seatSunShare(venue: Venue, eye: Point3, window: SunWindow | null): number | null {
  return window && !window.dark && venue.type === 'outdoor_bowl' ? average(seatSun(venue, eye, window).map(Number)) : null;
}

/** Share of the block in direct sun (0 to 1) at each instant, under a clear sky. */
export function blockSun(venue: Venue, block: Block, window: SunWindow): number[] {
  const points = samplePoints(venue, block);
  return window.instants.map(({ direction }) =>
    points.filter((p) => !isShaded(p, direction, venue.roofs, venue.rim)).length / points.length
  );
}

export function average(values: readonly number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}
