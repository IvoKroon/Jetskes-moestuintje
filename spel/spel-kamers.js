// Verbouwen: de keuken, badkamer en gym in het huis kun je, als ze er eenmaal zijn, nog 3 keer upgraden
// op de markt. Elke upgrade maakt de kamer op de boerderij een stuk hoger (het huis groeit mee) en zet er
// meer spullen in, en de bonus wordt sterker:
//   keuken:   je kunt meer recepten maken in de bakkerij (veld `keuken` in RECEPTEN, spel-markt.js)
//             en alles uit de bakkerij is meer waard op de markt
//   badkamer: het gietertje komt vaker helpen
//   gym:      de gym-knop doet meer dingen per keer (3, 5, 8, alles)
// Opslag: jetske.spel.kamers = { keuken: 2, gym: 1 } = aantal upgrades (ontbreekt = 0, oude saves werken gewoon).
// Of je de kamer zelf al hebt staat nog steeds op de oude plek (spel.bakkerij en spel.boerderij).
// Testen zonder te kopen: ?kamers=3 (alles 3 keer geüpgraded) of ?kamers=keuken:2,gym:1 (niks bewaard),
// werkt op de homepage, de markt, de bakkerij en in het spel.
// Dit bestand leest alleen de opslag; kopen gaat via spel-boerderij.js (daar zitten de munten).
import { lees } from '../shared/opslag.js';

export const MAX_UPGRADES = 3;

// Volgorde = volgorde op de markt. Prijzen per upgrade (1, 2, 3); de kamer zelf kost 50, 200 en 400.
// Ter vergelijking: een goed potje levert zo'n 100 tot 300 munten op, het gereedschap kost 50 tot 350.
export const KAMERS = [
  {
    id: 'keuken',
    naam: 'Keuken',
    prijzen: [150, 300, 500],
    upgrades: [
      'Grotere keuken: maak ook tomatenquiche en aardbeientaart, en alles uit de bakkerij is 15% meer waard.',
      'Nog groter: maak ook pompoentaart, en alles is 30% meer waard.',
      'Een echte bakkerskeuken met twee ovens: maak ook vlaai, en alles is 50% meer waard!',
    ],
  },
  {
    id: 'badkamer',
    naam: 'Badkamer',
    prijzen: [300, 500, 800],
    upgrades: [
      'Grotere badkamer met spiegel: het gietertje komt elke 22 seconden.',
      'Met een douche: het gietertje komt elke 15 seconden.',
      'Een luxe badkamer met badeend: het gietertje komt elke 10 seconden!',
    ],
  },
  {
    id: 'gym',
    naam: 'Gym',
    prijzen: [500, 800, 1200],
    upgrades: [
      'Grotere gym met een bankje: de knop doet 5 dingen in één klap.',
      'Met een rek vol halters: de knop doet 8 dingen in één klap.',
      'Een echte sportschool met bokszak: de knop doet alles in één klap!',
    ],
  },
];
const PER_ID = Object.fromEntries(KAMERS.map((k) => [k.id, k]));

// Wat elke upgrade precies doet (index = aantal upgrades, 0 = alleen de kamer).
export const KEUKEN_WAARDE = [1, 1.15, 1.3, 1.5]; // bakkerijspullen op de markt keer dit
export const BADKAMER_TUSSEN = [30, 22, 15, 10]; // ongeveer zoveel seconden tussen twee keer water
export const GYM_ACTIES = [3, 5, 8, Infinity]; // zoveel dingen doet de gym-knop per keer (Infinity = alles)
export const GROEI = 4; // zoveel rijen wordt een kamer hoger per upgrade

// Testvlag: ?kamers=3 of ?kamers=keuken:2,gym:1. Alleen in het geheugen, er wordt niks bewaard.
const TEST = (() => {
  const t = new URLSearchParams(globalThis.location?.search ?? '').get('kamers');
  if (!t) return null;
  if (/^\d$/.test(t)) return Object.fromEntries(KAMERS.map((k) => [k.id, Number(t)]));
  return Object.fromEntries(t.split(',').map((d) => d.split(':')).filter(([id]) => PER_ID[id]).map(([id, n]) => [id, Number(n) || 0]));
})();

export const gekochteUpgrades = () => {
  const g = lees('spel.kamers', {});
  return g && typeof g === 'object' ? g : {};
};

/** Hoe vaak deze kamer al geüpgraded is: 0 tot en met MAX_UPGRADES. */
export function kamerUpgrades(id) {
  if (!PER_ID[id]) return 0;
  const n = TEST?.[id] ?? gekochteUpgrades()[id] ?? 0;
  return Math.max(0, Math.min(MAX_UPGRADES, Math.floor(Number(n) || 0)));
}

/** Prijs van de volgende upgrade, of null als hij al helemaal klaar is. */
export const volgendeKamerPrijs = (id) => PER_ID[id]?.prijzen[kamerUpgrades(id)] ?? null;

/** Hoeveel meer bakkerijspullen waard zijn (1 = gewone prijs). */
export const keukenWaarde = () => KEUKEN_WAARDE[kamerUpgrades('keuken')];
