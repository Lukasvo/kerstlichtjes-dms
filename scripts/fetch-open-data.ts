// Downloads the open data of Digitaal Vlaanderen for the street into data/raw/.
// Addresses (Adressenregister), building footprints (GRB Gbg) and road axes (Wegenregister),
// all in Lambert 72 (EPSG:31370) so lengths are in metres.
import { mkdir, writeFile } from 'node:fs/promises';
import { STREET } from '../config/street.ts';

const WFS = 'https://geo.api.vlaanderen.be';

function wfsUrl(service: string, typeName: string, extra: Record<string, string>): string {
  const params = new URLSearchParams({
    service: 'WFS',
    version: '2.0.0',
    request: 'GetFeature',
    typeNames: typeName,
    outputFormat: 'application/json',
    srsName: 'EPSG:31370',
    ...extra,
  });
  return `${WFS}/${service}/wfs?${params}`;
}

async function download(url: string, file: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  const body = await response.text();
  await writeFile(file, body);
  const count = JSON.parse(body).features.length;
  console.log(`${file}: ${count} features`);
}

const bbox = `${STREET.bbox.join(',')},EPSG:31370`;

await mkdir('data/raw', { recursive: true });
await download(
  wfsUrl('Adressenregister', 'Adressenregister:Adres', {
    cql_filter: `Straatnaam='${STREET.name}' AND Gemeentenaam='${STREET.municipality}'`,
  }),
  'data/raw/addresses.json',
);
await download(wfsUrl('GRB', 'GRB:GBG', { bbox }), 'data/raw/buildings.json');
await download(wfsUrl('Wegenregister', 'Wegenregister:Wegsegment', { bbox }), 'data/raw/roads.json');
