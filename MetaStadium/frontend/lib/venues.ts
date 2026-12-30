import { compileVenue, type Block, type Venue, type VenueFile, type VenueTier } from '@metastadium/geometry';
import axiataArena from '../../data/venues/axiata-arena.json';
import bukitJalil from '../../data/venues/bukit-jalil.json';
import stadiumPerak from '../../data/venues/stadium-perak.json';

// Imported, not read from disk: the same module then works in the build, in
// the browser and on any host. TypeScript widens JSON arrays to number[], so
// the shape is asserted here and checked for real by scripts/validate-venue.ts.
export const venues: readonly Venue[] = [bukitJalil, axiataArena, stadiumPerak].map((file) =>
  compileVenue(file as unknown as VenueFile)
);

export function getVenue(id: string): Venue | undefined {
  return venues.find((v) => v.id === id);
}

export function getBlock(venue: Venue, blockId: string): Block | undefined {
  return venue.blocks.find((b) => b.id === blockId.toLowerCase());
}

export function getTier(venue: Venue, block: Block): VenueTier {
  return venue.tiers.find((t) => t.id === block.tierId)!;
}

/** For components rendered from a route whose params were already checked. */
export function requireSeat(venueId: string, blockId: string) {
  const venue = getVenue(venueId);
  const block = venue && getBlock(venue, blockId);
  if (!venue || !block) throw new Error(`Unknown block ${venueId}/${blockId}`);
  return { venue, block, tier: getTier(venue, block) };
}
