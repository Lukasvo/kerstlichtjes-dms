import Link from 'next/link';
import type { House } from '@/config/houses';

interface StreetProps {
  houses: House[];
  litHouseIds: Set<string>;
}

const PX_PER_M = 3;
const WIDTH = 360;
const HOUSE_DEPTH = 120;
const STREET_HALF = 30;
const TOP = 30;
const BULB_SPACING = 6;

/**
 * The street from above, number 1 at the top: odd numbers on the left, even on the right,
 * each façade as long as it really is. Houses that ordered light up, and neighbouring lit
 * houses join into one garland along the street.
 */
export function Street({ houses, litHouseIds }: StreetProps) {
  const maxChainage = Math.max(...houses.map((h) => h.chainageM + h.facadeWidthM / 2));
  const minChainage = Math.min(...houses.map((h) => h.chainageM - h.facadeWidthM / 2));
  const height = TOP * 2 + (maxChainage - minChainage) * PX_PER_M;
  const yOf = (chainage: number) => TOP + (maxChainage - chainage) * PX_PER_M;
  const centre = WIDTH / 2;

  return (
    <svg className="street" viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label="Kaart van de straat met de huizen die meedoen">
      <rect x={centre - STREET_HALF} y={0} width={STREET_HALF * 2} height={height} fill="var(--bg-sunken)" />
      <line x1={centre} y1={0} x2={centre} y2={height} stroke="var(--line)" strokeDasharray="8 10" />
      {houses.map((house) => (
        <HouseBlock key={house.id} house={house} isLit={litHouseIds.has(house.id)} yOf={yOf} centre={centre} />
      ))}
    </svg>
  );
}

function HouseBlock({ house, isLit, yOf, centre }: { house: House; isLit: boolean; yOf: (c: number) => number; centre: number }) {
  const isOdd = house.side === 'odd';
  const y1 = yOf(house.chainageM + house.facadeWidthM / 2);
  const y2 = yOf(house.chainageM - house.facadeWidthM / 2);
  const h = Math.max(4, y2 - y1 - 1);
  const frontX = isOdd ? centre - STREET_HALF - 4 : centre + STREET_HALF + 4;
  const x = isOdd ? frontX - HOUSE_DEPTH : frontX;
  const label = house.numbers.join(' · ');
  const bulbs = isLit ? bulbPositions(y1, y1 + h) : [];
  return (
    <Link href={`/huis/${encodeURIComponent(house.numbers[0])}`} aria-label={`Nummer ${label}${isLit ? ', doet mee' : ''}`}>
      <rect
        x={x}
        y={y1}
        width={HOUSE_DEPTH}
        height={h}
        rx={2}
        fill={isLit ? 'var(--brick)' : 'var(--brick-dim)'}
        stroke="var(--bg)"
        strokeWidth={1}
      />
      <text
        x={isOdd ? frontX - 8 : frontX + 8}
        y={y1 + h / 2 + 4}
        textAnchor={isOdd ? 'end' : 'start'}
        fontSize={h < 12 ? 7 : 10}
        fill={isLit ? 'var(--light)' : 'var(--text-muted)'}
      >
        {label}
      </text>
      {bulbs.map((by) => (
        <circle key={by} className="bulb" cx={frontX} cy={by} r={1.8} />
      ))}
    </Link>
  );
}

function bulbPositions(from: number, to: number): number[] {
  const count = Math.max(1, Math.floor((to - from) / BULB_SPACING));
  return Array.from({ length: count + 1 }, (_, i) => Math.round((from + ((to - from) * i) / count) * 10) / 10);
}
