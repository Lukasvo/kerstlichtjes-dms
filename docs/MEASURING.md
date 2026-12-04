# Gevels opmeten op Street View-beelden

Doel: per gebouw in de Dirk Martensstraat (Aalst) de ramen en deuren van het **gelijkvloers** opmeten, zodat we kunnen berekenen hoeveel meter kerstlichtjes elk huis nodig heeft. De lichtjes komen rond elk raam van het gelijkvloers, rond de voordeur (of poort / garagepoort), en langs de vensterbank of plint over de hele gevelbreedte. Verdiepingen tellen niet mee.

## De beelden

Per gebouw (id zoals `34`, `94-96-98`) in `data/streetview/`:

- `<id>.jpg`: 640×640, de camera kijkt **loodrecht** op de gevel, met horizon in het midden. Daardoor is de schaal over het hele gevelvlak gelijk: `pxPerM` pixels per meter, horizontaal en verticaal.
- `<id>-2.jpg`: soms een tweede loodrecht beeld vanaf een ander panorama (brede gevel).
- `<id>-links.jpg`, `<id>-rechts.jpg`: schuine beelden (50° gedraaid) wanneer de gevel niet helemaal in het loodrechte beeld past. Daarop geen overlay en geen schaal: gebruik ze om ramen te **tellen** die buiten het loodrechte beeld vallen. Neem voor hun maten dezelfde maten als de gelijkaardige ramen die je wel kon meten.
- Ruwe beelden zonder overlay: `<id>.raw.jpg`.

Gegevens per beeld in `data/streetview/index.json` (sleutel = id, waarde = lijst van beelden): `pxPerM`, `groundY` (pixel-y van het maaiveld aan de gevel, geel gestippeld), `xStart`/`xEnd` (gevelgrenzen volgens het GRB, magenta), `date` (opnamedatum), `facadeInFrame`.

Overlay op `<id>.jpg`:

- **Magenta lijnen + magenta nummer bovenaan**: de gevel van het gebouw volgens het GRB-kadaster.
- **Cyaan stippellijnen + cyaan nummers**: de gevels van de buren aan dezelfde kant.
- **Geel gestippeld**: geschat maaiveld.
- **Magenta streepjes** op de linker gevelgrens: elke meter boven het maaiveld (0, 1, 2, ... m).

**Let op:** de gps-positie van de Street View-wagen (vooral 2009) kan 1 à 2 m naast zitten. De getekende lijnen staan dus soms 50 à 100 px naast de echte scheidingsmuren. Zoek het juiste huis aan de **volgorde van de nummers** (die klopt altijd) en aan de **zichtbare scheidingsmuren**, kleurverschillen in baksteen, regenpijpen. Het gebouw dat het best overeenkomt met de magenta zone én de magenta label-positie is het doelgebouw. Twijfel je, zeg dat in `notes` en zet `confidence` op `low`.

Meet altijd in pixels en reken om met `pxPerM` van dat beeld. Hoogtes: `(groundY - y) / pxPerM`. Breedtes: `(x2 - x1) / pxPerM`. Zit het maaiveld zichtbaar hoger of lager dan de gele lijn (trap, stoep), corrigeer dan zelf.

## Wat je opmeet

Per gebouw:

- `visibleFacadeWidthM`: breedte van de gevel tussen de zichtbare scheidingsmuren, gemeten op het beeld (niet het GRB-getal overnemen). Bij gedeeltelijk buiten beeld: schat het, en vermeld dat.
- `windows`: elk raam op het gelijkvloers. `{ "wM": breedte, "hM": hoogte van het raam zelf (kozijn, zonder bovenliggende boog of latei), "bottomM": hoogte onderkant boven maaiveld }`. Een etalage of groot raam is ook een raam. Kelderraampjes in de plint: niet meetellen.
- `doors`: elke deur op het gelijkvloers die uitkomt op de straat. `{ "type": "deur" | "poort" | "garage", "wM", "hM" }`. Hoogte inclusief bovenlicht als dat in dezelfde omlijsting zit (zoals nr. 34).
- `sillLine`: `true` als er een doorlopende vensterbank, plint of dorpel is waarlangs een lichtjesslinger over de gevelbreedte kan (bijna altijd `true`). `false` bij bv. een garage of winkelpui zonder zo'n lijn.
- `buildingKind`: `rijhuis` | `appartementsgebouw` | `winkel` | `garage/bedrijf` | `anders`.
- `confidence`: `high` (duidelijk beeld, juist huis zeker), `medium`, `low` (huis niet zeker, auto of boom ervoor, beeld onduidelijk).
- `needsCheck`: `true` als iemand ter plaatse moet kijken (low confidence, gevel grotendeels onzichtbaar, grote twijfel over het aantal ramen).
- `notes`: kort, in het Nederlands, wat opvalt (bv. "rolluik dicht, raam geschat", "huis is sinds 2009 mogelijk verbouwd", "1032L is een achterliggend bedrijf, geen eigen gevel").

## IJkvoorbeeld: nr. 34 (`data/streetview/34.jpg`, pxPerM 51.4, groundY 449)

Witte dubbele poort met bovenlicht in stenen omlijsting, links in het gebouw; rechts twee hoge ramen met grijze stenen omlijsting; doorlopende stenen vensterbank/plint. De gevel loopt rechts buiten beeld; `34-rechts.jpg` bevestigt dat er maar 2 ramen zijn op het gelijkvloers.

```json
{
  "id": "34",
  "visibleFacadeWidthM": 10.4,
  "windows": [
    { "wM": 1.2, "hM": 2.8, "bottomM": 0.8 },
    { "wM": 1.2, "hM": 2.8, "bottomM": 0.8 }
  ],
  "doors": [{ "type": "poort", "wM": 1.9, "hM": 3.4 }],
  "sillLine": true,
  "buildingKind": "rijhuis",
  "confidence": "high",
  "needsCheck": false,
  "notes": "Breedte deels buiten beeld, GRB-breedte overgenomen; 2 ramen bevestigd op schuin beeld rechts."
}
```

Poort: x 258 tot 357 = 99 px = 1,9 m; top omlijsting y 272 → (449 - 272) / 51,4 = 3,4 m. Raam: x 415 tot 478 = 1,2 m; y 265 tot 410 → onderkant 0,8 m, bovenkant 3,6 m, hoogte 2,8 m.

## Resultaat

Schrijf een JSON-array met één object per gebouw (zelfde velden als het voorbeeld) naar het bestand dat je opdracht noemt. Geen tekst eromheen. Elk opgegeven id moet erin staan, ook als je weinig kon zien (dan `confidence: "low"`, `needsCheck: true` en je beste schatting).
