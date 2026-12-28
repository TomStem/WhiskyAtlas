# Whisky Atlas Schotland

Nederlandstalige, interactieve kaart van Schotse whiskydistilleerderijen. Klik een punt op de kaart (of een kaart in de
lijst), filter op regio, rokerigheid en smaakprofiel, en open per distilleerderij een eigen detailpagina
(`/whiskyatlas/distilleerderij/:slug`).

Stack: React 19, React Router v7 (library mode, `createBrowserRouter`), TypeScript, Vite, Vitest + Testing Library.

## Bediening

De kaart vult het scherm. Op breed scherm (≥ 1100 px) staan de filters links en de lijst rechts naast de kaart; met de
knoppen **Filters** en **Lijst** onderaan klap je ze in of uit. Op kleinere schermen zijn het schuifpanelen onderaan
(één tegelijk; Escape of ✕ sluit). Een punt selecteren (muis, toets of "Toon op kaart") toont een kaartje met een link
naar de detailpagina.

## Vereisten

Node.js **22.12 of nieuwer** (getest met 24.16). De standaard Node 20.10 is te oud voor Vite 8. Met nvm:

```bash
export PATH="$HOME/.nvm/versions/node/v24.16.0/bin:$PATH"
```

## Commando's

```bash
npm install
npm run dev        # ontwikkelserver op http://localhost:5173/whiskyatlas/ (deep links werken)
npm run build      # typecheck + productiebuild naar dist/whisky-atlas
npm run preview    # serveert de build op http://localhost:4173/whiskyatlas/ (met SPA-fallback)
npm test           # Vitest: filters, dataset en routing (deep link, 404)
npm run build:map  # optioneel: kaartpad opnieuw genereren uit Natural Earth (downloadt ~40 MB)
```

Bij hosting van de build moet de server onbekende paden naar `index.html` doorsturen (SPA-fallback), anders werken
directe links naar detailpagina's niet. `vercel.json` regelt dit voor Vercel en serveert de app onder `/whiskyatlas/`.

## Gegevens, kaart en bronnen

- **Kaart:** [Natural Earth](https://www.naturalearthdata.com/) 1:10m Admin 1 (Schotse council areas), **publiek domein**
  (geen bronvermelding verplicht; die staat er toch). Vereenvoudigd door `scripts/build-map.mjs` en opgeslagen in
  `src/data/scotland-map.ts` (gegenereerd bestand). Rockall is bewust weggelaten.
  De kaart is een eigen SVG: er worden **geen kaarttegels, externe API's, fonts of trackers** geladen.
- **Distilleerderijen:** handmatig samengestelde dataset in `src/data/distilleries.ts` (21 distilleerderijen, 6 regio's).
  Regio's volgen de gangbare whiskyregio-indeling (geen officiële grenzen; "Eilanden" is een praktische verzamelgroep,
  Islay en Campbeltown staan apart). Rokerigheid en smaak beschrijven de typische huisstijl van de standaardreeks en zijn
  een indicatieve vereenvoudiging, geen beoordeling. Coördinaten zijn op ca. 1 km nauwkeurig; de coastline is
  vereenvoudigd, dus een kustdistilleerderij kan op de kaart tot ca. 1,5 km van de kust in zee vallen.
  Oprichtingsjaren zijn de algemeen vermelde jaren; waar twijfel was, is geen jaar opgenomen. Controleer details bij de
  distilleerderij zelf voordat je erop vertrouwt.
- **Filters:** regio en rokerigheid zijn enkelvoudig; smaak is meervoudig met "minstens één van" binnen de smaken en
  "en" tussen de drie filtergroepen. De filters staan in de URL (`?regio=islay&rook=sterk&smaak=fruitig,zoet`).

## Structuur

```
index.html                 Vite-ingang (lang="nl", viewport)
src/main.tsx               startpunt
src/router.tsx             routes: /, /distilleerderij/:slug, * (niet gevonden)
src/filters.ts             filterlogica + URL-parameters
src/data/                  dataset en kaartgeometrie
src/components/, pages/    UI
src/styles/atlas.css       stijl (donker, kaart-eerst, responsive, prefers-reduced-motion)
```

## Oude Angular-bestanden (niet meer in gebruik)

Dit project was eerder een Angular-piramidesite. Die is vervangen; Angular staat niet meer in `package.json` en draait
niet meer. Omdat de map geen git-repository is, zijn de oude bestanden bewust **niet verwijderd**. Ze worden door de
nieuwe build/config genegeerd en mogen door jou veilig worden opgeruimd:

- `src/app/` (incl. `rooms.ts`), `src/main.ts`, `src/index.html`, `src/styles.css`
- `angular.json`, `tsconfig.app.json`, `tsconfig.spec.json`
- `public/favicon.ico` (nieuw icoon: `public/favicon.svg`)
- `dist/egypt/` (oude build; de nieuwe build gaat naar `dist/whisky-atlas/`)

`tsconfig.json` is wél vervangen door een React-configuratie (`src/app` en `src/main.ts` zijn daar uitgesloten).
