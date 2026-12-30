#!/usr/bin/env tsx
/**
 * Checks venue files against Docs/DATA_MODEL.md. Exits 1 on any problem.
 *
 *   npm run validate-venues                    every file in data/venues/
 *   npx tsx scripts/validate-venue.ts perak    files whose name contains "perak"
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildTierRows, compileVenue, seatsPerRow, type Point2, type Venue, type VenueFile,
} from '../packages/geometry/src/index.js';

const venuesDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'venues');
const SEAT_TOLERANCE = 0.1; // Docs/ROADMAP.md Phase 0 exit criterion
const OUTLINE_TOLERANCE_M = 1;

const required = [
  'schemaVersion', 'id', 'name', 'location', 'publishedCapacity', 'buildingHalfExtentsM', 'field',
  'targets', 'tiers', 'sections', 'blockNames', 'roofs', 'gates', 'sources', 'accuracy',
] as const;

/** Convex means every corner turns the same way, which also rules out self-intersection. */
function isConvex(p: readonly Point2[]): boolean {
  const turns = p.map((b, i) => {
    const a = p[(i - 1 + p.length) % p.length]!;
    const c = p[(i + 1) % p.length]!;
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  });
  return turns.every((t) => t > -1e-9) || turns.every((t) => t < 1e-9);
}

function check(venue: Venue): { problems: string[]; seats: number } {
  const problems: string[] = [];
  let seats = 0;

  for (const tier of venue.tiers) {
    if (!['sourced', 'estimated'].includes(tier.confidence)) problems.push(`${tier.id}: no confidence`);
    if (!isConvex(tier.footprint)) problems.push(`${tier.id}: footprint is not convex`);
    const rows = buildTierRows(tier);
    seats += rows.reduce((sum, row) => sum + seatsPerRow(tier, row), 0);

    const back = rows[rows.length - 1]!.path;
    for (const axis of [0, 1] as const) {
      const reach = Math.max(...back.map((p) => Math.abs(p[axis]))) + tier.rowRun;
      const limit = venue.buildingHalfExtentsM[axis];
      if (reach > limit + OUTLINE_TOLERANCE_M) {
        problems.push(`${tier.id}: reaches ${reach.toFixed(1)} m, building ends at ${limit} m`);
      }
    }
  }

  const target = venue.modelledSeats ?? venue.publishedCapacity;
  if (Math.abs(seats - target) / target > SEAT_TOLERANCE) {
    problems.push(`${seats} seats generated, ${target} published`);
  }
  const ids = venue.blocks.map((b) => b.id);
  const repeated = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (repeated.length) problems.push(`repeated block ids: ${repeated.join(', ')}`);
  if (!venue.sources.length) problems.push('sources is empty');
  for (const s of venue.sources) if (!s.url && !s.note) problems.push(`${s.field}: no url and no note`);
  return { problems, seats };
}

const filter = process.argv[2] ?? '';
const files = readdirSync(venuesDir).filter((f) => f.endsWith('.json') && f.includes(filter));
let failed = files.length === 0;
if (failed) console.error(`No venue file matches "${filter}"`);

for (const name of files) {
  let problems: string[];
  let summary = '';
  try {
    const file = JSON.parse(readFileSync(join(venuesDir, name), 'utf-8')) as VenueFile;
    problems = required.filter((key) => file[key] === undefined).map((key) => `missing "${key}"`);
    if (!problems.length) {
      const venue = compileVenue(file);
      const result = check(venue);
      problems = result.problems;
      const target = venue.modelledSeats ?? venue.publishedCapacity;
      const off = ((result.seats - target) / target) * 100;
      summary = `${venue.blocks.length} blocks, ${result.seats} seats (${off >= 0 ? '+' : ''}${off.toFixed(1)}%)`;
    }
  } catch (e) {
    problems = [(e as Error).message];
  }
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${name}  ${summary}`);
  for (const p of problems) console.log(`       ${p}`);
  failed ||= problems.length > 0;
}
process.exit(failed ? 1 : 0);
