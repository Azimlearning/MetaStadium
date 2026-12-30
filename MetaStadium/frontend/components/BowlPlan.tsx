import type { Block, Point2, Point3, Venue } from '@metastadium/geometry';
import { blockOutline, toNorthUp } from '@/lib/plan-view';
import { TIER_COLORS } from '@/lib/colors';

/**
 * The venue from above, north up, drawn from the same geometry as the 3D view.
 * It is the home page thumbnail, the picture while 3D loads, and the whole
 * picture where WebGL is missing.
 */
export function BowlPlan({
  venue, className, colorOf, href, highlight, seat, target, showGates = false, title,
}: {
  venue: Venue;
  className?: string;
  colorOf?: (block: Block) => string;
  /** Makes each block a link. */
  href?: (block: Block) => string;
  highlight?: string;
  seat?: Point3;
  target?: Point3;
  showGates?: boolean;
  title: string;
}) {
  const at = (p: Point2) => toNorthUp(venue, p).map((v) => v.toFixed(1)).join(',');
  const path = (points: readonly Point2[]) => `M${points.map(at).join('L')}Z`;
  const football = venue.field.type === 'football';
  const { lengthM, widthM } = football ? venue.field : venue.field.focus;
  const field: Point2[] = [
    [lengthM / 2, widthM / 2], [lengthM / 2, -widthM / 2], [-lengthM / 2, -widthM / 2], [-lengthM / 2, widthM / 2],
  ];

  const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) =>
    toNorthUp(venue, [a! * venue.buildingHalfExtentsM[0], b! * venue.buildingHalfExtentsM[1]])
  );
  const pad = showGates ? 26 : 6;
  const halfW = Math.max(...corners.map((c) => Math.abs(c[0]))) + pad;
  const halfH = Math.max(...corners.map((c) => Math.abs(c[1]))) + pad;
  const seatXY = seat && toNorthUp(venue, [seat[0], seat[2]]);
  const targetXY = target && toNorthUp(venue, [target[0], target[2]]);

  return (
    <svg
      viewBox={`${-halfW} ${-halfH} ${2 * halfW} ${2 * halfH}`}
      className={className}
      role={href ? 'group' : 'img'}
      aria-label={title}
    >
      <path d={path(field)} fill={football ? '#1C3B2A' : '#2A323B'} stroke="#8A97A5" strokeWidth={0.6} />
      {venue.blocks.map((block) => {
        const on = block.id === highlight;
        const shape = (
          <path
            d={path(blockOutline(venue, block))}
            fill={on ? '#E6EAEF' : (colorOf?.(block) ?? TIER_COLORS[venue.tiers.findIndex((t) => t.id === block.tierId)])}
            fillOpacity={on || colorOf ? 1 : 0.55}
            className={href ? 'transition-[fill-opacity] hover:fill-accent hover:[fill-opacity:1] group-focus-visible:fill-accent group-focus-visible:[fill-opacity:1]' : undefined}
          />
        );
        return href ? (
          <a key={block.id} href={href(block)} aria-label={block.label} className="group">
            <title>{block.label}</title>
            {shape}
          </a>
        ) : (
          <g key={block.id}>{shape}</g>
        );
      })}
      {showGates && venue.gates.map((gate) => {
        const [x, y] = toNorthUp(venue, gate.position);
        return (
          <g key={gate.id}>
            <circle cx={x} cy={y} r={7} fill="#0B0D10" stroke="#8A97A5" />
            <text x={x} y={y} fontSize={9} fill="#E6EAEF" textAnchor="middle" dominantBaseline="central" className="font-mono">
              {gate.id}
            </text>
          </g>
        );
      })}
      {seatXY && targetXY && (
        <line x1={seatXY[0]} y1={seatXY[1]} x2={targetXY[0]} y2={targetXY[1]} stroke="#4FD1C5" strokeWidth={1.2} strokeDasharray="4 3" />
      )}
      {seatXY && <circle cx={seatXY[0]} cy={seatXY[1]} r={4} fill="#4FD1C5" stroke="#0B0D10" strokeWidth={1.2} />}
    </svg>
  );
}
