# Kerstlichtjes Dirk Martensstraat

De buren van de Dirk Martensstraat in Aalst hangen samen kerstlichtjes langs de vensterbanken en rond de ramen en deuren, zodat de hele straat één lange lichtjesketting wordt. Deze site toont per huisnummer hoeveel meter lichtjes je nodig hebt, wat dat kost, en laat je bestellen. Eén buur plaatst daarna de grote bestelling bij 123led en vinkt af wie betaald heeft.

**Live:** https://kerstlichtjes-dms.vercel.app

Deze README heeft twee delen:

1. [Zelf iets aanpassen met Claude Code](#zelf-iets-aanpassen-met-claude-code): voor wie niet kan programmeren.
2. [Technische uitleg](#technische-uitleg): voor wie wil weten hoe het in elkaar zit.

---

## Zelf iets aanpassen met Claude Code

Je hoeft niet te kunnen programmeren. Je zegt in gewone taal wat je wilt veranderen, Claude Code doet het werk en legt uit wat het doet. Deze handleiding neemt je stap voor stap mee.

### Wat is Claude Code?

Claude Code is een programma van Anthropic dat je in een **terminal** gebruikt. Dat is het venster waar je tekstopdrachten intypt: "Terminal" op een Mac, "PowerShell" of "Terminal" op Windows. Je praat er gewoon Nederlands tegen. Claude Code kan bestanden lezen en aanpassen, programma's starten en je aanpassing online zetten. Voor alles wat iets verandert, vraagt het eerst je toestemming.

Uitleg en installatie: https://docs.claude.com/en/docs/claude-code/overview

### Stap 1: wat je nodig hebt (eenmalig)

| Wat | Waarom | Hoe |
|---|---|---|
| Een Claude-abonnement (Pro of hoger) | Claude Code gebruiken | https://claude.ai |
| Claude Code | Het programma zelf | Volg de installatie-instructies op de link hierboven |
| Een GitHub-account | Hier staat de code; je stuurt je aanpassing hierlangs in | https://github.com/signup |

Node.js, pnpm, git en de GitHub-tool `gh` heb je ook nodig, maar die hoef je niet zelf uit te zoeken. Claude Code kan ze voor je installeren (zie stap 2).

### Stap 2: de code op je computer zetten

1. Open een terminal.
2. Maak een map voor je projecten en ga erin, bijvoorbeeld:
   ```
   mkdir Projecten
   cd Projecten
   ```
3. Start Claude Code door `claude` te typen en op Enter te drukken.
4. Typ deze opdracht (kopieer ze gerust):

   > Ik wil meewerken aan https://github.com/Lukasvo/kerstlichtjes-dms. Ik kan niet programmeren. Kijk of git, de GitHub-tool gh, Node.js 24 en pnpm geïnstalleerd zijn en installeer wat ontbreekt. Log me in bij GitHub met gh. Maak dan een fork van de repo op mijn account, clone ze hier en installeer de afhankelijkheden. Leg elke stap kort uit.

   Een **fork** is je eigen kopie van het project op GitHub. Daarin mag je alles proberen zonder iets kapot te maken.
5. Als Claude klaar is, sluit je Claude Code af (typ `/exit`). Ga dan in de nieuwe map en start Claude opnieuw:
   ```
   cd kerstlichtjes-dms
   claude
   ```
   Claude Code leest nu automatisch `CLAUDE.md`, met uitleg over dit project. Vanaf hier weet het hoe alles werkt.

### Stap 3: de site op je eigen computer bekijken

Typ in Claude Code:

> Start de site lokaal en zeg me welk adres ik in mijn browser moet openen.

Claude start dan `pnpm dev`. Open het adres dat het geeft (meestal http://localhost:3000) in je browser. Je ziet de site zoals ze online staat, met jouw aanpassingen erin. De pagina ververst vanzelf als er iets verandert.

Lokaal zijn er twee beperkingen:

- **Geen bestellingen:** lokaal is er geen verbinding met de database, dus bestellen werkt niet. Alles bekijken kan wel.
- **Geen Street View-foto's:** die hebben een sleutel nodig, en zonder sleutel blijft dat vak leeg. De schets van de gevel zie je wel.

### Stap 4: een aanpassing vragen

Zeg zo precies mogelijk wat je wilt. Noem het huisnummer en wat je ziet. Hieronder staan voorbeelden voor wat het vaakst voorkomt.

**Een gevel klopt niet** (aantal ramen, een deur, de volgorde):

> Bij nummer 22 is de volgorde van links naar rechts raam, deur, raam, raam. Pas dat aan, bouw de huizenlijst opnieuw op en toon me hoeveel meter lichtjes dat nu geeft.

> Nummer 57 heeft 2 ramen op het gelijkvloers in plaats van 1, even groot als het raam dat er nu staat.

> De gevel van nummer 40 is 6,2 m breed, niet wat er nu staat.

**Een huis heeft zelf al lichtjes gekocht** (licht dan op in de straat, zonder bestelling):

> Nummer 12 heeft zijn lichtjes zelf al besteld. Duid dat aan.

**Prijzen of producten:**

> De prijs van de streng van 36 meter is nu € 22,95. Pas dat aan.

> Voeg een verlengkabel van 3 m toe aan de producten.

**Teksten op de site:**

> Verander op de startpagina de zin "We hangen samen kerstlichtjes..." in: ...

**De regels voor de lichtjes** (hoe de meters berekend worden):

> Leg me uit hoe de meters per huis berekend worden. Daarna wil ik de marge van 20 naar 25 procent zetten.

Tips:

- **Eén ding per keer.** Kijk het resultaat na voor je aan het volgende begint.
- **Laat het eerst uitleggen** als je twijfelt: "Leg eerst uit wat je zou veranderen, nog niets aanpassen."
- **Toon wat er veranderd is:** "Toon me in gewone taal wat je hebt aangepast."
- **Terugdraaien kan altijd:** "Draai je laatste aanpassing terug."
- **Controleer in je browser:** open de pagina van het huis (bv. http://localhost:3000/huis/22) en kijk of de schets klopt.

### Stap 5: je aanpassing insturen

Tevreden? Typ:

> Controleer of alles nog werkt (typecheck en build). Maak dan een branch, commit mijn aanpassing met een duidelijke beschrijving in het Nederlands, push ze naar mijn fork en open een pull request naar Lukasvo/kerstlichtjes-dms.

Een **pull request** is een voorstel: "kijk eens naar mijn aanpassing". De beheerder van de repo bekijkt het en voegt het toe. Daarna zet Vercel de site automatisch online, binnen een minuut.

Wil je later nog iets aanpassen, begin dan met:

> Haal de laatste versie van Lukasvo/kerstlichtjes-dms binnen in mijn fork, zodat ik met de nieuwste versie werk.

### Wat je beter niet doet

- **Geen geheimen in de code.** Wachtwoorden, sleutels (`.env.local`), de beheerlink (`/beheer?key=...`) of iemands gsm-nummer of rekeningnummer horen niet in een bestand dat naar GitHub gaat. Deze repo is publiek: iedereen kan alles lezen. Claude Code weet dat (het staat in `CLAUDE.md`), maar let er zelf ook op.
- **Geen gegevens van bestellingen.** Die staan in de database, niet in de code, en dat blijft zo.
- **Twijfel je, vraag het eerst.** Bijvoorbeeld: "Is dit veilig om te committen?"

### Waar staat wat?

Je hoeft dit niet te kennen. Claude Code zoekt het zelf. Maar als je wilt weten waar je zit:

| Bestand of map | Wat erin staat |
|---|---|
| `data/measurements/part-*.json` | De metingen per huis: ramen, deuren, volgorde, opmerkingen. **Hier pas je een gevel aan.** |
| `config/houses.json` | De berekende lijst die de site toont. Wordt gemaakt door `node scripts/build-houses.ts`; niet met de hand aanpassen. |
| `config/products.ts` | De producten van 123led met prijzen en links |
| `config/estimate.ts` | De regels: hoeveel meter lichtjes een gevel nodig heeft, en welke strengen je dan koopt |
| `config/settings.ts` | Titel en betaalmededeling. De gegevens van de organisator staan niet hier (zie hieronder). |
| `config/orderedElsewhere.ts` | Huizen die hun lichtjes zelf, buiten de site, besteld hebben |
| `data/photo-targets.json` | Voor welke huizen de Street View-foto anders gericht wordt (als Google het verkeerde huis toont) |
| `app/` | De pagina's: startpagina, huispagina, bevestiging, beheer |
| `components/` | Onderdelen van de pagina's: de straat, de gevelschets, het bestelformulier |
| `docs/` | Werkinstructies voor het opmeten en nakijken van gevels |

---

## Technische uitleg

### Wat de site doet

- **`/`:** de straat van bovenaf (oneven links, even rechts). Wie besteld heeft, licht op, en naburige huizen vormen samen één ketting.
- **`/huis/<nr>`:** de Street View-foto van de gevel, een schets van het gelijkvloers met de lichtjes erop, de berekening en het bestelformulier.
- **`/bestelling/<token>`:** de bevestiging met rekeningnummer, bedrag, mededeling en een QR-code voor de bank-app. Hier kan de buur de bestelling ook aanpassen of annuleren. De link is geheim.
- **`/beheer?key=<sleutel>`:** voor de organisator. Bestellingen, betaald aanvinken, de totalen per product (= de grote bestelling bij 123led) en een CSV-export.
- **`/review`:** alleen lokaal in dev. Alle gevelschetsen naast hun meetbeeld, om na te kijken.

Er is geen online betaling. De buur schrijft het bedrag over en de organisator vinkt het af.

### Hoe de berekening per huis tot stand komt

1. `node scripts/fetch-open-data.ts`: haalt adressen (Adressenregister), gebouwcontouren (GRB) en wegassen (Wegenregister) op bij Digitaal Vlaanderen, in Lambert 72.
2. `node scripts/build-geometry.ts`: berekent per gebouw de gevellijn aan de straat, de gevelbreedte, de kant en de volgorde langs de straat (`data/geometry.json`).
3. `node scripts/fetch-streetview.ts`: haalt per gevel een loodrecht Street View-beeld op, met de kadastergrenzen erop getekend (`data/streetview/`). Dat staat in `.gitignore`: de beelden van Google mogen niet gepubliceerd worden. Daarvoor is `GOOGLE_MAPS_API_KEY` nodig.
4. Op die beelden zijn per huis de ramen, deuren en hun volgorde opgemeten volgens `docs/MEASURING.md` en `docs/LAYOUT.md`, en nagekeken volgens `docs/REVIEW.md` (`data/measurements/*.json`).
5. `node scripts/build-houses.ts`: herschaalt de metingen naar de GRB-breedte, past de regels toe (deur even hoog als de ramen, altijd een vensterbanklijn) en berekent de meters en het advies (`config/estimate.ts`). Het resultaat komt in `config/houses.json`.

Een gevel corrigeren: pas het huis aan in `data/measurements/` en voer stap 5 opnieuw uit.

De regels voor de lichtjes (`config/estimate.ts`):

- langs de vensterbank of plint, op de muur tussen de openingen (niet onder ramen, niet over deuren);
- rond elk raam van het gelijkvloers: links, boven, rechts;
- rond elke deur: links en rechts vanaf vensterbankhoogte, en boven;
- 0,5 m per opening voor de overgangen, plus 20 % marge;
- daarna de goedkoopste combinatie van strengen die lang genoeg is. De strengen zijn niet koppelbaar: elke streng heeft een eigen stekker.

### Database

Supabase (Postgres). `supabase/migrations/001_orders.sql` maakt de tabellen aan. De tabellen zijn dicht voor de API (RLS aan, geen policies). De site roept alleen `SECURITY DEFINER`-functies aan, en elke functie controleert zelf de toegang: het geheime token van een bestelling, of de beheersleutel (als hash opgeslagen). De publishable key wordt alleen server-side gebruikt.

De beheersleutel instellen:

```sql
insert into app_secrets values ('admin_key_sha256', encode(extensions.digest('<sleutel>', 'sha256'), 'hex'))
on conflict (key) do update set value = excluded.value;
```

### Instellingen van de organisator

Persoonlijke gegevens staan niet in deze publieke repo, maar in omgevingsvariabelen: op Vercel onder Settings → Environment Variables, en lokaal in `.env.local` (zie `.env.example`).

| Variabele | Inhoud |
|---|---|
| `ORGANIZER_NAME` | Voornaam van de organisator |
| `ORGANIZER_CONTACT` | Gsm of e-mail, getoond op de site |
| `PAYMENT_IBAN` | Rekeningnummer voor de overschrijving |
| `PAYMENT_ACCOUNT_HOLDER` | Naam op de rekening |
| `ORDER_DEADLINE` | Optioneel, bv. `2026-12-12`; daarna sluit het bestelformulier |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Database |
| `STREETVIEW_BROWSER_KEY` | Street View-foto op de huispagina's (key beperkt tot de site en localhost) |

Na een wijziging op Vercel: Deployments → de laatste → Redeploy.

### Ontwikkelen

```
pnpm install
pnpm dev          # http://localhost:3000
pnpm exec tsc --noEmit -p .   # typecheck
pnpm build
```

Node.js 24, Next.js (App Router), TypeScript. Elke push naar `main` wordt automatisch op Vercel gezet.
