import proj4 from 'proj4';

export type Point = [number, number];

export interface Segment {
  a: Point;
  b: Point;
}

const LAMBERT72 =
  '+proj=lcc +lat_1=51.16666723333333 +lat_2=49.8333339 +lat_0=90 +lon_0=4.367486666666666 ' +
  '+x_0=150000.013 +y_0=5400088.438 +ellps=intl ' +
  '+towgs84=-106.8686,52.2978,-103.7239,0.3366,-0.457,1.8422,-1.2747 +units=m +no_defs';

const toWgs84 = proj4(LAMBERT72, 'EPSG:4326');

/** Lambert 72 (x, y) to { lat, lng }. */
export function lambertToLatLng([x, y]: Point): { lat: number; lng: number } {
  const [lng, lat] = toWgs84.forward([x, y]);
  return { lat, lng };
}

/** { lat, lng } to Lambert 72 (x, y). */
export function latLngToLambert(lat: number, lng: number): Point {
  const [x, y] = toWgs84.inverse([lng, lat]);
  return [x, y];
}

export function sub(a: Point, b: Point): Point {
  return [a[0] - b[0], a[1] - b[1]];
}

export function add(a: Point, b: Point): Point {
  return [a[0] + b[0], a[1] + b[1]];
}

export function scale(a: Point, k: number): Point {
  return [a[0] * k, a[1] * k];
}

export function dot(a: Point, b: Point): number {
  return a[0] * b[0] + a[1] * b[1];
}

export function cross(a: Point, b: Point): number {
  return a[0] * b[1] - a[1] * b[0];
}

export function length(a: Point): number {
  return Math.hypot(a[0], a[1]);
}

export function distance(a: Point, b: Point): number {
  return length(sub(a, b));
}

export function unit(a: Point): Point {
  return scale(a, 1 / length(a));
}

export function midpoint(a: Point, b: Point): Point {
  return scale(add(a, b), 0.5);
}

/** Closest point on segment ab to p. */
export function projectOnSegment(p: Point, { a, b }: Segment): Point {
  const ab = sub(b, a);
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab)));
  return add(a, scale(ab, t));
}

export function nearestSegment(p: Point, segments: Segment[]): { segment: Segment; point: Point; dist: number } {
  const ranked = segments
    .map((segment) => {
      const point = projectOnSegment(p, segment);
      return { segment, point, dist: distance(p, point) };
    })
    .sort((x, y) => x.dist - y.dist);
  return ranked[0];
}

export function pointInRing(p: Point, ring: Point[]): boolean {
  const inside = ring.reduce(
    (acc, a, i) => {
      const b = ring[(i + 1) % ring.length];
      const crosses = a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0];
      return crosses ? !acc : acc;
    },
    false,
  );
  return inside;
}

export function distanceToRing(p: Point, ring: Point[]): number {
  return Math.min(...ring.map((a, i) => distance(p, projectOnSegment(p, { a, b: ring[(i + 1) % ring.length] }))));
}

/** Compass bearing in degrees (0 = north, clockwise) from a to b in Lambert 72. */
export function bearing(a: Point, b: Point): number {
  const [dx, dy] = sub(b, a);
  return ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
}
