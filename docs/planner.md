# Moestuinplanner (staat voorlopig uit)

De moestuinplanner ("Moestuin", plan je moestuintje) is uit de site gehaald, maar niet weggegooid.
Alle code staat nog in `planner/`, zodat je er later verder aan kunt werken.

## Wat er nu uit staat

Eén schakelaar regelt alles: `PLANNER_AAN` in `shared/functies.js` (nu `false`). Zolang die uit staat:

- staat **Moestuin** niet in het menu onderaan (`shared/menu.js`);
- staat de kaart **Moestuin** niet op de homepage, en ook niet de regel "Laatst in de tuin" (`src/home.js`);
- wordt `planner/` niet mee gebouwd (`vite.config.js`), dus op de echte site geeft `/planner/` gewoon "niet gevonden";
- staat er in `planner/index.html` een `noindex`, voor als hij toch ergens online komt.

Opgeslagen tuinen (localStorage, sleutels `jetske.moestuin.*`) blijven bewaard in de browser; er wordt niets gewist.

## Er zelf aan werken terwijl hij uit staat

- `npm run dev` en open `http://localhost:5173/planner/`. Lokaal werkt hij gewoon.
- Een build mét planner: `PLANNER=1 npm run build`. Op Vercel kan dat ook voor alleen de previews,
  door de omgevingsvariabele `PLANNER=1` alleen bij "Preview" te zetten.

## Weer aanzetten

1. Zet in `shared/functies.js` `PLANNER_AAN` op `true`.
2. Haal de `noindex`-regel weg uit `planner/index.html`.
3. Klaar: menu, homepagekaart en build doen dan weer mee.

## Ideeën voor later

Uit het oorspronkelijke plan: een logboek bijhouden van wat je in de tuin doet (water geven, zaaien, oogsten)
en verzorgingstips per plant.
