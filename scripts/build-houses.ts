// Merges the GRB geometry and the Street View measurements into config/houses.json,
// the precomputed configuration the website reads.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { type Door, type Window, adviseOrder, estimateFacade } from '../config/estimate.ts';
import type { House } from '../config/houses.ts';
import type { BuildingGeometry } from './build-geometry.ts';
import { targetLocation } from './lib/photoTarget.ts';

interface Measurement {
  id: string;
  visibleFacadeWidthM: number;
  windows: Window[];
  doors: Door[];
  sillLine: boolean;
  buildingKind: string;
  confidence: 'high' | 'medium' | 'low';
  needsCheck: boolean;
  notes: string;
  /** Façade width checked on the photo, when the GRB split between two houses is off. */
  facadeWidthOverrideM?: number;
  /** Openings left to right as seen from the street, e.g. "raam deur raam raam". */
  layout?: string;
}

interface Shot {
  date: string;
  panoId: string;
  heading: number;
  fov: number;
}

/**
 * The Street View scale depends on the camera distance, which the GPS error of the
 * panoramas throws off, and the three measuring passes corrected it differently.
 * The GRB façade width is exact, so every measurement is rescaled to it
 * (factor = GRB width / measured width, limited to 0.8-1.3 so a genuinely different
 * visible width, such as a pillar or a passage, does not distort the openings).
 */
const MIN_SCALE = 0.8;
const MAX_SCALE = 1.3;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function normalise(m: Measurement, grbWidthM: number): Measurement {
  const raw = m.visibleFacadeWidthM > 0 ? grbWidthM / m.visibleFacadeWidthM : 1;
  const k = Math.min(MAX_SCALE, Math.max(MIN_SCALE, raw));
  return {
    ...m,
    windows: m.windows.map((w) => ({ wM: round2(w.wM * k), hM: round2(w.hM * k), bottomM: round2(w.bottomM * k) })),
    doors: m.doors.map((d) => ({ type: d.type, wM: round2(d.wM * k), hM: round2(d.hM * k) })),
  };
}

function parseLayout(layout: string | undefined, windows: number, doors: number, id: string): ('raam' | 'deur')[] | null {
  if (!layout) return null;
  const parts = layout.trim().split(/\s+/);
  const valid = parts.every((p) => p === 'raam' || p === 'deur');
  const counts = parts.filter((p) => p === 'raam').length === windows && parts.filter((p) => p === 'deur').length === doors;
  if (!valid || !counts) {
    console.warn(`Volgorde "${layout}" van ${id} past niet bij ${windows} ramen en ${doors} deuren; genegeerd.`);
    return null;
  }
  return parts as ('raam' | 'deur')[];
}

/**
 * In this street a front door (with its transom) ends at the same height as the ground-floor
 * windows. The Street View readings scatter around that line, so a 'deur' is set to the top of
 * the highest window. Gates and garage doors keep their measured height.
 */
function alignDoorsWithWindows(m: Measurement): Measurement {
  if (m.windows.length === 0) return m;
  const windowTop = Math.max(...m.windows.map((w) => w.bottomM + w.hM));
  return { ...m, doors: m.doors.map((d) => (d.type === 'deur' ? { ...d, hM: round2(windowTop) } : d)) };
}

const geometry: BuildingGeometry[] = JSON.parse(readFileSync('data/geometry.json', 'utf8'));
const shots: Record<string, Shot[] | { error: string }> = JSON.parse(readFileSync('data/streetview/index.json', 'utf8'));
const measurements = new Map<string, Measurement>(
  readdirSync('data/measurements')
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(`data/measurements/${f}`, 'utf8')) as Measurement[])
    .map((m) => [m.id, m]),
);

/** Per house: shift (m along the façade) for the photo target, when the address-aimed photo shows a neighbour. */
const photoShifts: Record<string, number> = existsSync('data/photo-targets.json') ? JSON.parse(readFileSync('data/photo-targets.json', 'utf8')) : {};

const missing = geometry.filter((g) => !measurements.has(g.id)).map((g) => g.id);
if (missing.length > 0) console.warn(`Geen meting voor: ${missing.join(', ')}`);

const houses: House[] = geometry
  .filter((g) => measurements.has(g.id))
  .map((g, index) => {
    const raw = measurements.get(g.id)!;
    const facadeWidthM = raw.facadeWidthOverrideM ?? g.frontageM;
    const m = alignDoorsWithWindows(raw.facadeWidthOverrideM ? raw : normalise(raw, g.frontageM));
    // Every façade gets the horizontal line at sill height, also without a real sill
    // (garage + door façades, shop fronts): it is what makes the street one chain.
    const sillLine = true;
    const estimate = estimateFacade({ facadeWidthM, windows: m.windows, doors: m.doors, sillLine });
    const shot = shots[g.id];
    return {
      id: g.id,
      numbers: g.numbers,
      side: g.side,
      order: index,
      chainageM: g.chainage,
      facadeWidthM,
      grbFacadeWidthM: g.frontageM,
      windows: m.windows,
      doors: m.doors,
      sillLine,
      layout: parseLayout(m.layout, m.windows.length, m.doors.length, g.id),
      buildingKind: m.buildingKind,
      estimate,
      advice: adviseOrder(estimate.neededLitM),
      source: 'streetview',
      streetviewDate: Array.isArray(shot) ? shot[0].date : null,
      photoLocation: g.id in photoShifts ? targetLocation(g, photoShifts[g.id]) : null,
      streetview: Array.isArray(shot) ? { panoId: shot[0].panoId, heading: shot[0].heading, fov: shot[0].fov } : null,
      confidence: m.confidence,
      needsCheck: m.needsCheck,
      notes: m.notes,
    };
  });

writeFileSync('config/houses.json', `${JSON.stringify(houses, null, 2)}\n`);
const total = houses.reduce((s, h) => s + h.estimate.neededLitM, 0);
console.log(`${houses.length} gebouwen, samen ${total} m lichtjes, ${houses.filter((h) => h.needsCheck).length} na te kijken`);
