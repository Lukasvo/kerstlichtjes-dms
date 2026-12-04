// For houses whose address-aimed Street View photo shows a neighbour: fetch candidate photos
// aimed at the GRB façade midpoint, shifted along the street, into data/streetview/candidates/.
// Usage: node scripts/photo-candidates.ts <id> [<id> ...]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import type { BuildingGeometry } from './build-geometry.ts';
import { targetLocation } from './lib/photoTarget.ts';

const SHIFTS_M = (process.env.SHIFTS ?? "-6,-4.5,-3,-1.5,0,1.5,3,4.5,6").split(",").map(Number);
const key = readFileSync('.env.local', 'utf8').match(/GOOGLE_MAPS_API_KEY=(.+)/)![1].trim();
const geometry: BuildingGeometry[] = JSON.parse(await readFile('data/geometry.json', 'utf8'));
await mkdir('data/streetview/candidates', { recursive: true });

for (const id of process.argv.slice(2)) {
  const house = geometry.find((g) => g.id === id);
  if (!house) continue;
  for (const shift of SHIFTS_M) {
    const location = targetLocation(house, shift);
    const url = `https://maps.googleapis.com/maps/api/streetview?size=640x420&location=${location}&fov=80&pitch=5&source=outdoor&key=${key}`;
    await writeFile(`data/streetview/candidates/${id}_${shift}.jpg`, Buffer.from(await (await fetch(url)).arrayBuffer()));
    console.log(id, shift, location);
  }
}
