# Whisky Atlas

Nederlandstalige, interactieve kaart van Schotse whiskydistilleerderijen. Klik een punt op de kaart (of een kaart in de
lijst), filter op regio, rokerigheid en smaakprofiel, en open per distilleerderij een eigen detailpagina
(`/whiskyatlas/distilleerderij/:slug`).

Stack: React 19, Next.js 16 (App Router, `basePath` `/whiskyatlas`), TypeScript, Vitest + Testing Library.

## Bediening

De kaart vult het scherm. Op breed scherm (≥ 1100 px) staan de filters links en de lijst rechts naast de kaart; met de
knoppen **Filters** en **Lijst** onderaan klap je ze in of uit. Op kleinere schermen zijn het schuifpanelen onderaan
(één tegelijk; Escape of ✕ sluit). Een punt op de kaart (muis of toets) opent een modal met een link naar de
detailpagina; "Toon op kaart" in de lijst zoomt alleen naar het punt, zonder modal.

Punten die dicht bij elkaar liggen worden op de kaart samengevoegd tot een cirkel met het aantal. Klik erop of activeer
hem met Enter/spatie om in te zoomen tot de afzonderlijke punten zichtbaar zijn; de min-knop (**Zoom uit**, rechts op de kaart) gaat
een stap terug. Een cluster is een ring in de bestaande regiokleuren, verdeeld naar het aantal distilleerderijen per
regio (één kleur als alles uit één regio komt); het getal in het midden is het totaal en het toegankelijke label noemt
de regio's ("Groep van 3 distilleerderijen (2 Speyside, 1 Islay)").

De standaardweergave (`OVERVIEW` in `src/mapViewport.ts`) snijdt het nagenoeg lege noorden van Shetland af: alle 150
distilleerderijen, ook Orkney, blijven in beeld. Op een scherm waar de hoogte de schaal bepaalt (typisch een staand
scherm of telefoon) is de kaart daardoor ca. 24% groter dan de volledige kaart; is de breedte beperkend of zijn de
zijpanelen open, dan is de winst kleiner, en het openen of sluiten van panelen vergroot de kaart niet. Shetland en de
volledige kaart blijven bereikbaar door naar het noorden te slepen of uit te zoomen; **Herstel kaart** keert terug naar
deze standaardweergave.

De kaart is te verschuiven en te zoomen zonder bibliotheek: slepen met de muis of één vinger, scrollwiel of twee vingers
(pinch) om te zoomen, begrensd tussen de volledige kaart van Schotland en ca. 24 kaarteenheden breed. Een sleepbeweging activeert nooit per
ongeluk een punt of cluster. Rechts op de kaart staan icoonknoppen (plus, min, herstel) met de namen **Zoom in**, **Zoom uit** en **Herstel kaart** (terug naar de
oorspronkelijke weergave); op desktop staan ze links naast het open Distilleerderijen-paneel. Met de kaart gefocust: pijltjestoetsen verschuiven, `+`/`-` zoomen en `0` herstelt. De
detailpagina toont een kaart zonder deze bediening. Punten die op exact dezelfde plek liggen worden bij inzoomen op een kleine cirkel uitgewaaierd, zodat ze
allemaal bereikbaar blijven. De lijst rechts is alfabetisch en bevat altijd alle resultaten, ook als de kaart groepeert.
Met **Zoek op naam** (boven de lijst) filter je lijst én kaart op naam, samen met de regio-, rook- en smaakfilters. De modal toont waar beschikbaar een foto uit Wikimedia Commons met fotograaf, licentie en bronlink.
De foto wordt pas bij selectie gezocht; bestanden zonder controleerbare credit en licentie worden niet getoond.

## Vereisten

Node.js **22.22.2+, 24.15+ of 26+** (getest met 24.16). De standaard Node 20.10 is te oud voor de testtoolchain. Met nvm:

```bash
export PATH="$HOME/.nvm/versions/node/v24.16.0/bin:$PATH"
```

## Commando's

```bash
npm install
npm run dev        # ontwikkelserver op http://localhost:3000/whiskyatlas (deep links werken)
npm run build      # Next.js-productiebuild (incl. typecheck) naar .next
npm start          # serveert de build op http://localhost:3000/whiskyatlas
npm test           # Vitest: filters, zoeken, clustering, dataset, navigatie en 404-pagina
npm run build:map  # optioneel: kaartpad opnieuw genereren uit Natural Earth (downloadt ~40 MB)
```

Detailpagina's worden bij de build statisch voorgerenderd (`generateStaticParams`); onbekende adressen geven een echte
404. `vercel.json` kiest het Next.js-framework; de app draait onder `/whiskyatlas` via `basePath` in `next.config.ts`
(waarde in `lib/base-path.ts`). Er zijn geen SPA-rewrites meer nodig.

## Gegevens, kaart en bronnen

- **Kaart:** [Natural Earth](https://www.naturalearthdata.com/) 1:10m Admin 1 (Schotse council areas), **publiek domein**
  (geen bronvermelding verplicht; die staat er toch). Vereenvoudigd door `scripts/build-map.mjs` en opgeslagen in
  `src/data/scotland-map.ts` (gegenereerd bestand). Rockall is bewust weggelaten.
  De kaart is een eigen SVG zonder kaarttegels of trackers. De detailmodal vraagt bij selectie fotogegevens op bij
  Wikimedia Commons; de afbeelding wordt via Next Image geladen.
- **Distilleerderijen:** 150 actieve malt-distilleerderijen in zes regio's. De 21 oorspronkelijk samengestelde profielen
  staan in `src/data/distilleries.ts`; overige namen en coördinaten zijn gebaseerd op de actuele
  [SWA-distilleerderijenkaart](https://www.scotch-whisky.org.uk/discover-scotch/distillery-map/) en de bijbehorende
  lijst (oktober 2026). Grain-only locaties en dubbele grain/malt-pinnen zijn weggelaten. Balmaud heeft geen kaartcoördinaat
  in de SWA-data; daar is het postcodecentrum uit [Postcodes.io](https://postcodes.io/) gebruikt. Smaakprofielen en
  whiskyselecties zijn alleen ingevuld waar ze afzonderlijk zijn samengesteld; ontbrekende gegevens worden niet verzonnen.
  Regio's volgen de gangbare whiskyregio-indeling (geen officiële grenzen; "Eilanden" is een praktische verzamelgroep,
  Islay en Campbeltown staan apart). Rokerigheid en smaak beschrijven de typische huisstijl van de standaardreeks en zijn
  een indicatieve vereenvoudiging, geen beoordeling. Coördinaten zijn op ca. 1 km nauwkeurig; de coastline is
  vereenvoudigd, dus een kustdistilleerderij kan op de kaart tot ca. 1,5 km van de kust in zee vallen.
  Oprichtingsjaren zijn de algemeen vermelde jaren; waar twijfel was, is geen jaar opgenomen. Controleer details bij de
  distilleerderij zelf voordat je erop vertrouwt.
- **Filters:** regio en rokerigheid zijn enkelvoudig; smaak is meervoudig met "minstens één van" binnen de smaken en
  "en" tussen de drie filtergroepen. De filters staan in de URL (`?regio=islay&rook=sterk&smaak=fruitig,zoet`).
  Zoeken op naam (`&zoek=glen`) is hoofdletter- en accentongevoelig, telt niet als filter en wordt niet gewist door
  "Filters wissen".

## Structuur

```
app/                       Next.js-routes: layout (metadata), /, /distilleerderij/[slug], not-found
lib/base-path.ts           basePath /whiskyatlas
src/filters.ts             filterlogica, naamzoeker, sortering + URL-parameters
src/clusters.ts            groeperen van kaartpunten (clusters, uitwaaieren)
src/mapViewport.ts         zoom- en pangrenzen van de kaart
src/data/                  dataset en kaartgeometrie
src/components/, views/    UI (views = pagina-inhoud; niet `pages/`, dat Next.js als Pages Router zou lezen)
src/styles/atlas.css       stijl (donker, kaart-eerst, responsive, prefers-reduced-motion)
```

## Oude Angular-bestanden (niet meer in gebruik)

Dit project was eerder een Angular-piramidesite. Die is vervangen; Angular staat niet meer in `package.json` en draait
niet meer. De oude bestanden zijn bewust **niet verwijderd**. Ze worden door de
nieuwe build/config genegeerd en mogen door jou veilig worden opgeruimd:

- `src/app/` (incl. `rooms.ts`), `src/main.ts`, `src/index.html`, `src/styles.css` (de Next.js-routes staan in `/app`)
- `angular.json`, `tsconfig.app.json`, `tsconfig.spec.json`
- `public/favicon.ico` (nieuw icoon: `public/favicon.svg`)
- `dist/egypt/` en `dist/whisky-atlas/` (oude builds; de nieuwe build gaat naar `.next/`)

`tsconfig.json` is wél vervangen door een Next.js-configuratie (`src/app` en `src/main.ts` zijn daar uitgesloten).
