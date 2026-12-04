# Volgorde van ramen en deuren aflezen

Per gebouw in de Dirk Martensstraat (Aalst) willen we de volgorde van de openingen op het **gelijkvloers**, van links naar rechts zoals je ze ziet als je op de stoep voor de gevel staat. Bv. `raam deur raam raam`.

- `deur` = elke deur, poort, doorrit of garagepoort; `raam` = elk raam of elke etalage op het gelijkvloers. Kelderraampjes in de plint en verdiepingen tellen niet.
- Gebruik de screenshot een screenshot van de huispagina (`/huis/<nr>`): links de Street View-foto (het gebouw staat in principe in het midden), rechts de schets van de site (ramen blauw, deuren beige/groen; de volgorde in de schets is nog NIET juist, negeer die).
- Is de foto schuin of onduidelijk, open dan ook `data/streetview/<id>.jpg` (loodrecht meetbeeld; magenta lijnen + magenta nummer = dit gebouw volgens het kadaster, cyaan = buren met hun nummer; die lijnen kunnen 1 à 2 m naast zitten, de volgorde van de nummers klopt wel). Ook de meetbeelden en screenshots van de buren kunnen helpen.
- `config/houses.json` geeft per gebouw hoeveel ramen (`windows`) en deuren (`doors`, met `type`) er gemeten zijn, plus `notes`.

Het aantal `raam` en `deur` in je volgorde moet gelijk zijn aan het aantal in houses.json. Zie je op de foto duidelijk een ander aantal, geef dan toch de volgorde zoals je ze ziet en meld het verschil in `countIssue`.

Antwoord met alleen een JSON-object:

```json
{ "22": { "layout": "raam deur raam raam", "certainty": "high" }, "46": { "layout": "deur raam", "certainty": "high", "countIssue": "foto toont 2 ramen, data 1" } }
```

`certainty`: `high` als de foto het duidelijk toont, anders `medium` of `low`. Wijzig geen bestanden.
