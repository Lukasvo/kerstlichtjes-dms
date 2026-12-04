import { sillHeightOf } from '@/config/estimate';
import type { House } from '@/config/houses';

const PX_PER_M = 60;
const MIN_STOREY_M = 4.6;
const HEADROOM_M = 0.5;
const PAD = 16;
const BULB_SPACING_M = 0.25;

interface Element {
  kind: 'window' | 'door';
  x: number;
  wM: number;
  hM: number;
  bottomM: number;
  type?: string;
}

/**
 * Schematic ground floor of the façade with the light string drawn on it, from the
 * measured windows and doors, in their order along the façade, spread evenly: Street View
 * gave the sizes and the order, not the exact positions.
 */
export function FacadeDrawing({ house }: { house: House }) {
  const width = house.facadeWidthM;
  const elements = layout(house);
  // Raised ground floors: make the drawn storey tall enough for the highest opening.
  const STOREY_M = Math.max(MIN_STOREY_M, ...elements.map((e) => e.bottomM + e.hM + HEADROOM_M));
  const sillM = sillHeightOf(house.windows);
  const W = width * PX_PER_M + PAD * 2;
  const H = STOREY_M * PX_PER_M + PAD * 2;
  const X = (m: number) => PAD + m * PX_PER_M;
  const Y = (m: number) => PAD + (STOREY_M - m) * PX_PER_M;
  const path = lightPath(house, elements, sillM);

  return (
    <svg className="facade" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Schets van de gevel van nummer ${house.numbers.join(', ')}`}>
      <rect x={X(0)} y={Y(STOREY_M)} width={width * PX_PER_M} height={STOREY_M * PX_PER_M} fill="var(--brick)" />
      <rect x={X(0)} y={Y(sillM)} width={width * PX_PER_M} height={sillM * PX_PER_M} fill="#8d8a84" opacity={0.6} />
      {elements.map((el, i) => (
        <rect
          key={i}
          x={X(el.x)}
          y={Y(el.bottomM + el.hM)}
          width={el.wM * PX_PER_M}
          height={el.hM * PX_PER_M}
          fill={el.kind === 'door' ? (el.type === 'garage' ? '#5d6b5f' : 'var(--door)') : 'var(--window)'}
          stroke="#c9c4ba"
          strokeWidth={3}
        />
      ))}
      <line x1={X(0) - PAD} y1={Y(0)} x2={X(width) + PAD} y2={Y(0)} stroke="var(--text-muted)" strokeWidth={2} />
      {path.map(([xm, ym], i) => (
        <circle key={i} className="bulb" cx={X(xm)} cy={Y(ym)} r={3.2} />
      ))}
    </svg>
  );
}

function layout(house: House): Element[] {
  const doors = house.doors.map((d) => ({ kind: 'door' as const, wM: d.wM, hM: d.hM, bottomM: 0, type: d.type }));
  const windows = house.windows.map((w) => ({ kind: 'window' as const, wM: w.wM, hM: w.hM, bottomM: w.bottomM }));
  // Left to right as measured; without a known order: doors first, then windows.
  const order = house.layout ?? [...doors.map(() => 'deur' as const), ...windows.map(() => 'raam' as const)];
  const queues = { deur: [...doors], raam: [...windows] };
  const items: Omit<Element, 'x'>[] = order.map((kind) => queues[kind].shift()!).filter(Boolean);
  const used = items.reduce((s, e) => s + e.wM, 0);
  // Keep every opening inside the façade: shrink widths for the drawing when they add up to too much.
  const minGap = 0.15;
  const room = house.facadeWidthM - minGap * (items.length + 1);
  const shrink = used > room ? room / used : 1;
  const fitted = items.map((e) => ({ ...e, wM: e.wM * shrink }));
  const gap = (house.facadeWidthM - used * shrink) / (items.length + 1);
  return fitted.reduce<Element[]>((acc, item) => {
    const prev = acc[acc.length - 1];
    const x = prev ? prev.x + prev.wM + gap : gap;
    return [...acc, { ...item, x }];
  }, []);
}

/** Points along the light string: sill line on the wall between the openings, window and door frames (left, top, right) from sill height up. */
function lightPath(house: House, elements: Element[], sillM: number): [number, number][] {
  const dots = (x1: number, y1: number, x2: number, y2: number): [number, number][] => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(1, Math.round(len / BULB_SPACING_M));
    return Array.from({ length: n + 1 }, (_, i) => [x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n] as [number, number]);
  };
  const sill = house.sillLine
    ? dots(0, sillM, house.facadeWidthM, sillM).filter(([x]) => !elements.some((e) => x > e.x - 0.02 && x < e.x + e.wM + 0.02))
    : [];
  const frames = elements.flatMap((e) => {
    const top = e.bottomM + e.hM + 0.08;
    const left = e.x - 0.08;
    const right = e.x + e.wM + 0.08;
    const bottom = Math.max(e.bottomM, sillM);
    return [...dots(left, bottom, left, top), ...dots(left, top, right, top), ...dots(right, top, right, bottom)];
  });
  return [...sill, ...frames];
}
