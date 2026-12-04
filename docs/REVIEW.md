# Huispagina's nakijken (screenshots)

Elke screenshot een screenshot van de huispagina (`/huis/<nr>`) toont bovenaan de pagina van één gebouw in de Dirk Martensstraat (Aalst):

- links een **Google Street View-foto, gericht op het adres** (het huis staat in principe in het midden van de foto; bij een schuin beeld staat het huis in het midden van het beeld, maar je kijkt er schuin op);
- rechts de **schets** die de site toont: het gelijkvloers met ramen (blauw), deuren (beige, garagepoort groen), en de lichtjes (gele bolletjes).

Regels voor de lichtjes (zo hoort de schets eruit te zien):

- één doorlopende lijn langs de vensterbank/plint over de hele gevelbreedte, alleen onderbroken door deuren (onder de ramen loopt ze door);
- rond elk raam van het gelijkvloers: zijkanten en bovenkant;
- rond elke deur: zijkanten vanaf vensterbankhoogte, en de bovenkant;
- de ramen staan schematisch gelijk verdeeld: hun **positie** hoeft niet te kloppen, hun **aantal, soort en grootte ongeveer** wel.

Wat je per gebouw nagaat:

1. Het aantal ramen op het **gelijkvloers** in de schets tegenover de foto (verdiepingen tellen niet; kelderraampjes in de plint tellen niet; een etalage telt als raam).
2. Het aantal en soort deuren (voordeur, poort/doorrit, garagepoort).
3. Grove verhoudingen: een raam dat op de foto duidelijk breder dan hoog is maar in de schets smal en hoog (of omgekeerd), een deur die veel te klein of te groot is.
4. Of de foto het juiste huis toont (staat er iets anders in het midden, bv. een hoekhuis van een andere straat).
5. Iets vreemds in de schets (lichtjes die nergens op slaan, elementen die overlappen of buiten de gevel vallen).

Bij twijfel mag je ook `data/streetview/<id>.jpg` openen (alleen lokaal, na `node scripts/fetch-streetview.ts`; het loodrechte meetbeeld met de kadastergrenzen, magenta = dit gebouw, cyaan = buren met hun nummers; die lijnen kunnen 1 à 2 m naast zitten).
De huidige gegevens per gebouw staan in `config/houses.json`.

Rapporteer alleen gebouwen waar iets niet klopt, als JSON-array:

```json
[{ "id": "19", "issue": "schets 2 ramen, foto toont 3 ramen op het gelijkvloers", "suggested": { "windows": 3 }, "certainty": "high" }]
```

`certainty`: `high` als het op de foto duidelijk is, `medium` of `low` anders. Wijzig zelf geen bestanden.
