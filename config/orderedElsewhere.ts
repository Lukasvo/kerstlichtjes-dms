import { HOUSES } from './houses.ts';

/**
 * Houses that ordered their lights themselves, outside this site. They light up on the street
 * and count as taking part, but are not in the group order or the payments.
 * Use the house id as in config/houses.json (e.g. "34" or "94-96-98").
 */
export const ORDERED_ELSEWHERE: string[] = ['32', '34'];

export function isOrderedElsewhere(houseId: string): boolean {
  return ORDERED_ELSEWHERE.includes(houseId);
}

/** Estimated lit metres of those houses, for the street total. */
export function orderedElsewhereMetres(): number {
  return HOUSES.filter((h) => isOrderedElsewhere(h.id)).reduce((s, h) => s + h.estimate.neededLitM, 0);
}
