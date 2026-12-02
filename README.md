# Jetskes moestuintje

Een website voor Jetske met een tuinierspel en een moestuinplanner, in pixelart-stijl en gemaakt voor de telefoon.

## Mappen

| Map | Wat |
| --- | --- |
| `index.html`, `src/` | Homepage met menu |
| `spel/` | Het tuinierspel |
| `planner/` | De moestuinplanner (staat voorlopig uit, zie [docs/planner.md](docs/planner.md)) |
| `shared/` | Gedeelde stijl (`style.css`), pixelart (`sprites.js`) en opslag (`opslag.js`) |

Elke pagina is een losse `index.html` met gewone ES modules. Vite bouwt ze samen tot één site.
Opslag gebruikt localStorage met sleutels `jetske.spel.*` en `jetske.moestuin.*`.

## Lokaal draaien

```sh
npm install
npm run dev
```

## Vlierbes frenzy testen

Na een minuut spelen begint de vlierbes frenzy (code in `spel/spel-frenzy.js`). Om hem meteen te testen:
open `spel/?frenzy=1`. Dan start hij 2 seconden na Start en daarna elke 20 seconden opnieuw.
Een testpotje gaat niet naar de online top 10.

## De boerderij

De achtergrond van de homepage is Jetskes boerderij; het menu staat eroverheen en met "Bekijk je boerderij" zie je hem zonder menu (`src/boerderij.js`, tekening en unlocks in `spel/spel-boerderij.js`).
Hij begint leeg en groeit met wat ze op de markt koopt: kippen, haan, geitjes, nieuwe keuken (opent de bakkerij),
nieuwe badkamer en nieuwe gym. Prijzen staan bovenin `spel/spel-boerderij.js` (`UNLOCKS`).
De katten zijn niet te koop: Dexter komt bij een record van 3000 punten, Willem bij 5000 (`KAT_PUNTEN` in `spel/spel-markt.js`).
Opslag: `jetske.spel.boerderij` (gekochte dieren en kamers), de keuken gebruikt de oude sleutel `jetske.spel.bakkerij`.

Testen zonder te spelen: `/?boerderij=alles`, of een lijstje zoals `/?boerderij=kippen,keuken,dexter`.

## Gereedschap op de markt

Op de markt koop je blijvende upgrades voor het spel, elk met 3 niveaus (`spel/spel-upgrades.js`, prijzen en effecten bovenin):
grote gieter (water gaat ook naar dorstige buurplantjes), compost (sneller groeien, langer rijp) en een vogelverschrikker (minder luizen en slakken).
Opslag: `jetske.spel.upgrades`. Testen: `spel/?upgrades=3` (alles op niveau 3, niks bewaard) of `spel/?upgrades=gieter:2,compost:1`;
munten om te kopen: `markt/?munten=1000` (zet je munten op 1000).

## Online zetten

De site staat op Vercel. Vercel herkent Vite: build-commando `npm run build`, output-map `dist`.

## Online highscore

Het spel heeft een gedeelde top 10. Na een potje vul je je naam in en gaat de score naar `/api/highscores`,
een Vercel-functie (`api/highscores.js`, logica in `api/_highscore.js`). De scores staan in één bestand
`highscore/scores.json` in een privé Vercel Blob-store. De functie gebruikt `BLOB_READ_WRITE_TOKEN`,
die Vercel zelf invult als je de Blob-store aan het project koppelt.

Gelijktijdige inzendingen: er wordt alleen geschreven als het bestand sinds het lezen niet veranderd is
(ETag, `ifMatch`). Was iemand net eerder, dan leest de functie opnieuw en probeert het nog eens.

Bescherming: naam maximaal 12 tekens zonder rare tekens, score moet passen bij de speeltijd,
maximaal 10 inzendingen per kwartier per IP-adres (alleen een hash bewaard), en alleen de beste 200 scores blijven bewaard.

Lokaal (`npm run dev`) werkt `/api/highscores` ook, met een tijdelijke opslag in het geheugen.
Een score wissen: in Vercel bij Storage de Blob-store openen, `highscore/scores.json` downloaden,
de regel weghalen en het bestand weer uploaden onder dezelfde naam.
