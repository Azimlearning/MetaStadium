export const OBSTRUCTIONS = [
  { id: 'pillar', label: 'Pillar' },
  { id: 'railing', label: 'Railing' },
  { id: 'screen', label: 'Screen' },
  { id: 'camera_platform', label: 'Camera platform' },
  { id: 'safety_net', label: 'Safety net' },
  { id: 'standing_crowd', label: 'Standing crowd' },
  { id: 'other', label: 'Something else' },
] as const;

export type ObstructionType = (typeof OBSTRUCTIONS)[number]['id'];
export type ReportStatus = 'unknown' | 'reported' | 'confirmed' | 'disputed';

/** What the public reads about one block. No names, no free text. */
export interface Aggregate {
  approvedCount: number;
  agreeingCount: number;
  status: ReportStatus;
  dominantType: ObstructionType | null;
}

/** One vote each, the last one given, so nobody can confirm a report alone. */
export function onePerPerson(votes: readonly { person: string; type: ObstructionType }[]): ObstructionType[] {
  return [...new Map(votes.map((v) => [v.person, v.type])).values()];
}

const AGREEING_TO_CONFIRM = 3;

/** Docs/DATA_MODEL.md §3.2. Only approved reports count. */
export function aggregate(approvedTypes: readonly ObstructionType[]): Aggregate {
  const counts = OBSTRUCTIONS
    .map(({ id }) => ({ id, n: approvedTypes.filter((t) => t === id).length }))
    .sort((a, b) => b.n - a.n);
  const top = counts[0]!;
  const approvedCount = approvedTypes.length;
  const status: ReportStatus =
    approvedCount === 0 ? 'unknown'
      : top.n >= AGREEING_TO_CONFIRM ? 'confirmed'
        : approvedCount < 3 || top.n > approvedCount / 2 ? 'reported'
          : 'disputed';
  return { approvedCount, agreeingCount: top.n, status, dominantType: approvedCount ? top.id : null };
}

export const NO_REPORTS: Aggregate = { approvedCount: 0, agreeingCount: 0, status: 'unknown', dominantType: null };

/** Never says the view is clear: no reports only means nobody has reported. */
export function statusText({ status, approvedCount, agreeingCount, dominantType }: Aggregate): string {
  const type = OBSTRUCTIONS.find((o) => o.id === dominantType)?.label.toLowerCase() ?? 'obstruction';
  if (status === 'unknown') return 'No reports yet';
  if (status === 'confirmed') return `Confirmed: ${type}, ${agreeingCount} reports`;
  if (status === 'disputed') return `Mixed: ${approvedCount} reports that do not agree`;
  return approvedCount === 1 ? `1 report: ${type}` : `${approvedCount} reports, most say: ${type}`;
}
