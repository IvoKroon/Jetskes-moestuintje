// Gereedschap van de markt: blijvende upgrades die het spel een beetje makkelijker maken.
// Je koopt ze met munten op de markt (markt/), elk ding heeft 3 niveaus en wordt steeds duurder.
// Het spel (spel.js) vraagt met niveau(id) hoe ver je bent en past de regels aan:
//   gieter:            water geven helpt ook dorstige buurplantjes (1 buur, alle buren, ook schuin)
//   compost:           plantjes groeien sneller en blijven langer rijp
//   vogelverschrikker: luizen en slakken komen minder vaak
//   geluk:             kans dat een oogst dubbel in je voorraad komt (Geluk! x2)
// Opslag: jetske.spel.upgrades = { gieter: 2, compost: 1 } (ontbreekt = niveau 0, oude saves werken gewoon).
// Testen zonder te kopen: spel/?upgrades=3 (alles op niveau 3) of spel/?upgrades=gieter:2,compost:1.
// Munten om te testen op de markt: markt/?munten=1000 (zet je munten op 1000).
import { lees, bewaar } from '../shared/opslag.js';
import { munten } from './spel-markt.js';

export const MAX_NIVEAU = 3;

// Volgorde = volgorde op de markt. Prijzen per niveau (1, 2, 3).
// Ter vergelijking: de boerderij kost 40 tot 400 per ding, een goed potje levert zo'n 100 tot 300 munten op.
export const UPGRADES = [
  {
    id: 'gieter',
    naam: 'Grote gieter',
    sprite: 'gieterGroot',
    prijzen: [60, 150, 300],
    niveaus: [
      'Water gaat ook naar 1 dorstig buurplantje.',
      'Water gaat naar alle dorstige buurplantjes.',
      'Water gaat ook naar de plantjes schuin ernaast.',
    ],
  },
  {
    id: 'compost',
    naam: 'Compost',
    sprite: 'compost',
    prijzen: [50, 120, 250],
    niveaus: [
      'Plantjes groeien 7% sneller en blijven 12% langer rijp.',
      'Plantjes groeien 14% sneller en blijven 24% langer rijp.',
      'Plantjes groeien 21% sneller en blijven 36% langer rijp.',
    ],
  },
  {
    id: 'vogelverschrikker',
    naam: 'Vogelverschrikker',
    sprite: 'vogelverschrikker',
    // hij staat bij de schutting in je tuin en ziet er per niveau anders uit
    sprites: ['vogelverschrikker', 'vogelverschrikker2', 'vogelverschrikker3'],
    prijzen: [80, 180, 350],
    niveaus: [
      'Staat bij je schutting: er komen minder luizen en slakken.',
      'Krijgt een grote hoed: nog minder luizen en slakken.',
      'Met een kraai op zijn arm: veel minder luizen en slakken.',
    ],
  },
  {
    id: 'geluk',
    naam: 'Klavertje vier',
    sprite: 'klaver',
    // iets duurder dan de rest: het levert direct meer oogst (en dus munten) op
    prijzen: [90, 200, 400],
    niveaus: [
      '10% kans dat je oogst dubbel in je voorraad komt.',
      '20% kans dat je oogst dubbel in je voorraad komt.',
      '30% kans dat je oogst dubbel in je voorraad komt.',
    ],
  },
];
const PER_ID = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));

// Wat elk niveau precies doet in het spel (0 = nog niet gekocht).
export const COMPOST_GROEI = [1, 0.93, 0.86, 0.79]; // groeitijd keer dit
export const COMPOST_RIJP = [1, 1.12, 1.24, 1.36]; // zo lang rijp blijven keer dit
export const VERSCHRIKKER = [1, 1.2, 1.4, 1.65]; // tijd tussen twee luizen/slakken keer dit
export const GELUK_KANS = [0, 0.1, 0.2, 0.3]; // kans per oogst dat hij dubbel in je voorraad komt

/** Gooit het klavertje vier: true = deze oogst telt dubbel. */
export const geluk = (n) => Math.random() < (GELUK_KANS[n] ?? 0);

// Testvlag: ?upgrades=3 of ?upgrades=gieter:2,compost:1. Alleen in het geheugen, er wordt niks bewaard.
const TEST = (() => {
  const t = new URLSearchParams(globalThis.location?.search ?? '').get('upgrades');
  if (!t) return null;
  if (/^\d$/.test(t)) return Object.fromEntries(UPGRADES.map((u) => [u.id, Math.min(MAX_NIVEAU, Number(t))]));
  return Object.fromEntries(
    t.split(',').map((d) => d.split(':')).filter(([id]) => PER_ID[id]).map(([id, n]) => [id, Math.min(MAX_NIVEAU, Number(n) || 0)]),
  );
})();

const gekocht = () => {
  const g = lees('spel.upgrades', {});
  return g && typeof g === 'object' ? g : {};
};

/** Hoe ver deze upgrade is: 0 (niet gekocht) tot en met MAX_NIVEAU. */
export function niveau(id) {
  const n = TEST?.[id] ?? gekocht()[id] ?? 0;
  return Math.max(0, Math.min(MAX_NIVEAU, Math.floor(Number(n) || 0)));
}

/** Prijs van het volgende niveau, of null als hij al op het hoogste niveau is. */
export const volgendePrijs = (id) => PER_ID[id]?.prijzen[niveau(id)] ?? null;

export const kanKopen = (id) => {
  const prijs = volgendePrijs(id);
  return prijs != null && munten() >= prijs;
};

/** Koopt het volgende niveau. Geeft true als het gelukt is. */
export function koopUpgrade(id) {
  if (!kanKopen(id)) return false;
  const prijs = volgendePrijs(id);
  bewaar('spel.munten', munten() - prijs);
  bewaar('spel.upgrades', { ...gekocht(), [id]: niveau(id) + 1 });
  return true;
}

/** Het plaatje van een upgrade zoals hij er op dit niveau uitziet (niet gekocht = niveau 1). */
export const upgradeSprite = (u, n = niveau(u.id)) => u.sprites?.[Math.max(1, n) - 1] ?? u.sprite;

/** De upgrades die je al hebt, voor het startscherm van het spel. */
export const eigenUpgrades = () => UPGRADES.filter((u) => niveau(u.id) > 0);
