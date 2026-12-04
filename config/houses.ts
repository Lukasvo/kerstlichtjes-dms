import data from './houses.json' with { type: 'json' };
import type { Door, EstimateBreakdown, OrderLine, Window } from './estimate.ts';

export interface House {
  id: string;
  numbers: string[];
  side: 'even' | 'odd';
  order: number;
  chainageM: number;
  facadeWidthM: number;
  grbFacadeWidthM: number;
  windows: Window[];
  doors: Door[];
  sillLine: boolean;
  /** Openings left to right as seen from the street ('deur' covers doors, gates and garage doors). */
  layout: ('raam' | 'deur')[] | null;
  buildingKind: string;
  estimate: EstimateBreakdown;
  advice: OrderLine[];
  source: 'streetview' | 'photo' | 'manual';
  streetviewDate: string | null;
  /** "lat,lng" to aim the photo at instead of the address, when Google's address point is off. */
  photoLocation: string | null;
  /** Panorama and view used to measure the façade; the image itself is loaded from Google. */
  streetview: { panoId: string; heading: number; fov: number } | null;
  confidence: 'high' | 'medium' | 'low';
  needsCheck: boolean;
  notes: string;
}

export const HOUSES = data as House[];

export function houseByNumber(number: string): House | undefined {
  return HOUSES.find((h) => h.numbers.includes(number) || h.id === number);
}
