// Achievements: kleine doelen door het hele spel heen. Haal je er een, dan krijg je munten
// en een feestelijke melding (spel-unlock.js). Alles staat op de pagina achievements/.
//
// Opslag: jetske.spel.achievements = {
//   behaald: { vijfVlaaien: '2026-12-03', ... },   wanneer je hem haalde
//   tellers: { gemaakt: { vlaai: 3 }, vlaaiReeks: 2, ruil: { ei: 4 }, beestjes: 120,
//              pompoenen: 2, bessen: 340, spin: ['dexter'] }
// }
// De pagina's tellen mee met telBak / telRuil / telPotje / telSpin; die geven de nieuw behaalde
// achievements terug, zodat de pagina het feestje kan laten zien (vierAchievements in spel-unlock.js).
// Dingen die je al had (munten, boerderij, gereedschap, record) tellen meteen mee via controleer().
//
// Testen: achievements/?achievements=alle (alles behaald, niks bewaard) en ?feest=vijfVlaaien (de melding).
// Een geheime achievement (geheim: true) staat in alienschrift tot je hem haalt; ?feest=aliens laat het vertalen zien.
import { lees, bewaar } from '../shared/opslag.js';
import { munten, record, RECEPTEN } from './spel-markt.js';
import { aantalUnlocks, totaalUnlocks } from './spel-boerderij.js';
import { UPGRADES, MAX_NIVEAU, niveau } from './spel-upgrades.js';

// Gewone recepten (zonder het geheime): voor Meesterbakker moet je ze allemaal een keer gemaakt hebben.
const GEWONE_RECEPTEN = Object.keys(RECEPTEN).filter((r) => !RECEPTEN[r].geheim);

// Volgorde = volgorde op de pagina. `nu(t)` = hoe ver je bent (t = de tellers), `doel` = wanneer hij behaald is.
// `icoon` = naam van een sprite (spel-sprites.js), 'kat:<soort>' voor een kat, of 'boer:<naam>' voor een plaatje van de boerderij.
export const ACHIEVEMENTS = [
  {
    id: 'vijfVlaaien',
    naam: 'Wat is beter dan 1 vlaai? 5 vlaaien!',
    tekst: 'Maak 5 vlaaien achter elkaar, zonder iets anders ertussen.',
    munten: 50,
    icoon: 'vlaai',
    doel: 5,
    nu: (t) => t.vlaaiReeks ?? 0,
  },
  {
    id: 'vlierbessen',
    naam: 'Wie wil er nog vlierbessen?',
    tekst: 'Kook 5 potjes vlierbesjam.',
    munten: 25,
    icoon: 'vlierbesjam',
    doel: 5,
    nu: (t) => t.gemaakt?.vlierbesjam ?? 0,
  },
  {
    id: 'duizend',
    naam: 'Duizendpoot',
    tekst: 'Haal 1000 punten in één potje Tuinieren.',
    munten: 25,
    icoon: 'kiemplant',
    doel: 1000,
    nu: () => record(),
  },
  {
    id: 'beestjes',
    naam: 'Wegwezen, beestjes!',
    tekst: 'Jaag in totaal 200 beestjes uit je tuin.',
    munten: 30,
    icoon: 'slak',
    doel: 200,
    nu: (t) => t.beestjes ?? 0,
  },
  {
    id: 'pompoenen',
    naam: 'Pompoenkoningin',
    tekst: 'Oogst 3 pompoenen in één potje.',
    munten: 40,
    icoon: 'pompoen',
    doel: 3,
    nu: (t) => t.pompoenen ?? 0,
  },
  {
    id: 'bessen',
    naam: 'Paarse vingers',
    tekst: 'Pluk 500 vlierbessen in één potje.',
    munten: 30,
    icoon: 'vlierbes',
    doel: 500,
    nu: (t) => t.bessen ?? 0,
  },
  {
    id: 'eieren',
    naam: 'Tok tok tok!',
    tekst: 'Laat je kippen 10 eieren leggen.',
    munten: 20,
    icoon: 'ei',
    doel: 10,
    nu: (t) => t.ruil?.ei ?? 0,
  },
  {
    id: 'bakker',
    naam: 'Meesterbakker',
    tekst: 'Maak alles uit de bakkerij minstens één keer (het geheime recept telt niet mee).',
    munten: 60,
    icoon: 'oven',
    doel: GEWONE_RECEPTEN.length,
    nu: (t) => GEWONE_RECEPTEN.filter((r) => t.gemaakt?.[r] > 0).length,
  },
  {
    id: 'spinnen',
    naam: 'Kattenfluisteraar',
    tekst: 'Aai Dexter en Willem op je boerderij tot ze allebei spinnen.',
    munten: 20,
    icoon: 'kat:cyperse',
    doel: 2,
    nu: (t) => (t.spin ?? []).length,
  },
  {
    id: 'maarten',
    naam: 'Hoi Maarten!',
    tekst: 'Zeg hoi tegen Boer Maarten: tik op hem op je boerderij of in het spel.',
    munten: 20,
    icoon: 'maarten',
    doel: 1,
    nu: (t) => t.maarten ?? 0,
  },
  {
    id: 'gereedschap',
    naam: 'Klusvrouw',
    tekst: 'Maak al je gereedschap op de markt helemaal af.',
    munten: 75,
    icoon: 'gieterGroot',
    doel: UPGRADES.length * MAX_NIVEAU,
    nu: () => UPGRADES.reduce((s, u) => s + niveau(u.id), 0),
  },
  {
    id: 'spaarpot',
    naam: 'Zwemmen in het geld',
    tekst: 'Heb 1000 munten tegelijk.',
    munten: 50,
    icoon: 'muntje',
    doel: 1000,
    nu: () => munten(),
  },
  {
    id: 'boerderij',
    naam: 'Boerin Jetske',
    tekst: 'Maak je hele boerderij af, met alle dieren en kamers.',
    munten: 100,
    icoon: 'beker',
    doel: totaalUnlocks,
    nu: () => aantalUnlocks(),
  },
  {
    id: 'job',
    naam: 'Ik zorg!',
    tekst: 'Laat Job voor je zieke koe zorgen.',
    munten: 30,
    icoon: 'boer:job',
    doel: 1,
    nu: (t) => t.job ?? 0,
  },
  {
    // geheim: tot je hem haalt staat hij in alienschrift op de pagina (zie alienTekst in spel-unlock.js)
    id: 'aliens',
    naam: 'Niet aan mijn kippen!',
    tekst: 'Jaag een ruimteschip weg voordat het je kip meeneemt.',
    munten: 50,
    icoon: 'ufo',
    geheim: true,
    doel: 1,
    nu: (t) => t.aliens ?? 0,
  },
];
const PER_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
export const achievement = (id) => PER_ID[id];

const TEST_ALLE = new URLSearchParams(globalThis.location?.search ?? '').get('achievements') === 'alle';

function staat() {
  const s = lees('spel.achievements', null);
  const goed = s && typeof s === 'object' ? s : {};
  return { behaald: goed.behaald ?? {}, tellers: goed.tellers ?? {} };
}

/** Alle behaalde achievements: { id: datum }. */
export function behaald() {
  if (TEST_ALLE) return Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, new Date().toISOString().slice(0, 10)]));
  return staat().behaald;
}

/** Hoe ver je bent: { nu, doel } (nu nooit boven het doel). */
export function voortgang(a) {
  const nu = a.nu(staat().tellers);
  return { nu: Math.min(nu, a.doel), doel: a.doel };
}

/**
 * Kijkt of er achievements bij zijn gekomen. Nieuwe worden bewaard en je krijgt hun munten meteen.
 * Een beloning kan zelf weer een achievement opleveren (1000 munten), daarom een paar rondjes.
 */
export function controleer() {
  const nieuw = [];
  for (let rondje = 0; rondje < 3; rondje++) {
    const s = staat();
    const erbij = ACHIEVEMENTS.filter((a) => !s.behaald[a.id] && a.nu(s.tellers) >= a.doel);
    if (!erbij.length) break;
    const datum = new Date().toISOString().slice(0, 10);
    for (const a of erbij) s.behaald[a.id] = datum;
    bewaar('spel.achievements', s);
    bewaar('spel.munten', munten() + erbij.reduce((som, a) => som + a.munten, 0));
    nieuw.push(...erbij);
  }
  return nieuw;
}

function tel(pas) {
  const s = staat();
  pas(s.tellers);
  bewaar('spel.achievements', s);
  return controleer();
}

/** Na bakken/koken/maken in de bakkerij. Een vlaai houdt de reeks vast, iets anders begint hem opnieuw. */
export const telBak = (recept, aantal = 1) =>
  tel((t) => {
    t.gemaakt = { ...t.gemaakt, [recept]: (t.gemaakt?.[recept] ?? 0) + aantal };
    t.vlaaiReeks = recept === 'vlaai' ? (t.vlaaiReeks ?? 0) + aantal : 0;
  });

/** Na het voeren van de kippen (eieren) of geitjes (melk). */
export const telRuil = (wat, aantal = 1) =>
  tel((t) => {
    t.ruil = { ...t.ruil, [wat]: (t.ruil?.[wat] ?? 0) + aantal };
  });

/** Aan het eind van een potje: wat je oogstte en hoeveel beestjes je wegjoeg. Het record is dan al bewaard. */
export const telPotje = ({ geoogst = {}, weggejaagd = 0 }) =>
  tel((t) => {
    t.beestjes = (t.beestjes ?? 0) + weggejaagd;
    t.pompoenen = Math.max(t.pompoenen ?? 0, geoogst.pompoen ?? 0);
    t.bessen = Math.max(t.bessen ?? 0, geoogst.vlierbes ?? 0);
  });

/** Een ruimteschip weggejaagd (in het spel of op de boerderij). */
export const telAliens = () =>
  tel((t) => {
    t.aliens = (t.aliens ?? 0) + 1;
  });

/** Boer Maarten begroet (getikt op de boerderij of in het spel). */
export const telMaarten = () =>
  tel((t) => {
    t.maarten = (t.maarten ?? 0) + 1;
  });

/** Job heeft voor de zieke koe gezorgd. */
export const telJob = () =>
  tel((t) => {
    t.job = (t.job ?? 0) + 1;
  });

/** Een kat spint op de boerderij ('dexter' of 'willem'). */
export const telSpin = (kat) =>
  tel((t) => {
    t.spin = [...new Set([...(t.spin ?? []), kat])];
  });
