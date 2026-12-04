// How many metres of lit string a façade needs, and which strings to buy.
// Same logic for the precomputed config and for any later manual correction.
import { EXTENSION_CORD, LIGHT_STRINGS, type LightString } from './products.ts';

export interface Opening {
  wM: number;
  hM: number;
}

export interface Window extends Opening {
  bottomM: number;
}

export interface Door extends Opening {
  type: 'deur' | 'poort' | 'garage';
}

export interface FacadeMeasurement {
  facadeWidthM: number;
  windows: Window[];
  doors: Door[];
  sillLine: boolean;
}

export interface EstimateBreakdown {
  sillM: number;
  windowsM: number;
  doorsM: number;
  routingM: number;
  subtotalM: number;
  marginM: number;
  neededLitM: number;
}

export interface OrderLine {
  sku: string;
  qty: number;
}

/** Extra string for each jump between elements (around a corner, over a pillar). */
export const ROUTING_PER_ELEMENT_M = 0.5;
export const MARGIN = 0.2;
/** Sill height when a façade has no ground-floor window to read it from. */
export const DEFAULT_SILL_HEIGHT_M = 0.8;
const MAX_STRINGS = 4;

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function sillHeightOf(windows: Window[]): number {
  return windows.length > 0 ? Math.min(...windows.map((w) => w.bottomM)) : DEFAULT_SILL_HEIGHT_M;
}

/**
 * Everything happens at sill height and above:
 * - along the sill/plinth over the wall between the openings (not under windows, not across doors),
 * - up the sides and over the top of every ground-floor window (never its bottom edge),
 * - up the sides of every door from sill height, and over its top.
 */
export function estimateFacade({ facadeWidthM, windows, doors, sillLine }: FacadeMeasurement): EstimateBreakdown {
  const sillHeightM = sillHeightOf(windows);
  const openings = [...windows, ...doors].reduce((s, o) => s + o.wM, 0);
  const sillM = sillLine ? Math.max(0, facadeWidthM - openings) : 0;
  const windowsM = windows.reduce((s, w) => s + w.wM + 2 * w.hM, 0);
  const doorsM = doors.reduce((s, d) => s + d.wM + 2 * Math.max(0, d.hM - sillHeightM), 0);
  const routingM = (windows.length + doors.length) * ROUTING_PER_ELEMENT_M;
  const subtotalM = sillM + windowsM + doorsM + routingM;
  const marginM = subtotalM * MARGIN;
  return {
    sillM: round1(sillM),
    windowsM: round1(windowsM),
    doorsM: round1(doorsM),
    routingM: round1(routingM),
    subtotalM: round1(subtotalM),
    marginM: round1(marginM),
    neededLitM: Math.ceil(subtotalM + marginM),
  };
}

interface Combination {
  strings: LightString[];
  litM: number;
  priceCents: number;
}

function combinations(maxCount: number): Combination[] {
  const grow = (prefix: LightString[], from: number): LightString[][] =>
    prefix.length === maxCount
      ? [prefix]
      : [prefix, ...LIGHT_STRINGS.slice(from).flatMap((s, i) => grow([...prefix, s], from + i))];
  return grow([], 0)
    .filter((strings) => strings.length > 0)
    .map((strings) => ({
      strings,
      litM: strings.reduce((s, x) => s + x.litM, 0),
      priceCents: strings.reduce((s, x) => s + x.priceCents, 0),
    }));
}

const ALL_COMBINATIONS = combinations(MAX_STRINGS);

/** Cheapest set of strings whose lit length covers the need; on equal price, fewer strings. */
export function adviseStrings(neededLitM: number): OrderLine[] {
  const fitting = ALL_COMBINATIONS.filter((c) => c.litM >= neededLitM).sort(
    (a, b) => a.priceCents - b.priceCents || a.strings.length - b.strings.length,
  );
  const best = fitting[0] ?? ALL_COMBINATIONS[ALL_COMBINATIONS.length - 1];
  const counts = best.strings.reduce<Record<string, number>>((acc, s) => ({ ...acc, [s.sku]: (acc[s.sku] ?? 0) + 1 }), {});
  return Object.entries(counts).map(([sku, qty]) => ({ sku, qty }));
}

export function adviseOrder(neededLitM: number): OrderLine[] {
  return [...adviseStrings(neededLitM), { sku: EXTENSION_CORD.sku, qty: 1 }];
}
