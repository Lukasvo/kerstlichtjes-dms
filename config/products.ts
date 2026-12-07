// 123led products used for the group order. Prices incl. 21% VAT, checked on 2026-12-04
// (extension leads on 2026-12-07).
// Light strings are NOT connectable: every string has its own adapter and needs its own socket.

export interface LightString {
  sku: string;
  name: string;
  litM: number;
  cableM: number;
  leds: number;
  priceCents: number;
  url: string;
}

export interface Accessory {
  sku: string;
  name: string;
  priceCents: number;
  url: string;
}

export const LIGHT_STRINGS: LightString[] = [
  {
    sku: 'LS18',
    name: 'Kerstverlichting 21 m (18 m verlicht, 240 lampjes)',
    litM: 18,
    cableM: 21,
    leds: 240,
    priceCents: 1695,
    url: 'https://www.123led.nl/123led-Kerstverlichting-21-meter-extra-warm-wit-warm-wit-240-lampjes-i6257.html',
  },
  {
    sku: 'LS24',
    name: 'Kerstverlichting 27 m (24 m verlicht, 320 lampjes)',
    litM: 24,
    cableM: 27,
    leds: 320,
    priceCents: 1995,
    url: 'https://www.123led.nl/123led-Kerstverlichting-27-meter-extra-warm-wit-warm-wit-320-lampjes-i6258.html',
  },
  {
    sku: 'LS36',
    name: 'Kerstverlichting 39 m (36 m verlicht, 480 lampjes)',
    litM: 36,
    cableM: 39,
    leds: 480,
    priceCents: 2495,
    url: 'https://www.123led.nl/123led-Kerstverlichting-39-meter-extra-warm-wit-warm-wit-480-lampjes-i6259.html',
  },
  {
    sku: 'LS54',
    name: 'Kerstverlichting 57 m (54 m verlicht, 720 lampjes)',
    litM: 54,
    cableM: 57,
    leds: 720,
    priceCents: 3146,
    url: 'https://www.123led.nl/123led-Kerstverlichting-57-meter-extra-warm-wit-warm-wit-720-lampjes-i6260.html',
  },
];

/**
 * Low-voltage (31 V) extension lead between the adapter and the light string, so the adapter
 * can sit further away (e.g. inside, at a socket). Same screw connector as the adapter.
 */
export const EXTENSION_CORD: Accessory = {
  sku: 'EXT5',
  name: 'Verlengsnoer adapter-lichtjes 5 m (31 V)',
  priceCents: 395,
  url: 'https://www.123led.nl/123led-Verlengkabel-voor-koppelbare-kerstverlichting-5-meter-31V-i7759.html',
};

export const EXTENSION_CORD_LONG: Accessory = {
  sku: 'EXT10',
  name: 'Verlengsnoer adapter-lichtjes 10 m (31 V)',
  priceCents: 595,
  url: 'https://www.123led.nl/123led-Verlengkabel-voor-koppelbare-kerstverlichting-10-meter-31V-i7919.html',
};

export const ACCESSORIES: Accessory[] = [EXTENSION_CORD, EXTENSION_CORD_LONG];

export const ALL_PRODUCTS: (LightString | Accessory)[] = [...LIGHT_STRINGS, ...ACCESSORIES];

export function productBySku(sku: string): LightString | Accessory | undefined {
  return ALL_PRODUCTS.find((p) => p.sku === sku);
}
