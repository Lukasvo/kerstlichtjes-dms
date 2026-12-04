// Turns the raw open data into one entry per building on the street:
// which house numbers it carries, its façade line facing the street, the façade width,
// which side of the street it is on and where along the street it sits.
// Output: data/geometry.json
import { readFile, writeFile } from 'node:fs/promises';
import { STREET } from '../config/street.ts';
import {
  type Point,
  type Segment,
  bearing,
  cross,

  distanceToRing,
  dot,
  lambertToLatLng,
  length,
  midpoint,
  nearestSegment,
  pointInRing,
  sub,
  unit,
} from './lib/geo.ts';

interface Feature<P> {
  properties: P;
  geometry: { type: string; coordinates: unknown };
}

interface AddressProps {
  Huisnummer: string;
  Busnummer: string | null;
  AdresStatus: string;
}

interface BuildingProps {
  OIDN: number;
  LBLTYPE: string;
}

interface RoadProps {
  linkerstraatnaam: string;
  rechterstraatnaam: string;
}

export interface BuildingGeometry {
  id: string;
  numbers: string[];
  grbId: number;
  buildingType: string;
  side: 'even' | 'odd';
  chainage: number;
  frontageM: number;
  facade: { start: Point; end: Point; mid: Point; normal: Point };
  streetPoint: Point;
  setbackM: number;
  facadeMidLatLng: { lat: number; lng: number };
  streetPointLatLng: { lat: number; lng: number };
  headingToFacade: number;
  ring: Point[];
}

const FRONT_ZONE_M = 1.5;
const MAX_SETBACK_M = 25;
const MIN_FRONTAGE_M = 2;

async function readFeatures<P>(file: string): Promise<Feature<P>[]> {
  return JSON.parse(await readFile(file, 'utf8')).features;
}

function outerRing(geometry: Feature<unknown>['geometry']): Point[] {
  const coordinates = geometry.coordinates as Point[][] | Point[][][];
  const ring = geometry.type === 'MultiPolygon' ? (coordinates as Point[][][])[0][0] : (coordinates as Point[][])[0];
  return ring.slice(0, -1);
}

function lineSegments(geometry: Feature<unknown>['geometry']): Segment[] {
  const lines = geometry.type === 'MultiLineString' ? (geometry.coordinates as Point[][]) : [geometry.coordinates as Point[]];
  return lines.flatMap((line) => line.slice(1).map((b, i) => ({ a: line[i], b })));
}

/** Principal axis of the street, used to orient segments and measure chainage. */
function principalAxis(points: Point[]): { origin: Point; axis: Point } {
  const n = points.length;
  const origin: Point = [points.reduce((s, p) => s + p[0], 0) / n, points.reduce((s, p) => s + p[1], 0) / n];
  const [sxx, syy, sxy] = points.reduce(
    ([xx, yy, xy], p) => {
      const [dx, dy] = sub(p, origin);
      return [xx + dx * dx, yy + dy * dy, xy + dx * dy];
    },
    [0, 0, 0],
  );
  const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  return { origin, axis: [Math.cos(angle), Math.sin(angle)] };
}

function orient(segment: Segment, axis: Point): Segment {
  return dot(sub(segment.b, segment.a), axis) >= 0 ? segment : { a: segment.b, b: segment.a };
}

function houseNumberValue(number: string): number {
  return Number.parseInt(number, 10);
}

/**
 * The façade is the front zone of the footprint: every vertex within FRONT_ZONE_M of the
 * vertex closest to the street. Its width is the extent of that zone along the street, so
 * stepped or zigzag façades (bay windows, recessed doors) still count in full.
 */
function facadeOf(ring: Point[], street: Segment[]) {
  const depths = ring.map((p) => ({ p, ...nearestSegment(p, street) }));
  const closest = Math.min(...depths.map((d) => d.dist));
  if (closest > MAX_SETBACK_M) return null;
  const front = depths.filter((d) => d.dist <= closest + FRONT_ZONE_M);
  const anchor = depths.find((d) => d.dist === closest)!;
  const streetDir = unit(sub(anchor.segment.b, anchor.segment.a));
  const along = (p: Point) => dot(p, streetDir);
  const sorted = [...front].sort((x, y) => along(x.p) - along(y.p));
  const start = sorted[0].p;
  const end = sorted[sorted.length - 1].p;
  const frontageM = along(end) - along(start);
  if (frontageM < MIN_FRONTAGE_M) return null;
  const mid = midpoint(start, end);
  const nearest = nearestSegment(mid, street);
  return { frontageM, start, end, mid, streetPoint: nearest.point, setbackM: nearest.dist, streetDir };
}

const addresses = (await readFeatures<AddressProps>('data/raw/addresses.json')).filter(
  (f) => !f.properties.Busnummer && f.properties.AdresStatus === 'InGebruik',
);
const buildings = (await readFeatures<BuildingProps>('data/raw/buildings.json')).map((f) => ({
  grbId: f.properties.OIDN,
  type: f.properties.LBLTYPE,
  ring: outerRing(f.geometry),
}));
const roads = (await readFeatures<RoadProps>('data/raw/roads.json')).filter(
  (f) => f.properties.linkerstraatnaam === STREET.name || f.properties.rechterstraatnaam === STREET.name,
);
const rawStreet = roads.flatMap((f) => lineSegments(f.geometry));
const { origin, axis } = principalAxis(rawStreet.flatMap((s) => [s.a, s.b]));
const street = rawStreet.map((s) => orient(s, axis));

const byBuilding = new Map<number, { building: (typeof buildings)[number]; numbers: string[] }>();
const unmatched: string[] = [];
for (const address of addresses) {
  const point = address.geometry.coordinates as Point;
  const inside = buildings.find((b) => pointInRing(point, b.ring));
  const near = inside ?? buildings.map((b) => ({ b, d: distanceToRing(point, b.ring) })).sort((x, y) => x.d - y.d).find((x) => x.d < 8)?.b;
  if (!near) {
    unmatched.push(address.properties.Huisnummer);
    continue;
  }
  const entry = byBuilding.get(near.grbId) ?? { building: near, numbers: [] };
  entry.numbers.push(address.properties.Huisnummer);
  byBuilding.set(near.grbId, entry);
}

const result: BuildingGeometry[] = [];
for (const { building, numbers } of byBuilding.values()) {
  const facade = facadeOf(building.ring, street);
  const sortedNumbers = [...numbers].sort((x, y) => houseNumberValue(x) - houseNumberValue(y) || x.localeCompare(y));
  if (!facade) {
    unmatched.push(...sortedNumbers.map((n) => `${n} (geen gevel)`));
    continue;
  }
  // Perpendicular to the street, pointing from the façade towards the street.
  const perpendicular: Point = [-facade.streetDir[1], facade.streetDir[0]];
  const normal: Point = dot(perpendicular, sub(facade.streetPoint, facade.mid)) >= 0 ? perpendicular : [-perpendicular[0], -perpendicular[1]];
  const nearest = nearestSegment(facade.mid, street);
  const side = cross(sub(nearest.segment.b, nearest.segment.a), sub(facade.mid, nearest.segment.a)) > 0 ? 'left' : 'right';
  result.push({
    id: sortedNumbers.join('-'),
    numbers: sortedNumbers,
    grbId: building.grbId,
    buildingType: building.type,
    side: houseNumberValue(sortedNumbers[0]) % 2 === 0 ? 'even' : 'odd',
    chainage: Math.round(dot(sub(facade.mid, origin), axis) * 10) / 10,
    frontageM: Math.round(facade.frontageM * 100) / 100,
    facade: { start: facade.start, end: facade.end, mid: facade.mid, normal },
    streetPoint: facade.streetPoint,
    setbackM: Math.round(facade.setbackM * 10) / 10,
    facadeMidLatLng: lambertToLatLng(facade.mid),
    streetPointLatLng: lambertToLatLng(facade.streetPoint),
    headingToFacade: Math.round(bearing(facade.streetPoint, facade.mid)),
    ring: building.ring,
  });
  // Keep the geometric side for a sanity check against the parity of the numbers.
  (result[result.length - 1] as BuildingGeometry & { geometricSide: string }).geometricSide = side;
}

result.sort((x, y) => x.chainage - y.chainage);
await writeFile('data/geometry.json', `${JSON.stringify(result, null, 2)}\n`);

console.log(`${result.length} gebouwen, ${addresses.length} adressen, niet gekoppeld: ${unmatched.join(', ') || 'geen'}`);
for (const b of result) {
  const g = (b as BuildingGeometry & { geometricSide: string }).geometricSide;
  console.log(
    `${b.id.padEnd(12)} ${b.side.padEnd(4)} ${g.padEnd(5)} km ${String(b.chainage).padStart(7)}  gevel ${b.frontageM.toFixed(1).padStart(5)} m  rooilijn ${b.setbackM} m  ${b.buildingType}`,
  );
}
console.log(`straatlengte ~ ${Math.round(street.reduce((s, x) => s + length(sub(x.b, x.a)), 0))} m`);
