import type { BuildingGeometry } from '../build-geometry.ts';
import { type Point, add, lambertToLatLng, scale, sub, unit } from './geo.ts';

/** "lat,lng" of the GRB façade midpoint, shifted `shiftM` metres along the façade. */
export function targetLocation(house: BuildingGeometry, shiftM: number): string {
  const dir = unit(sub(house.facade.end, house.facade.start));
  const point: Point = add(house.facade.mid, scale(dir, shiftM));
  const { lat, lng } = lambertToLatLng(point);
  return `${lat.toFixed(7)},${lng.toFixed(7)}`;
}
