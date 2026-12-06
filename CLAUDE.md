# CLAUDE.md: Kerstlichtjes Dirk Martensstraat

Site voor de gezamenlijke bestelling van kerstlichtjes in de Dirk Martensstraat (Aalst). Next.js (App Router) + TypeScript + Supabase, gehost op Vercel. De README legt alles uit; lees die als je de context nog niet kent.

## Wie je helpt

De mensen die met dit project werken, zijn vaak buren die **niet kunnen programmeren** en hun eerste stappen zetten met Claude Code.

- Praat **Nederlands**, in gewone taal. Leg kort uit wat je doet en waarom, zonder jargon. Gebruik je toch een vakterm (commit, branch, pull request), leg die dan in één zin uit.
- Doe één aanpassing per keer. Toon daarna in gewone taal wat er veranderd is, en hoe ze het in de browser kunnen nakijken (bv. http://localhost:3000/huis/22).
- Vraag het als iets onduidelijk is (welk huis, welke kant, hoeveel ramen), in plaats van te gokken.
- Push en open een pull request alleen als de gebruiker dat vraagt. Werk via hun fork; ze hebben meestal geen schrijfrechten op `Lukasvo/kerstlichtjes-dms`.

## Publieke repo: geen geheimen, geen persoonsgegevens

- Commit nooit `.env.local` of andere sleutels, de beheersleutel of beheerlink, gsm-nummers, e-mailadressen, IBAN's of gegevens van bestellingen.
- Gegevens van de organisator komen uit omgevingsvariabelen (`config/settings.ts`, `.env.example`), niet uit code.
- Street View-beelden (`data/streetview/`) zijn van Google en blijven buiten git.

## Veelvoorkomende taken

**Een gevel aanpassen** (ramen, deuren, volgorde, breedte):

1. Zoek het huis in `data/measurements/part-*.json` (veld `id`, bv. `"22"` of `"94-96-98"`).
2. Pas aan:
   - `windows`: `[{ wM, hM, bottomM }]`;
   - `doors`: `[{ type: "deur" | "poort" | "garage", wM, hM }]`;
   - `layout`: volgorde van links naar rechts, bv. `"raam deur raam raam"` (deur staat voor elke deur, poort of garagepoort; de aantallen moeten kloppen met `windows` en `doors`);
   - `facadeWidthOverrideM`: alleen als de kadasterbreedte niet klopt. Met dit veld worden de maten niet meer herschaald.

   Zet een korte uitleg met datum in `notes`.
3. Voer `node scripts/build-houses.ts` uit. Dat schrijft `config/houses.json` (pas dat nooit met de hand aan) en meldt fouten in `layout`.
4. Kijk het na op `/huis/<nr>` en eventueel `/review`.

Let op bij het herschalen: zonder `facadeWidthOverrideM` worden alle maten van een huis herschaald met (kadasterbreedte / `visibleFacadeWidthM`). Wil je exacte maten invullen, zet dan `visibleFacadeWidthM` gelijk aan de kadasterbreedte (`grbFacadeWidthM` in `config/houses.json`), of gebruik `facadeWidthOverrideM`.

**Regels voor de lichtjes** staan in `config/estimate.ts` (berekening) en `components/FacadeDrawing.tsx` (tekening). Houd die twee gelijk:

- vensterbanklijn op de muur tussen de openingen (niet onder ramen, niet over deuren), bij elke gevel;
- ramen: links, boven, rechts;
- deuren: zijkanten vanaf vensterbankhoogte, en boven;
- een gewone deur is even hoog als het hoogste raam (`scripts/build-houses.ts`);
- 20 % marge.

**Huis heeft zelf al besteld** (buiten de site): voeg de id toe aan `config/orderedElsewhere.ts`. Het huis licht dan op in de straat, toont geen bestelformulier en telt niet mee in de grote bestelling.

**Producten en prijzen:** `config/products.ts`. **Teksten:** `app/` en `components/`.

**Foto toont het verkeerde huis:** zet een verschuiving in meter langs de gevel in `data/photo-targets.json`. `node scripts/photo-candidates.ts <id>` haalt kandidaten op, maar heeft `GOOGLE_MAPS_API_KEY` nodig. Zonder die sleutel kun je dit niet testen; zeg dat dan.

## Controleren voor je iets instuurt

```
pnpm exec tsc --noEmit -p .
pnpm build
```

Lokaal draait de site zonder database: pagina's werken, bestellen niet. Zonder `STREETVIEW_BROWSER_KEY` blijft de foto leeg. Dat is normaal.

## Commits en pull requests

- Commitberichten en pull-requestbeschrijvingen in het Nederlands. Beschrijf wat er verandert en waarom (bv. "Nr. 22: volgorde raam-deur-raam-raam, gezien ter plaatse").
- Eén onderwerp per pull request.
