// Fetches one Street View image per façade, looking straight at the façade (perpendicular),
// so positions on the façade map linearly to pixels. Draws the façade edges (from GRB),
// the estimated ground line and a metre scale on top, for measuring windows and doors.
// Images stay local (data/streetview/, gitignored); they are never published.
// Usage: node scripts/fetch-streetview.ts [houseId ...]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import type { BuildingGeometry } from './build-geometry.ts';
import { sevenSegmentText } from './lib/sevenSegment.ts';
import { type Point, add, dot, lambertToLatLng, latLngToLambert, scale, sub } from './lib/geo.ts';

const SIZE = 640;
const CAMERA_HEIGHT_M = 2.5;
const MARGIN_M = 0.8;
const MAX_FOV = 120;
const MIN_FOV = 40;
const OUT_DIR = 'data/streetview';
const WIDE_FACADE_M = 7;
const EDGE_INSET_M = 2.5;
const OBLIQUE_TURN_DEG = 50;

function readKey(): string {
  const line = readFileSync('.env.local', 'utf8')
    .split('\n')
    .find((l) => l.startsWith('GOOGLE_MAPS_API_KEY='));
  if (!line) throw new Error('GOOGLE_MAPS_API_KEY ontbreekt in .env.local');
  return line.slice('GOOGLE_MAPS_API_KEY='.length).trim();
}

interface Metadata {
  status: string;
  pano_id?: string;
  date?: string;
  location?: { lat: number; lng: number };
}

export interface StreetviewShot {
  id: string;
  panoId: string;
  date: string;
  heading: number;
  fov: number;
  focalPx: number;
  distanceM: number;
  pxPerM: number;
  xStart: number;
  xEnd: number;
  groundY: number;
  facadeInFrame: boolean;
  file: string;
  obliqueFiles?: string[];
}

const key = readKey();
const houses: BuildingGeometry[] = JSON.parse(await readFile('data/geometry.json', 'utf8'));
const only = process.argv.slice(2);
const selected = only.length > 0 ? houses.filter((h) => only.includes(h.id)) : houses;

await mkdir(OUT_DIR, { recursive: true });

async function metadataAt(point: Point): Promise<Metadata> {
  const { lat, lng } = lambertToLatLng(point);
  const url = `https://maps.googleapis.com/maps/api/streetview/metadata?location=${lat},${lng}&radius=15&source=outdoor&key=${key}`;
  return (await fetch(url)).json() as Promise<Metadata>;
}

/** Street points to look from: one in front of the façade, or two (near each end) for a wide façade. */
function cameraTargets(house: BuildingGeometry): Point[] {
  const { start, end, normal } = house.facade;
  const offset = scale(normal, house.setbackM);
  const at = (t: number): Point => add(add(start, scale(sub(end, start), t)), offset);
  if (house.frontageM <= WIDE_FACADE_M) return [at(0.5)];
  const t = EDGE_INSET_M / house.frontageM;
  return [at(t), at(1 - t)];
}

interface Boundary {
  label: string;
  x1: number;
  x2: number;
  isTarget: boolean;
}

function overlaySvg(shot: Omit<StreetviewShot, 'file'>, boundaries: Boundary[]): string {
  const visible = boundaries.filter((b) => b.x2 > -50 && b.x1 < SIZE + 50);
  const neighbourLines = visible
    .filter((b) => !b.isTarget)
    .flatMap((b) => [b.x1, b.x2])
    .map((x) => `<line x1="${x}" y1="30" x2="${x}" y2="${shot.groundY}" stroke="#0ff" stroke-width="1" stroke-dasharray="4 4"/>`);
  const labels = visible.map((b) => {
    const cx = Math.min(Math.max((b.x1 + b.x2) / 2, 30), SIZE - 30);
    return sevenSegmentText(b.label, cx, b.isTarget ? 22 : 52, b.isTarget ? '#f0f' : '#0ff', b.isTarget ? 18 : 12);
  });
  const ticks = Array.from({ length: 6 }, (_, i) => i).map((m) => {
    const y = shot.groundY - m * shot.pxPerM;
    const x = Math.min(Math.max(shot.xStart, 10), SIZE - 10);
    return `<line x1="${x - 8}" y1="${y}" x2="${x + 8}" y2="${y}" stroke="#f0f" stroke-width="2"/>`;
  });
  return `<svg width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg">
${neighbourLines.join('\n')}
<line x1="${shot.xStart}" y1="0" x2="${shot.xStart}" y2="${SIZE}" stroke="#f0f" stroke-width="2"/>
<line x1="${shot.xEnd}" y1="0" x2="${shot.xEnd}" y2="${SIZE}" stroke="#f0f" stroke-width="2"/>
<line x1="0" y1="${shot.groundY}" x2="${SIZE}" y2="${shot.groundY}" stroke="#ff0" stroke-width="1" stroke-dasharray="6 4"/>
${ticks.join('\n')}
${labels.join('\n')}
</svg>`;
}

/** Façade boundaries of all buildings on the same side, projected into this shot. */
function boundariesFor(house: BuildingGeometry, camera: Point, right: Point, focalPx: number): Boundary[] {
  return houses
    .filter((other) => other.side === house.side)
    .map((other) => {
      const d = dot(sub(camera, other.facade.mid), other.facade.normal);
      const toX = (p: Point) => SIZE / 2 + (dot(sub(p, camera), right) * focalPx) / d;
      const [x1, x2] = [toX(other.facade.start), toX(other.facade.end)].sort((a, b) => a - b);
      return { label: other.numbers.join('-'), x1: Math.round(x1), x2: Math.round(x2), isTarget: other.id === house.id };
    });
}

async function shoot(house: BuildingGeometry, meta: Metadata & { pano_id: string; location: { lat: number; lng: number } }, suffix: string): Promise<StreetviewShot> {
  const camera: Point = latLngToLambert(meta.location.lat, meta.location.lng);
  const normal = house.facade.normal; // from façade towards street
  const toCamera = sub(camera, house.facade.mid);
  const distanceM = dot(toCamera, normal);
  // Right-hand direction in the image when looking at the façade (looking along -normal).
  const right: Point = [-normal[1], normal[0]];
  const lateral = (p: Point) => dot(sub(p, camera), right);
  const latStart = lateral(house.facade.start);
  const latEnd = lateral(house.facade.end);
  const halfWidthM = Math.max(Math.abs(latStart), Math.abs(latEnd)) + MARGIN_M;
  const wantedFov = (2 * Math.atan(halfWidthM / distanceM) * 180) / Math.PI;
  const fov = Math.round(Math.min(MAX_FOV, Math.max(MIN_FOV, wantedFov)));
  const focalPx = SIZE / 2 / Math.tan((fov * Math.PI) / 360);
  const lookDir: Point = [-normal[0], -normal[1]];
  const heading = Math.round((((Math.atan2(lookDir[0], lookDir[1]) * 180) / Math.PI + 360) % 360) * 10) / 10;
  const pxPerM = focalPx / distanceM;
  const [xA, xB] = [SIZE / 2 + latStart * pxPerM, SIZE / 2 + latEnd * pxPerM].sort((a, b) => a - b);
  const shot = {
    id: house.id,
    panoId: meta.pano_id,
    date: meta.date ?? '?',
    heading,
    fov,
    focalPx: Math.round(focalPx),
    distanceM: Math.round(distanceM * 10) / 10,
    pxPerM: Math.round(pxPerM * 10) / 10,
    xStart: Math.round(xA),
    xEnd: Math.round(xB),
    groundY: Math.round(SIZE / 2 + CAMERA_HEIGHT_M * pxPerM),
    facadeInFrame: wantedFov <= MAX_FOV,
  };
  const url = `https://maps.googleapis.com/maps/api/streetview?size=${SIZE}x${SIZE}&pano=${meta.pano_id}&heading=${heading}&pitch=0&fov=${fov}&source=outdoor&key=${key}`;
  const image = Buffer.from(await (await fetch(url)).arrayBuffer());
  const file = `${OUT_DIR}/${house.id}${suffix}.jpg`;
  await writeFile(`${OUT_DIR}/${house.id}${suffix}.raw.jpg`, image);
  await sharp(image)
    .composite([{ input: Buffer.from(overlaySvg(shot, boundariesFor(house, camera, right, focalPx))), top: 0, left: 0 }])
    .jpeg({ quality: 85 })
    .toFile(file);
  return { ...shot, file };
}

type ShotResult = StreetviewShot[] | { error: string };

async function shootHouse(house: BuildingGeometry): Promise<ShotResult> {
  const metas = await Promise.all(cameraTargets(house).map(metadataAt));
  const usable = metas.filter((m): m is Metadata & { pano_id: string; location: { lat: number; lng: number } } => m.status === 'OK' && !!m.pano_id && !!m.location);
  const unique = usable.filter((m, i) => usable.findIndex((x) => x.pano_id === m.pano_id) === i);
  if (unique.length === 0) return { error: metas[0]?.status ?? 'geen panorama' };
  const shots = await Promise.all(unique.map((meta, i) => shoot(house, meta, i === 0 ? '' : `-${i + 1}`)));
  if (shots.some((shot) => shot.facadeInFrame)) return shots;
  // The façade does not fit in one straight shot: add oblique views left and right from the same panorama.
  const base = shots[0];
  await Promise.all(
    [
      ['links', -OBLIQUE_TURN_DEG],
      ['rechts', OBLIQUE_TURN_DEG],
    ].map(async ([side, turn]) => {
      const heading = (base.heading + Number(turn) + 360) % 360;
      const url = `https://maps.googleapis.com/maps/api/streetview?size=${SIZE}x${SIZE}&pano=${base.panoId}&heading=${heading}&pitch=0&fov=90&source=outdoor&key=${key}`;
      await writeFile(`${OUT_DIR}/${house.id}-${side}.jpg`, Buffer.from(await (await fetch(url)).arrayBuffer()));
    }),
  );
  return shots.map((shot) => ({ ...shot, obliqueFiles: [`${OUT_DIR}/${house.id}-links.jpg`, `${OUT_DIR}/${house.id}-rechts.jpg`] }));
}

const indexFile = `${OUT_DIR}/index.json`;
const index: Record<string, ShotResult> = existsSync(indexFile) ? JSON.parse(await readFile(indexFile, 'utf8')) : {};
for (const house of selected) {
  const result = await shootHouse(house);
  index[house.id] = result;
  const summary = Array.isArray(result)
    ? result.map((r) => `${r.date} fov ${r.fov} d ${r.distanceM}m${r.facadeInFrame ? '' : ' (deels buiten beeld)'}`).join(' | ')
    : `FOUT ${result.error}`;
  console.log(house.id.padEnd(10), summary);
}
await writeFile(indexFile, `${JSON.stringify(index, null, 2)}\n`);
