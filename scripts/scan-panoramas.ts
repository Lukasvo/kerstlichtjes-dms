// Samples Street View metadata every few metres along the street to see which panoramas
// (and dates) exist. Output: data/panoramas.json. Metadata calls are free.
import { readFileSync, writeFileSync } from 'node:fs';
import type { BuildingGeometry } from './build-geometry.ts';
import { lambertToLatLng, latLngToLambert } from './lib/geo.ts';

const key = readFileSync('.env.local', 'utf8').match(/GOOGLE_MAPS_API_KEY=(.+)/)![1].trim();
const houses: BuildingGeometry[] = JSON.parse(readFileSync('data/geometry.json', 'utf8'));
const points = houses.flatMap((h) => [h.streetPoint]);
const panos = new Map<string, { panoId: string; date: string; x: number; y: number }>();
for (const point of points) {
  for (const radius of [5, 10]) {
    const { lat, lng } = lambertToLatLng(point);
    const meta = await (await fetch(`https://maps.googleapis.com/maps/api/streetview/metadata?location=${lat},${lng}&radius=${radius}&source=outdoor&key=${key}`)).json();
    if (meta.status !== 'OK') continue;
    const [x, y] = latLngToLambert(meta.location.lat, meta.location.lng);
    panos.set(meta.pano_id, { panoId: meta.pano_id, date: meta.date, x, y });
  }
}
const list = [...panos.values()];
writeFileSync('data/panoramas.json', `${JSON.stringify(list, null, 2)}\n`);
const byDate = list.reduce<Record<string, number>>((acc, p) => ({ ...acc, [p.date]: (acc[p.date] ?? 0) + 1 }), {});
console.log(list.length, 'panorama\'s', byDate);
