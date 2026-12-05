// De boerderij van Jetske: begint helemaal leeg en groeit met elke unlock.
// Dieren en verbouwingen koop je met munten op de markt; de katten Dexter en Willem
// komen vanzelf als je record hoog genoeg is. De keuken opent de bakkerij.
// Tekening: tekenBoerderij() tekent alles op een canvas met 1 pixel per spritepixel (de homepage vergroot hem).
import { lees, bewaar } from '../shared/opslag.js';
import { munten, heeftBakkerij, koopBakkerij, eigenKatten, record, BAKKERIJ_PRIJS, KAT_PUNTEN } from './spel-markt.js';
import { KLEUR, katPlaatje, plaatje, tekenTekst } from './spel-sprites.js';
import { muisPlaatje } from './spel-muis.js';
import { maakMol, werkMolBij, tekenMol, tikMol, molBezig, molKomt } from './spel-mol.js';
import { tekenMan, tekenBallon, MAARTEN_HOOG } from './spel-maarten.js';
import { tekenSchip, tekenBundel, tekenAlienLucht } from './spel-aliens.js';
import { KAMERS, MAX_UPGRADES, GROEI, kamerUpgrades, volgendeKamerPrijs, gekochteUpgrades } from './spel-kamers.js';

// De appelboom: om de APPEL_MINUTEN groeit er een appel aan, tot er APPEL_MAX hangen. Plukken = tikken op de boom.
export const APPEL_MINUTEN = 10;
export const APPEL_MAX = 6;
const APPEL_MS = APPEL_MINUTEN * 60 * 1000;
// De koe: elke minuut een fles koemelk, tot er KOE_MAX klaarstaan. Pakken = tikken op de koe.
export const KOE_MAX = 3;
const KOE_MS = 60 * 1000;

// Volgorde = volgorde in de winkel. Prijzen lopen op: eerst kleine dingen, de gym is het grote spaardoel.
export const UNLOCKS = [
  { id: 'kippen', naam: 'Kippen', prijs: 40, tekst: 'Drie kippen met een eigen hok. Voer ze graan, dan leggen ze eieren voor de bakkerij.' },
  { id: 'keuken', naam: 'Nieuwe keuken', prijs: BAKKERIJ_PRIJS, tekst: 'Beneden in huis. Opent de bakkerij!' },
  { id: 'haan', naam: 'Haan', prijs: 60, tekst: 'Kraait op het kippenhok. Geeft je een extra hartje in het spel.' },
  { id: 'appelboom', naam: 'Appelboom', prijs: 100, tekst: `Elke ${APPEL_MINUTEN} minuten groeit er een appel aan. Pluk ze door op je boerderij op de boom te tikken.` },
  { id: 'geitjes', naam: 'Geitjes', prijs: 150, tekst: 'Twee springerige geitjes in een wei. Voer ze appels, dan geven ze melk voor de bakkerij. Met kippen én geitjes groeien er ook komkommers in je tuin.' },
  { id: 'koe', naam: 'Koe', prijs: 250, tekst: 'Geeft elke minuut een fles melk. Tik op de koe om de melk te pakken.' },
  { id: 'badkamer', naam: 'Nieuwe badkamer', prijs: 200, tekst: 'Geeft dorstige plantjes af en toe water.' },
  { id: 'gym', naam: 'Nieuwe gym', prijs: 400, tekst: 'Geeft je een knop die 3 dingen in één klap doet.' },
  { id: 'dexter', naam: 'Dexter', punten: KAT_PUNTEN.cyperse, kat: 'cyperse', tekst: 'Brengt je goud en vangt muizen.', kort: true },
  { id: 'willem', naam: 'Willem', punten: KAT_PUNTEN.zwartwit, kat: 'zwartwit', tekst: 'Zwart-witte kat met een aureooltje.' },
];
const PER_ID = Object.fromEntries(UNLOCKS.map((u) => [u.id, u]));

const gekocht = () => (lees('spel.boerderij', []) ?? []).filter((id) => PER_ID[id]);

export function heeft(id) {
  const u = PER_ID[id];
  if (!u) return false;
  if (id === 'keuken') return heeftBakkerij();
  if (u.kat) return eigenKatten().includes(u.kat);
  return gekocht().includes(id);
}

/** Alles wat je al hebt, als Set van ids. */
export const bezit = () => new Set(UNLOCKS.filter((u) => heeft(u.id)).map((u) => u.id));
export const aantalUnlocks = () => bezit().size;
export const totaalUnlocks = UNLOCKS.length;

/** Kan het nu gekocht worden? Katten nooit (die verdien je met punten). */
export const kanKopen = (id) => !heeft(id) && PER_ID[id]?.prijs != null && munten() >= PER_ID[id].prijs;

/** Punten die nog ontbreken voor een kat, 0 als hij er al is. */
export const puntenTekort = (id) => Math.max(0, (PER_ID[id]?.punten ?? 0) - record());

export function koop(id) {
  if (!kanKopen(id)) return false;
  if (id === 'keuken') return koopBakkerij();
  bewaar('spel.munten', munten() - PER_ID[id].prijs);
  bewaar('spel.boerderij', [...gekocht(), id]);
  if (id === 'appelboom') bewaar('spel.appelboom', { sinds: Date.now() });
  if (id === 'koe') bewaar('spel.koe', { sinds: Date.now() });
  return true;
}

// ---------- Appels aan de boom ----------
// Opslag: spel.appelboom = { sinds }: vanaf dat moment groeien er appels aan (1 per APPEL_MS).
// Zonder opslag (bijv. testen met ?boerderij=alles) hangt de boom vol.
const boomSinds = () => lees('spel.appelboom', null)?.sinds ?? null;

/** Hoeveel appels er nu aan de boom hangen (0 t/m APPEL_MAX). */
export function appelsAanBoom(nu = Date.now()) {
  const sinds = boomSinds();
  if (sinds == null) return APPEL_MAX;
  return Math.max(0, Math.min(APPEL_MAX, Math.floor((nu - sinds) / APPEL_MS)));
}

/** Minuten tot de volgende appel (0 als de boom vol hangt). */
export function minutenTotAppel(nu = Date.now()) {
  const sinds = boomSinds();
  if (sinds == null || appelsAanBoom(nu) >= APPEL_MAX) return 0;
  return Math.max(1, Math.ceil((APPEL_MS - ((nu - sinds) % APPEL_MS)) / 60000));
}

/**
 * Plukt alle appels die er hangen: ze gaan in de voorraad (net als appels uit het spel). Het stukje groei naar
 * de volgende appel blijft staan, behalve als de boom vol hing (dan begint hij opnieuw). Geeft het aantal terug.
 * Alleen bewaren als ze de boom echt heeft (niet bij het testen).
 */
export function plukAppels(nu = Date.now()) {
  const n = appelsAanBoom(nu);
  if (!n || !heeft('appelboom')) return n;
  const sinds = boomSinds() ?? nu;
  bewaar('spel.appelboom', { sinds: n >= APPEL_MAX ? nu : sinds + n * APPEL_MS });
  const v = lees('spel.voorraad', {}) ?? {};
  v.appel = (v.appel ?? 0) + n;
  bewaar('spel.voorraad', v);
  return n;
}

// ---------- Melk van de koe ----------
// Net als de appelboom: spel.koe = { sinds, ziekOm }, elke KOE_MS een fles erbij, tot KOE_MAX. Zonder opslag
// (testen met ?boerderij=alles) staan er meteen KOE_MAX flessen.
// Heel soms wordt de koe ziek (ziekOm): dan ligt ze in het gras en staat de melk stil. Tik je op haar, dan komt Job
// haar beter maken. Doe je niks, dan is ze na KOE_ZIEK_MAX vanzelf weer beter. Er gaat nooit melk verloren: de flessen
// die er al stonden blijven staan, en na het beter worden gaat het tellen verder waar het was gebleven.
export const KOE_ZIEK_MAX = 15 * 60 * 1000;
const KOE_GEZOND = [3 * 60 * 1000, 6 * 60 * 1000]; // zo lang geeft ze eerst gewoon melk voor ze (misschien) ziek wordt
const volgendeZiekte = (vanaf) => vanaf + KOE_GEZOND[0] + Math.random() * (KOE_GEZOND[1] - KOE_GEZOND[0]);
// Testen: /?boerderij=alles&koe=ziek, dan is ze meteen ziek (alleen in het geheugen).
let koeTestZiek = typeof location !== 'undefined' && new URLSearchParams(location.search).get('koe') === 'ziek';

// Ze wordt beter op moment eind: de klok van de melk schuift op met de tijd dat ze ziek was.
function wordBeter(d, eind, nu) {
  if (d.ziekOm < eind) d.sinds = (d.sinds ?? d.ziekOm) + (eind - Math.max(d.ziekOm, d.sinds ?? d.ziekOm));
  d.ziekOm = volgendeZiekte(Math.max(eind, nu));
}

// Leest spel.koe en werkt hem bij: eerste keer een ziektemoment kiezen, en te lang ziek = vanzelf beter.
function koeData(nu = Date.now()) {
  const d = lees('spel.koe', null);
  if (!d || d.sinds == null) return null;
  if (d.ziekOm == null) d.ziekOm = volgendeZiekte(Math.max(d.sinds, nu));
  else if (nu >= d.ziekOm + KOE_ZIEK_MAX) wordBeter(d, d.ziekOm + KOE_ZIEK_MAX, nu);
  else return d;
  bewaar('spel.koe', d);
  return d;
}

/** Is de koe nu ziek? */
export function koeZiek(nu = Date.now()) {
  if (koeTestZiek) return true;
  const d = koeData(nu);
  return !!d && nu >= d.ziekOm;
}

/** Job zorgt voor de koe: ze is meteen weer beter en geeft weer melk. */
export function genees(nu = Date.now()) {
  koeTestZiek = false;
  const d = koeData(nu);
  if (!d || nu < d.ziekOm) return;
  wordBeter(d, nu, nu);
  bewaar('spel.koe', d);
}

/** Hoeveel flessen melk er nu bij de koe staan (0 t/m KOE_MAX). Als ze ziek is staat dit stil. */
export function melkBijKoe(nu = Date.now()) {
  const d = koeData(nu);
  if (!d) return KOE_MAX;
  const tot = Math.min(nu, d.ziekOm);
  return Math.max(0, Math.min(KOE_MAX, Math.floor((tot - d.sinds) / KOE_MS)));
}

/** Seconden tot de volgende fles (0 als er al KOE_MAX staan). */
export function secondenTotMelk(nu = Date.now()) {
  const d = koeData(nu);
  if (!d || melkBijKoe(nu) >= KOE_MAX) return 0;
  return Math.max(1, Math.ceil((KOE_MS - ((nu - d.sinds) % KOE_MS)) / 1000));
}

/** Pakt de flessen die er staan: ze gaan als koemelk in de voorraad. Geeft het aantal terug. Niet als ze ziek is. */
export function pakMelk(nu = Date.now()) {
  if (koeZiek(nu)) return 0;
  const n = melkBijKoe(nu);
  if (!n || !heeft('koe')) return n;
  const d = koeData(nu) ?? { sinds: nu, ziekOm: volgendeZiekte(nu) };
  d.sinds = n >= KOE_MAX ? nu : d.sinds + n * KOE_MS;
  bewaar('spel.koe', d);
  const v = lees('spel.voorraad', {}) ?? {};
  v.koemelk = (v.koemelk ?? 0) + n;
  bewaar('spel.voorraad', v);
  return n;
}

// ---------- Verbouwen: keuken, badkamer en gym 3 keer upgraden (zie spel-kamers.js) ----------
export { KAMERS, MAX_UPGRADES, kamerUpgrades, volgendeKamerPrijs };

/** Kan de volgende upgrade van deze kamer nu gekocht worden? Alleen als de kamer er al is. */
export const kanVerbouwen = (id) => {
  const prijs = volgendeKamerPrijs(id);
  return heeft(id) && prijs != null && munten() >= prijs;
};

/** Koopt de volgende upgrade van een kamer. Geeft true als het gelukt is. */
export function verbouw(id) {
  if (!kanVerbouwen(id)) return false;
  bewaar('spel.munten', munten() - volgendeKamerPrijs(id));
  bewaar('spel.kamers', { ...gekochteUpgrades(), [id]: kamerUpgrades(id) + 1 });
  return true;
}

// ---------- Pixelart ----------
// Extra kleuren voor de boerderij, bovenop KLEUR uit spel-sprites.js
const K = {
  ...KLEUR,
  M: '#9e2835', // schuurrood
  m: '#c23a3a', // schuurrood licht
  D: '#6b2a20', // dakpannen donker
  d: '#8c3a28', // dakpannen
  e: '#d8c7a8', // kale muur
  E: '#b9a585', // kale muur schaduw
  f: '#7a5236', // vloerplanken
  i: '#e8f6ff', // tegels badkamer
  j: '#9ad0ec', // tegels badkamer voeg
  C: '#ffd28a', // warm licht / gym muur
  L: '#6a4c93', // paars (yogamat)
  F: '#4a4a52', // ijzer
  Q: '#a8452a', // roestige trekkerverf
  S: '#6e2c1c', // donkere roest
  U: '#c9703e', // roest licht
  W: '#2e2a2a', // band
  Y: '#8a8a90', // velg
  1: '#f2bd94', // huid (Job)
  2: '#7b7d80', // grijze trui
  3: '#5c5e62', // trui schaduw
  4: '#7fa7d6', // spijkerbroek
  5: '#56789f', // spijkerbroek donker
  6: '#d4e8b0', // zieke koe: bleekgroen
  7: '#a9c47e', // zieke koe: schaduw
};

function maak(raster) {
  const c = document.createElement('canvas');
  c.width = Math.max(...raster.map((r) => r.length));
  c.height = raster.length;
  const ctx = c.getContext('2d');
  raster.forEach((rij, y) =>
    [...rij].forEach((t, x) => {
      if (t === '.' || !K[t]) return;
      ctx.fillStyle = K[t];
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return c;
}

const RASTERS = {
  kip: [
    '.....r..',
    '....kwk.',
    '....wkwo',
    'k...ww..',
    'kwwwwww.',
    'kwswsww.',
    '.kwwwwk.',
    '...o.o..',
  ],
  kipPik: [
    '........',
    '........',
    'k.......',
    'kwwww.r.',
    'kwswwwkw',
    'kwwswwwo',
    '.kwwwwk.',
    '...o.o..',
  ],
  // fladderende kip (na een tik op het hoofdscherm): vleugel omhoog en omlaag
  kipVliegOp: [
    '.....r..',
    '.s..kwk.',
    'sws.wkwo',
    'kws.ww..',
    'kwwwwww.',
    'kwwwwww.',
    '.kwwwwk.',
    '..o.o...',
  ],
  kipVliegNeer: [
    '.....r..',
    '....kwk.',
    '....wkwo',
    'k...ww..',
    'kwwwwww.',
    'kwwwwww.',
    'skwwwwk.',
    'ss.o.o..',
  ],
  haan: [
    '......rr..',
    '.....rrr..',
    '.....wkwo.',
    'G....wwr..',
    'GG..owwr..',
    'GuG.ooo...',
    '.GGoOooo..',
    '..GoOOOo..',
    '...ooooO..',
    '....y.y...',
    '...yy.yy..',
  ],
  haanKraai: [
    '.....rr.oo',
    '....rrr.o.',
    '....wkwo..',
    'G...wwr...',
    'GG.owwr...',
    'GuG.ooo...',
    '.GGoOooo..',
    '..GoOOOo..',
    '...ooooO..',
    '....y.y...',
    '...yy.yy..',
  ],
  geit: [
    '........k.k.',
    '.........kk.',
    '........wwwk',
    'k......swkww',
    'kwwwwwwwwwws',
    '.wwswwwwww..',
    '.wwwwwswww..',
    '.ws.w..w.s..',
    '.k..k..k.k..',
  ],
  geitSpring: [
    '........k.k.',
    '.........kk.',
    'k.......wwwk',
    'kwwwwwwswkww',
    '.wwswwwwwwws',
    '.wwwwwswww..',
    'ws.w....w.s.',
    'k..k....k..k',
  ],
  // geitje dat bokt (na een tik op het hoofdscherm): kop omlaag, hoorntjes naar voren
  geitBok: [
    '............',
    '............',
    'k...........',
    'kwwwwwwww...',
    '.wwswwwwwwkk',
    '.wwwwwswwwwk',
    '.wwwwwwwwws.',
    'ws.w...w.s..',
    'k..k...k..k.',
  ],
  // De koe: zwart-wit gevlekt, roze snuit en uier, kop rechts. koeStaart = staart opzij gezwiept.
  koe: [
    '...............c..c.',
    '..............zwwwwz',
    '...............kwwk.',
    'k..............wwww.',
    'kzwwwwwzzwwwwwwwwww.',
    '.wwwzzwwzzzwwwwpppp.',
    '.wwzzzwwwwwwzzwpkkp.',
    '.wwzzwwwwwwzzzwpppp.',
    '.wwwwwwwwwwwzzww....',
    '.swwwwwwwwwwwwws....',
    '..ww.ww.ppp.ww.ww...',
    '..ww.ww..p..ww.ww...',
    '..kk.kk.....kk.kk...',
  ],
  koeStaart: [
    '...............c..c.',
    '..............zwwwwz',
    '...............kwwk.',
    '...............wwww.',
    '.zwwwwwzzwwwwwwwwww.',
    'kwwwzzwwzzzwwwwpppp.',
    'kwwzzzwwwwwwzzwpkkp.',
    '.wwzzwwwwwwzzzwpppp.',
    '.wwwwwwwwwwwzzww....',
    '.swwwwwwwwwwwwws....',
    '..ww.ww.ppp.ww.ww...',
    '..ww.ww..p..ww.ww...',
    '..kk.kk.....kk.kk...',
  ],
  // koe die graast: kop omlaag in het gras
  koeGraas: [
    '....................',
    '....................',
    '....................',
    'k...................',
    'kzwwwwwzzwwwwwwww...',
    '.wwwzzwwzzzwwwwww...',
    '.wwzzzwwwwwwzzwwwc.c',
    '.wwzzwwwwwwzzzwwzwwz',
    '.wwwwwwwwwwwzzwwwkwk',
    '.swwwwwwwwwwwwwswwww',
    '..ww.ww.ppp.ww..pppp',
    '..ww.ww..p..ww..pkkp',
    '..kk.kk.....kk..pppp',
  ],
  // koe die loopt: poten uit elkaar
  koeLoop: [
    '...............c..c.',
    '..............zwwwwz',
    '...............kwwk.',
    'k..............wwww.',
    'kzwwwwwzzwwwwwwwwww.',
    '.wwwzzwwzzzwwwwpppp.',
    '.wwzzzwwwwwwzzwpkkp.',
    '.wwzzwwwwwwzzzwpppp.',
    '.wwwwwwwwwwwzzww....',
    '.swwwwwwwwwwwwws....',
    '.ww..ww.ppp.ww..ww..',
    'ww....ww.p.ww....ww.',
    'kk.....kk..kk.....kk',
  ],
  // De zieke koe ligt in het gras, kop omlaag, oogjes half dicht en een bleekgroene vacht.
  koeZiek: [
    '....................',
    '....................',
    '....................',
    '....................',
    '...............c..c.',
    '..............z6666z',
    '..............z7667z',
    'k..............6666.',
    'kz66666zz666666pppp.',
    '.666zz66zzz6666pkkp.',
    '.66zzz666666zz6pppp.',
    '.76666666666666667..',
    '..kk.......kk.......',
  ],
  // Job: kort bruin haar, grijze trui, spijkerbroek, met een dokterstasje. Kijkt naar rechts (gespiegeld = naar links).
  job: [
    '...BBbbB.......',
    '..Bbbbbbbb.....',
    '..bbbbbbbbb....',
    '..b11111bb.....',
    '..1k111k1......',
    '..1111111......',
    '...1kk1........',
    '....111........',
    '.222222222.....',
    '22222222222....',
    '23222222232....',
    '23222222232....',
    '23222222232....',
    '11333333311....',
    '..4444444.k.k..',
    '..4445444rrrrr.',
    '..444.444rrwrr.',
    '..444.444rwwwr.',
    '..555.555rrwrr.',
    '.kkkk.kkkkrrrr.',
  ],
  jobLoop: [
    '...BBbbB.......',
    '..Bbbbbbbb.....',
    '..bbbbbbbbb....',
    '..b11111bb.....',
    '..1k111k1......',
    '..1111111......',
    '...1kk1........',
    '....111........',
    '.222222222.....',
    '22222222222....',
    '23222222232....',
    '23222222232....',
    '23222222232....',
    '11333333311....',
    '..4444444.k.k..',
    '.4444.4444rrrr.',
    '.444...44rrwrr.',
    '.44....44rwwwr.',
    '.55.....5rrwrr.',
    'kkk....kkkrrrr.',
  ],
  // Job zorgt: arm uitgestoken naar de koe, het tasje staat naast hem in het gras.
  jobZorg: [
    '...BBbbB.......',
    '..Bbbbbbbb.....',
    '..bbbbbbbbb....',
    '..b11111bb.....',
    '..1k111k1......',
    '..1111111......',
    '...1kk1........',
    '....111........',
    '.222222222.....',
    '2222222222222..',
    '232222222223311',
    '23222222222....',
    '23222222222....',
    '1133333333.....',
    '..4444444......',
    '..4445444......',
    '..444.444......',
    '..444.444......',
    '..555.555......',
    '.kkkk.kkkk.....',
  ],
  tas: ['.k.k.', 'rrrrr', 'rrwrr', 'rwwwr', 'rrwrr', 'rrrrr'],
  bad: [
    'k..........',
    'kss........',
    'k..........',
    'kwwwwwwwwwk',
    'kwjjjjjjjwk',
    '.kwwwwwwwk.',
    '..k.....k..',
  ],
  halter: ['k.....k', 'kk...kk', 'kkFFFkk', 'kk...kk', 'k.....k'],
  // De oude roestige trekker: motorkap links, grote achterband rechts, pollen gras tegen de banden.
  trekker: [
    '.....kk....................',
    '.....kF....................',
    '.....kF.........kk.........',
    '.....kF........kFFk........',
    '.....kF.........kk.kkk.....',
    '..kkkkFkkkkkkkk..k.kSSk....',
    '.kUUUUUUUUUUUUUk.k.kSSk....',
    '.kQQUQQQQSQQQQQkkkkkkkkkk..',
    '.kQQQQQQSQQQSQQQQQQQQQQQQk.',
    '.kQkQkQkQQQQQQQSSkkkkkkkQk.',
    '.kQkQkQkQQSQQQSkFFFFFFFkQk.',
    '.kQQQQQQQQQQQQkFWWWWWWWFkk.',
    '..kkkkkkkkkkkkFWWWWWWWWWFk.',
    '..kWWWWWk...kFWWWYYYYYWWWFk',
    '.kWWWYWWWk..kFWWYYFFFYYWWFk',
    '.kWWYsYWWk..kFWWYFsssFYWWFk',
    '.kWWWYWWWk..kFWWYFsSsFYWWFk',
    '.kWWWWWWWk..kFWWYFsssFYWWFk',
    '..kWWWWWk...kFWWYYFFFYYWWFk',
    '..gkkkkkG.G..kFWWWYYYWWWFk.',
    '.gGg.G.gG.Gg.gkFWWWWWWWFkGg',
    'GgG...........GkkkkkkkkkGgG',
  ],
  slot: ['..kkk..', '.ks.sk.', '.k...k.', 'kkkkkkk', 'kyyyyyk', 'kyykyyk', 'kyykyyk', 'kyyyyyk', 'kkkkkkk'],
};

const cache = new Map();
export function boerderijPlaatje(naam) {
  if (!cache.has(naam)) cache.set(naam, maak(RASTERS[naam]));
  return cache.get(naam);
}

/** Icoontje voor de winkel (canvas): het dier, of het belangrijkste ding uit de kamer. */
export function unlockIcoon(id) {
  const u = PER_ID[id];
  if (u.kat) return katPlaatje(u.kat, 'zit');
  if (id === 'kippen') return boerderijPlaatje('kip');
  if (id === 'haan') return boerderijPlaatje('haan');
  if (id === 'geitjes') return boerderijPlaatje('geit');
  if (id === 'koe') return boerderijPlaatje('koe');
  if (id === 'appelboom') {
    const c = document.createElement('canvas');
    c.width = BOOM_B;
    c.height = BOOM_H;
    appelboom(c.getContext('2d'), 0, 0, 4);
    return c;
  }
  if (id === 'keuken') return plaatje('oven');
  if (id === 'badkamer') return boerderijPlaatje('bad');
  return boerderijPlaatje('halter');
}

// ---------- De hele boerderij ----------
export const HOOGTE = 100; // rijen; de breedte past zich aan het scherm aan
const GRAS_Y = 74; // waar het gras begint
const rect = (ctx, kleur, x, y, w, h) => {
  ctx.fillStyle = K[kleur] ?? kleur;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};
const teken = (ctx, c, x, y, spiegel = false) => {
  x = Math.round(x);
  y = Math.round(y);
  if (!spiegel) return ctx.drawImage(c, x, y);
  ctx.save();
  ctx.translate(x + c.width, y);
  ctx.scale(-1, 1);
  ctx.drawImage(c, 0, 0);
  ctx.restore();
};

// vaste 'willekeurige' getallen, zodat gras en wolken elke keer gelijk zijn
function rnd(zaad) {
  let z = zaad;
  return () => ((z = (z * 16807) % 2147483647) / 2147483647);
}

// De lucht ligt op een eigen laag achter de boerderij (zie tekenLucht en wolkjes), zodat de wolkjes
// vloeiend kunnen drijven terwijl de boerderij maar een paar keer per seconde opnieuw getekend wordt.
function lucht(ctx, W) {
  const banden = ['#7cc6f5', '#8fd3ff', '#a6ddff', '#bfe7ff'];
  banden.forEach((k, i) => rect(ctx, k, 0, i * 18, W, 18));
  rect(ctx, '#bfe7ff', 0, 72, W, 4);
  // zon
  const zx = W - 18;
  rect(ctx, 'y', zx - 4, 6, 9, 9);
  rect(ctx, 'y', zx - 5, 8, 11, 5);
  rect(ctx, 'y', zx - 2, 5, 5, 11);
  rect(ctx, 'w', zx - 2, 8, 2, 2);
}

/** Hoeveel extra lucht er boven de tekening komt als het doek hoger is (schermvullend). */
// Hoeveel rijen extra tuin er onder de tekening komen: het huis staat dan hoger en de tuin wordt dieper.
// Wel altijd minstens 12 rijen lucht boven de tekening laten (op een laag scherm dus minder tuin).
const TUIN_DIEP = 24;
// Ivo: daarna toch 10% van de zichtbare schermhoogte weer omlaag (in rijen, gezet door de homepage).
let omlaag = 0;
export function zetOmlaag(rijen) {
  omlaag = Math.max(0, Math.round(rijen));
}
// Een geüpgraded huis is hoger (zie huisMaten): dan blijft er ook meer lucht boven de tekening over.
const tuinDiep = (H, onder) => Math.max(0, Math.min(TUIN_DIEP - omlaag, H - onder - HOOGTE - 12 - huisMaten().groei));
const luchtBoven = (H, onder) => Math.max(0, H - onder - HOOGTE - tuinDiep(H, onder));

/**
 * Tekent de lucht (zonder wolkjes) voor een doek van W x H: de achterste laag op de homepage.
 * W = breedte van het doek; de zon staat rechts, net als vroeger.
 */
export function tekenLucht(ctx, W, H = HOOGTE, onder = 0) {
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const dy = luchtBoven(H, onder);
  rect(ctx, '#7cc6f5', 0, 0, W, dy);
  ctx.translate(0, dy);
  lucht(ctx, W);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// Een wolkje als los plaatje (1 pixel per spritepixel), zodat het als geheel verschoven kan worden.
function wolkPlaatje(breed) {
  const c = document.createElement('canvas');
  c.width = breed + 2;
  c.height = 6;
  const ctx = c.getContext('2d');
  if (breed === 14) {
    rect(ctx, 'w', 0, 2, 14, 3);
    rect(ctx, 'w', 3, 0, 6, 2);
    rect(ctx, 'w', 9, 1, 3, 1);
    rect(ctx, 's', 1, 5, 12, 1);
  } else {
    rect(ctx, 'w', 0, 2, 12, 3);
    rect(ctx, 'w', 3, 0, 5, 2);
    rect(ctx, 's', 1, 5, 10, 1);
  }
  return c;
}

/**
 * De wolkjes in de lucht, voor een doek van H hoog met tekenbreedte W. Elk wolkje drijft naar rechts:
 * links op x = ((x0 + seconden * snel) mod periode) - 20, met y de bovenkant. plaatje = canvas om te tonen.
 */
export function wolkjes(W, H = HOOGTE, onder = 0) {
  const dy = luchtBoven(H, onder);
  const periode = W + 40;
  const lijst = [];
  // twee wolkjes vlak boven het huis (die drijven achter het dak langs)
  for (const [start, y, snel] of [[0, 10, 0.6], [0.55, 24, 0.4]]) {
    lijst.push({ x0: start * periode, y: dy + y - 2, snel, periode, plaatje: wolkPlaatje(14) });
  }
  // extra wolkjes hoog in de lucht als er boven de tekening ruimte is
  if (dy >= 30) {
    for (const [start, y, snel] of [[0.2, 0.25, 0.3], [0.75, 0.55, 0.5], [0.45, 0.8, 0.2]]) {
      lijst.push({ x0: start * periode, y: Math.round(y * (dy - 10)) + 2, snel, periode, plaatje: wolkPlaatje(12) });
    }
  }
  return lijst;
}

function gras(ctx, W) {
  rect(ctx, '#7ec850', 0, GRAS_Y - 2, W, 2);
  rect(ctx, 'g', 0, GRAS_Y, W, HOOGTE - GRAS_Y);
  const r = rnd(11);
  for (let i = 0; i < W * 0.9; i++) {
    const x = Math.floor(r() * W);
    const y = GRAS_Y + 1 + Math.floor(r() * (HOOGTE - GRAS_Y - 2));
    rect(ctx, 'G', x, y, 1, 1);
    if (r() < 0.4) rect(ctx, 'G', x + 1, y - 1, 1, 1);
  }
  const bloem = ['w', 'y', 'p'];
  for (let i = 0; i < W / 8; i++) rect(ctx, bloem[i % 3], Math.floor(r() * W), GRAS_Y + 3 + Math.floor(r() * 20), 1, 1);
}

// Het huis in doorsnede: zolder (gym), middelste verdieping (badkamer), beneden (keuken).
// Dit zijn de maten zonder upgrades; de vloer van de keuken (beneden[1]) blijft altijd op dezelfde plek.
const HUIS = { b: 52, zolder: [18, 37], midden: [40, 54], beneden: [57, 72] };

/**
 * De maten van het huis met de upgrades erbij: elke upgrade maakt die kamer GROEI rijen hoger, en alles
 * erboven schuift mee omhoog. Het huis groeit dus de lucht in. groei = hoeveel rijen hoger in totaal.
 */
function huisMaten() {
  const n = { keuken: kamerUpgrades('keuken'), badkamer: kamerUpgrades('badkamer'), gym: kamerUpgrades('gym') };
  const k = n.keuken * GROEI;
  const ba = n.badkamer * GROEI;
  const g = n.gym * GROEI;
  return {
    n,
    b: HUIS.b,
    beneden: [HUIS.beneden[0] - k, HUIS.beneden[1]],
    midden: [HUIS.midden[0] - k - ba, HUIS.midden[1] - k],
    zolder: [HUIS.zolder[0] - k - ba - g, HUIS.zolder[1] - k - ba],
    groei: k + ba + g,
  };
}

function kaleKamer(ctx, x, y, w, h) {
  rect(ctx, 'e', x, y, w, h);
  rect(ctx, 'E', x, y, w, 1);
  for (let i = 6; i < w; i += 9) rect(ctx, 'E', x + i, y + 3 + (i % 4), 1, 2); // scheurtjes
  // lampje uit
  rect(ctx, 'k', x + Math.floor(w / 2), y, 1, 3);
  rect(ctx, 's', x + Math.floor(w / 2) - 1, y + 3, 3, 2);
  // spinnenweb in de hoek
  rect(ctx, 's', x + w - 4, y, 4, 1);
  rect(ctx, 's', x + w - 1, y, 1, 4);
  rect(ctx, 's', x + w - 3, y + 1, 1, 1);
  rect(ctx, 's', x + w - 2, y + 2, 1, 1);
}

function lamp(ctx, x, y) {
  rect(ctx, 'k', x, y, 1, 2);
  rect(ctx, 'y', x - 1, y + 2, 3, 2);
  rect(ctx, 'w', x, y + 3, 1, 1);
}

// De kamers beginnen bijna leeg; met elke upgrade (n, zie spel-kamers.js) wordt de kamer hoger en komen er spullen bij.
// Woont Willem in de keuken, dan hangt er geen lampje boven zijn mandje: zijn aureooltje geeft licht genoeg.
// Keuken: 0 oven en aanrecht, 1 tegeltjes, plankje met potjes en een brood, 2 pannenrekje en klokje,
// 3 tweede oven en een slinger.
function keuken(ctx, x, y, w, h, t, willem = false, n = 0) {
  rect(ctx, 'w', x, y, w, h);
  if (n >= 1) {
    // tegeltjes
    for (let ty = y + 5; ty < y + h - 6; ty += 3)
      for (let tx = x + ((ty / 3) % 2 ? 0 : 1); tx < x + w; tx += 3) rect(ctx, '#d6eef7', tx, ty, 2, 2);
  }
  if (!willem) lamp(ctx, x + w - 12, y);
  // aanrecht met oven
  const ov = plaatje(t % 2 ? 'ovenAan' : 'oven');
  ctx.drawImage(ov, x + 2, y + h - 12, 12, 12);
  rect(ctx, 'B', x + 15, y + h - 7, 14, 7);
  rect(ctx, 'b', x + 15, y + h - 8, 14, 1);
  rect(ctx, 'k', x + 18, y + h - 5, 3, 1);
  rect(ctx, 'k', x + 24, y + h - 5, 3, 1);
  // stoom uit de oven
  if (t % 4 < 2) rect(ctx, 's', x + 7, y + h - 15 - (t % 2), 1, 2);
  if (n >= 1) {
    // brood op het aanrecht
    teken(ctx, plaatje('brood'), x + 18, y + h - 18);
    // plankje met potjes
    rect(ctx, 'b', x + 2, y + 3, 14, 1);
    rect(ctx, 'r', x + 3, y, 3, 3);
    rect(ctx, 'P', x + 7, y + 1, 2, 2);
    rect(ctx, 'h', x + 11, y, 3, 3);
  }
  if (n >= 2) {
    // rekje aan het plafond met een pannetje, een pollepel en een gardetje boven het aanrecht
    const ry = n >= 3 ? y + 3 : y;
    rect(ctx, 'F', x + 17, ry, 13, 1);
    rect(ctx, 'F', x + 17, ry + 1, 4, 2); // pannetje
    rect(ctx, 'k', x + 18, ry + 1, 2, 1);
    rect(ctx, 'b', x + 23, ry + 1, 1, 1); // pollepel
    rect(ctx, 'b', x + 22, ry + 2, 3, 2);
    rect(ctx, 's', x + 27, ry + 1, 1, 1); // garde
    rect(ctx, 's', x + 26, ry + 2, 3, 2);
    rect(ctx, 'w', x + 27, ry + 2, 1, 1);
    // klokje aan de muur, de wijzer tikt rond
    const kx = x + 30;
    const ky = y + 1;
    rect(ctx, 'k', kx + 1, ky, 3, 5);
    rect(ctx, 'k', kx, ky + 1, 5, 3);
    rect(ctx, 'w', kx + 1, ky + 1, 3, 3);
    rect(ctx, 'k', kx + 2, ky + 2, 1, 1);
    const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][Math.floor(t / 4) % 4];
    rect(ctx, 'r', kx + 2 + dx, ky + 2 + dy, 1, 1);
  }
  if (n >= 3) {
    // tweede oven boven de eerste: een echte bakkerskeuken
    ctx.drawImage(plaatje(t % 2 ? 'oven' : 'ovenAan'), x + 3, y + h - 22, 10, 10);
    // vlaggetjesslinger langs het plafond
    const kleuren = ['r', 'y', 'u', 'p', 'g'];
    rect(ctx, 'k', x + 17, y, w - 18, 1);
    for (let i = 0; i < 5; i++) {
      const fx = x + 18 + i * 6;
      rect(ctx, kleuren[i], fx, y + 1, 3, 1);
      rect(ctx, kleuren[i], fx + 1, y + 2, 1, 1);
    }
  }
}

// Badkamer: 0 een kaal bad, 1 spiegel, wastafel en schuim in het bad, 2 douche, handdoekjes en een plantje,
// 3 badeendje, kleedje en alles blinkt.
function badkamer(ctx, x, y, w, h, t, n = 0) {
  for (let ty = y; ty < y + h; ty++) rect(ctx, ty % 3 ? 'i' : 'j', x, ty, w, 1);
  for (let tx = x + 2; tx < x + w; tx += 4) rect(ctx, 'j', tx, y, 1, h);
  lamp(ctx, x + 10, y);
  const bx = x + 17;
  const bv = y + h;
  if (n >= 2) {
    // douche: een buis langs de muur met een sproeikop, en straaltjes water in het bad
    rect(ctx, 's', bx + 19, bv - 20, 1, 13);
    rect(ctx, 's', bx + 14, bv - 20, 6, 1);
    rect(ctx, 'F', bx + 12, bv - 20, 4, 2);
    for (let i = 0; i < 4; i++) {
      const val = (t * 2 + i * 3) % 10;
      rect(ctx, i % 2 ? 'u' : 'l', bx + 12 + i, bv - 17 + val, 1, 2);
    }
  }
  // bad
  rect(ctx, 'k', bx, bv - 7, 21, 6);
  rect(ctx, 'w', bx + 1, bv - 6, 19, 4);
  rect(ctx, 'u', bx + 1, bv - 6, 19, 1);
  rect(ctx, 'k', bx + 2, bv - 1, 2, 1);
  rect(ctx, 'k', bx + 17, bv - 1, 2, 1);
  rect(ctx, 's', bx, bv - 11, 1, 4); // kraan
  rect(ctx, 's', bx, bv - 11, 3, 1);
  if (n >= 1) {
    // belletjes in het bad
    rect(ctx, 'w', bx + 4, bv - 9, 3, 2);
    rect(ctx, 'w', bx + 9, bv - 10 - (t % 2), 2, 2);
    rect(ctx, 'w', bx + 14, bv - 9 + (t % 2) - 1, 3, 2);
    rect(ctx, 'w', bx + 11 + (t % 3), bv - 14 - (t % 4), 1, 1);
    // spiegel en wastafel
    rect(ctx, 'k', x + 3, y + 2, 8, 7);
    rect(ctx, 'l', x + 4, y + 3, 6, 5);
    rect(ctx, 'w', x + 5, y + 4, 1, 2);
    rect(ctx, 'w', x + 2, y + 10, 10, 2);
    rect(ctx, 's', x + 6, y + 12, 2, h - 12);
  }
  if (n >= 2) {
    // plantje
    rect(ctx, 'b', x + 12, y + h - 3, 3, 3);
    rect(ctx, 'g', x + 11, y + h - 6, 5, 3);
    rect(ctx, 'G', x + 13, y + h - 7, 1, 2);
    // rekje met twee handdoekjes boven het bad
    const hy = bv - 17;
    rect(ctx, 'F', bx + 1, hy, 10, 1);
    rect(ctx, 'p', bx + 2, hy + 1, 3, 4);
    rect(ctx, 'w', bx + 2, hy + 4, 3, 1);
    rect(ctx, 'r', bx + 7, hy + 1, 3, 3);
    rect(ctx, 'w', bx + 7, hy + 3, 3, 1);
  }
  if (n >= 3) {
    // badeendje dobbert op het water, en een rond kleedje voor het bad
    const dob = t % 4 < 2 ? 0 : 1;
    rect(ctx, 'y', bx + 6, bv - 9 + dob, 3, 2);
    rect(ctx, 'y', bx + 7, bv - 10 + dob, 2, 1);
    rect(ctx, 'o', bx + 9, bv - 10 + dob, 1, 1);
    rect(ctx, 'k', bx + 8, bv - 10 + dob, 1, 1);
    rect(ctx, 'p', x + 1, bv - 1, 14, 1);
    // sterretjes: alles blinkt
    if (t % 6 < 3) rect(ctx, 'w', x + 9, y + 3, 1, 1);
    if (t % 6 >= 3) rect(ctx, 'y', bx + 3, bv - 4, 1, 1);
  }
}

// Na een tik op de sportschool gaan de gewichten een paar seconden flink aan de slag: de halter op het bankje wordt
// steeds omhoog gedrukt en trilt bovenin, de kettlebells hupsen op en neer, de halters in het rekje rammelen,
// de bokszak zwiept en er spatten zweetdruppeltjes af. Daarna weer rustig. Geen geluid.
export const GYM_MS = 2800;
let gymTik = -Infinity;
const gymBezig = (nu = performance.now()) => nu - gymTik < GYM_MS;
// Hoe hoog (0 tot 1) iets is dat steeds opgetild wordt, `fase` schuift het ritme een beetje op.
const tillen = (p, fase = 0) => Math.abs(Math.sin((p / 1000) * Math.PI * 2.5 + fase));

// Gym: 0 alleen een yogamat en een kettlebell, 1 bankje met halter, 2 rekje met halters en een spiegel,
// 3 bokszak, gouden beker en een gouden kettlebell.
// De zolder is een driehoek: hoog in de kamer is alleen in het midden ruimte.
function gym(ctx, x0, y, w, h, t, inZolder, n = 0) {
  // muur in warm licht, alleen binnen de schuine kap
  for (let ty = y; ty < y + h; ty++) {
    const [l, r] = inZolder(ty);
    rect(ctx, ty % 4 ? 'C' : '#f5bf6a', l, ty, r - l, 1);
  }
  lamp(ctx, x0 + w / 2, y);
  const vloer = y + h;
  const p = performance.now() - gymTik;
  const bezig = p < GYM_MS;
  if (n >= 2) {
    // grote spiegel aan de muur boven het bankje
    rect(ctx, 'b', x0 + 13, vloer - 19, 14, 7);
    rect(ctx, 'l', x0 + 14, vloer - 18, 12, 5);
    rect(ctx, 'w', x0 + 15, vloer - 17, 1, 3);
    rect(ctx, 'w', x0 + 17, vloer - 17, 1, 1);
  }
  if (n >= 3) {
    // bokszak aan een ketting uit het dak, rechts boven het rekje; hij zwiept een beetje heen en weer
    const kx = x0 + 32;
    let top = vloer - 19;
    while (top > y && inZolder(top - 1)[1] > kx + 1) top--;
    rect(ctx, 'F', kx, top, 1, vloer - 18 - top);
    const bx = kx - 2 + (bezig ? Math.round(Math.sin(p / 130) * 2) : t % 6 < 3 ? 0 : 1);
    rect(ctx, 'R', bx, vloer - 18, 5, 1);
    rect(ctx, 'r', bx, vloer - 17, 5, 7);
    rect(ctx, 'R', bx + 4, vloer - 17, 1, 7);
    rect(ctx, 'w', bx + 1, vloer - 15, 1, 3);
    rect(ctx, 'R', bx, vloer - 10, 5, 1);
    // gouden beker op een plankje boven de spiegel, die af en toe blinkt
    const tx = x0 + 18;
    const ty = vloer - 27;
    rect(ctx, 'b', tx - 2, ty + 7, 9, 1);
    rect(ctx, 'h', tx, ty, 5, 3);
    rect(ctx, 'h', tx + 1, ty + 3, 3, 1);
    rect(ctx, 'h', tx + 2, ty + 4, 1, 2);
    rect(ctx, 'h', tx + 1, ty + 6, 3, 1);
    rect(ctx, 'h', tx - 1, ty, 1, 2);
    rect(ctx, 'h', tx + 5, ty, 1, 2);
    rect(ctx, t % 4 < 2 ? 'w' : 'y', tx + 1, ty + 1, 1, 1);
  }
  // yogamat
  rect(ctx, 'L', x0 + 2, vloer - 1, 11, 1);
  if (n >= 1) {
    // bankje met halter die op en neer gaat
    rect(ctx, 'F', x0 + 16, vloer - 4, 10, 2);
    rect(ctx, 'F', x0 + 17, vloer - 2, 1, 2);
    rect(ctx, 'F', x0 + 24, vloer - 2, 1, 2);
    // (na een tik wordt hij steeds helemaal omhoog gedrukt, en bovenin trilt hij even)
    const op = bezig ? Math.round(tillen(p) * 6) : 0;
    const hoog = bezig ? -op : t % 4 < 2 ? 0 : 2;
    const tr = bezig && op >= 5 && Math.floor(p / 60) % 2 ? 1 : 0;
    rect(ctx, 'F', x0 + 15 + tr, vloer - 9 + hoog, 12, 1);
    rect(ctx, 'k', x0 + 14 + tr, vloer - 11 + hoog, 2, 5);
    rect(ctx, 'k', x0 + 26 + tr, vloer - 11 + hoog, 2, 5);
    if (bezig) zweet(ctx, x0 + 21, vloer - 11 + hoog, p, inZolder);
  }
  if (n >= 2) {
    // rekje met halters
    rect(ctx, 'b', x0 + 30, vloer - 7, 8, 1);
    rect(ctx, 'b', x0 + 30, vloer - 1, 8, 1);
    rect(ctx, 'b', x0 + 30, vloer - 7, 1, 7);
    rect(ctx, 'b', x0 + 37, vloer - 7, 1, 7);
    // na een tik rammelen de halters in het rekje (om en om een pixeltje omhoog)
    for (const [j, hy0] of [vloer - 10, vloer - 4].entries()) {
      const hy = hy0 - (bezig && Math.floor(p / 90 + j) % 2 ? 1 : 0);
      rect(ctx, 'k', x0 + 31, hy, 2, 3);
      rect(ctx, 'F', x0 + 33, hy + 1, 2, 1);
      rect(ctx, 'k', x0 + 35, hy, 2, 3);
    }
  }
  // kettlebell (op niveau 3 komt er een gouden naast)
  const bellen = n >= 3 ? [['k', 6], ['h', 10]] : [['k', 6]];
  // (na een tik hupsen ze op en neer, de gouden een beetje na de zwarte)
  for (const [j, [kl, b0]] of bellen.entries()) {
    // een kettlebell zwaai je: hij gaat omhoog én een stukje naar het midden van de zolder.
    // Niet hoger dan de schuine kap: op de kale zolder staat hij vlak bij het dak.
    const til = bezig ? tillen(p, 1 + j * 1.2) : 0;
    const bx = b0 + Math.round(til * 3);
    let ky = vloer - Math.round(til * 5);
    while (ky < vloer && inZolder(ky - 7)[0] > x0 + bx) ky++;
    rect(ctx, kl, x0 + bx, ky - 5, 4, 4);
    rect(ctx, kl, x0 + bx + 1, ky - 7, 2, 1);
    rect(ctx, kl, x0 + bx, ky - 6, 1, 1);
    rect(ctx, kl, x0 + bx + 3, ky - 6, 1, 1);
  }
  if (bezig && n === 0) zweet(ctx, x0 + 10, vloer - 9, p, inZolder);
}

// Zweetdruppeltjes die links en rechts van (x, y) wegspatten en vallen.
// Alleen binnen de zolder (inZolder geeft per rij de linker- en rechterkant).
function zweet(ctx, x, y, p, inZolder) {
  for (let i = 0; i < 3; i++) {
    const q = ((p + i * 300) % 900) / 900; // elke druppel doet er 0,9 s over
    const kant = i % 2 ? 1 : -1;
    const dx = Math.round(kant * (3 + q * 5));
    const dy = Math.round(-3 + q * q * 10 - q * 4);
    const [l, r] = inZolder(y + dy);
    if (x + dx >= l && x + dx < r) rect(ctx, '#7fd3ff', x + dx, y + dy, 1, 1);
  }
}

function huis(ctx, hx, b, t, M = huisMaten()) {
  const W = M.b;
  const midden = hx + W / 2;
  const [zt, zb] = M.zolder;
  // breedte van de zolder op rij y: schuine kap van de nok (zt-4) naar de dakgoot (zb+2)
  const kap = (y) => {
    const p = (y - (zt - 6)) / (zb + 2 - (zt - 6));
    const half = Math.max(0, p * (W / 2 + 4));
    return [Math.round(midden - half), Math.round(midden + half)];
  };
  // dak (dikke schuine rand van dakpannen)
  for (let y = zt - 6; y <= zb + 2; y++) {
    const [l, r] = kap(y);
    rect(ctx, (y % 2 ? 'd' : 'D'), l - 3, y, r - l + 6, 1);
  }
  // binnenkant zolder
  const binnen = (y) => {
    const [l, r] = kap(y);
    return [Math.max(l + 1, hx + 2), Math.min(r - 1, hx + W - 2)];
  };
  if (b.has('gym')) gym(ctx, hx + 2, zt, W - 4, zb - zt, t, binnen, M.n.gym);
  else {
    for (let y = zt; y < zb; y++) {
      const [l, r] = binnen(y);
      rect(ctx, 'e', l, y, r - l, 1);
    }
    rect(ctx, 's', midden - 6, zb - 6, 5, 6); // oude doos
    rect(ctx, 'E', midden - 6, zb - 6, 5, 1);
    rect(ctx, 's', midden + 4, zb - 4, 4, 4);
  }
  // nokje
  rect(ctx, 'D', midden - 1, zt - 8, 2, 2);

  // muren en vloeren
  rect(ctx, 'M', hx, zb, W, M.beneden[1] - zb + 1);
  rect(ctx, 'f', hx - 1, zb, W + 2, 3); // vloer zolder
  rect(ctx, 'f', hx - 1, M.midden[1], W + 2, 3);
  rect(ctx, 'B', hx - 2, M.beneden[1], W + 4, 3); // fundering
  for (let y = zb + 4; y < M.beneden[1]; y += 4) {
    rect(ctx, 'm', hx, y, 2, 1);
    rect(ctx, 'm', hx + W - 2, y, 2, 1);
  }

  const kx = hx + 2;
  const kw = W - 4;
  const [my, mb] = M.midden;
  if (b.has('badkamer')) badkamer(ctx, kx, my, kw, mb - my, t, M.n.badkamer);
  else kaleKamer(ctx, kx, my, kw, mb - my);
  const [by, bb] = M.beneden;
  if (b.has('keuken')) keuken(ctx, kx, by, kw, bb - by, t, b.has('willem'), M.n.keuken);
  else kaleKamer(ctx, kx, by, kw, bb - by);

  // ladder door het huis
  for (const [boven, onder] of [[zb - 6, my], [my, by]]) {
    const lx = hx + W - 9;
    rect(ctx, 'b', lx, boven, 1, onder - boven + 3);
    rect(ctx, 'b', lx + 4, boven, 1, onder - boven + 3);
    for (let y = boven + 2; y < onder + 3; y += 3) rect(ctx, 'B', lx + 1, y, 3, 1);
  }

  // bakkerijbordje aan de muur, als de keuken er is
  if (b.has('keuken')) {
    const sx = hx - 9;
    rect(ctx, 'B', sx + 4, by + 1, 6, 1);
    rect(ctx, 'k', sx, by + 2, 9, 9);
    rect(ctx, 'c', sx + 1, by + 3, 7, 7);
    ctx.drawImage(plaatje('brood'), sx + 1, by + 3, 7, 7);
  }
}

// Willem ligt lekker opgerold in een mandje tussen het aanrecht en de ladder, met zzz'jes boven zijn kop of een droom over aaien.
function willemInHuis(ctx, hx, t, nu = performance.now()) {
  const vloer = HUIS.beneden[1];
  const x = hx + 31;
  // achterkant van het mandje met een rood kussentje, zodat de witte kat afsteekt tegen de tegels
  rect(ctx, 'b', x, vloer - 6, 12, 4);
  rect(ctx, 'B', x, vloer - 6, 12, 1);
  rect(ctx, 'r', x + 1, vloer - 3, 10, 1);
  // de kat, met een wiebelend staartje
  // (na een aai spint hij: hij trilt een beetje en er zweven hartjes op in plaats van z'jes)
  const spinnen = spint('willem', nu);
  teken(ctx, katPlaatje('zwartwit', t % 6 < 3 ? 'slaap1' : 'slaap2'), x + (spinnen ? tril(nu) : 0), vloer - 12);
  // voorkant van het mandje (gevlochten)
  rect(ctx, 'B', x - 1, vloer - 2, 14, 2);
  for (let i = x; i < x + 12; i += 2) rect(ctx, 'b', i, vloer - 2, 1, 1);
  if (spinnen) {
    hartjes(ctx, x + 6, vloer - 8, nu - spintVan.willem);
    return;
  }
  // af en toe droomt hij dat hij geaaid wordt; de rest van de tijd zweven er z'jes omhoog
  if (t % 40 >= 24) droomWolkje(ctx, hx, t, huisMaten().groei);
  else if (t % 8 < 6) {
    const f = t % 8 % 3;
    const zx = x + 3 - f;
    const zy = vloer - 13 - f;
    rect(ctx, 'n', zx, zy, 4, 1);
    rect(ctx, 'n', zx + 2, zy + 1, 1, 1);
    rect(ctx, 'n', zx + 1, zy + 2, 1, 1);
    rect(ctx, 'n', zx, zy + 3, 4, 1);
  }
}

// Droomwolkje in de lucht boven het dak, met belletjes vanaf Willems kop:
// een hand aait over zijn kopje en er stijgen hartjes op.
const DROOM_KOP = [
  'z.......z',
  'zz.....zz',
  'zzzzzzzzz',
  'zwwzzzwwz',
  'zzzzwzzzz',
  'zzzwpwzzz',
  '.zzwwwzz.',
];
// arm met mouwtje van links, duim omhoog, vingertjes over zijn kop
const DROOM_HAND = ['.....11....', '333.1111...', '33311111111', '33311111112', '....2.2.2.2'];
const DROOM_HART = ['11.11', '11111', '.111.', '..1..'];
const DROOM_KLEUR = { z: 'z', w: 'w', p: 'p', 1: '#f2c39b', 2: '#d99a6c', 3: 'u', r: 'r' };

function pixels(ctx, vorm, x, y, kleur) {
  vorm.forEach((rij, dy) =>
    [...rij].forEach((c, dx) => c !== '.' && rect(ctx, kleur ?? DROOM_KLEUR[c], x + dx, y + dy, 1, 1)),
  );
}

function belletje(ctx, x, y, n) {
  rect(ctx, 'k', x, y, n + 2, n + 2);
  rect(ctx, 'w', x + 1, y + 1, n, n);
}

// groei = hoeveel hoger het huis is door de upgrades: dan zweeft het wolkje ook hoger.
function droomWolkje(ctx, hx, t, groei = 0) {
  // belletjes van zijn kop langs de buitenkant van het huis omhoog naar het wolkje
  // (het onderste belletje blijft bij zijn kop, de rest schuift mee omhoog)
  belletje(ctx, hx + 44, 58, 1);
  belletje(ctx, hx + 53, 46 - Math.round(groei * 0.5), 1);
  belletje(ctx, hx + 52, 28 - Math.round(groei * 0.85), 2);
  belletje(ctx, hx + 48, 11 - groei, 3);
  // het wolkje: wit met een donker randje en ronde hoeken
  const bx = hx + 30;
  const by = -10 - groei;
  const bw = 23;
  const bh = 17;
  rect(ctx, 'k', bx + 2, by, bw - 4, bh);
  rect(ctx, 'k', bx, by + 2, bw, bh - 4);
  rect(ctx, 'k', bx + 1, by + 1, bw - 2, bh - 2);
  rect(ctx, 'w', bx + 2, by + 1, bw - 4, bh - 2);
  rect(ctx, 'w', bx + 1, by + 2, bw - 2, bh - 4);
  // Willems kopje onderin, met het aureooltje
  const kx = bx + 4;
  const ky = by + bh - 9;
  pixels(ctx, DROOM_KOP, kx, ky);
  // de hand aait heen en weer over zijn kop
  const stap = [0, 1, 2, 1][t % 4];
  pixels(ctx, DROOM_HAND, kx - 3 + stap, ky - 4);
  // hartjes die rechts omhoog zweven
  const h1 = t % 4;
  pixels(ctx, DROOM_HART, bx + 16, by + 9 - h1, 'r');
  if (t % 2) pixels(ctx, DROOM_HART, bx + 15, by + 3, 'p');
}

function hek(ctx, x0, x1) {
  const y = GRAS_Y - 8;
  rect(ctx, 'b', x0, y + 2, x1 - x0, 1);
  rect(ctx, 'b', x0, y + 6, x1 - x0, 1);
  for (let x = x0; x < x1; x += 6) {
    rect(ctx, 'B', x, y, 2, 10);
    rect(ctx, 'b', x, y, 1, 9);
  }
}

function kippenhok(ctx, x) {
  const y = GRAS_Y - 14;
  // dakje
  for (let i = 0; i < 6; i++) rect(ctx, i % 2 ? 'd' : 'D', x - 1 + i, y + 5 - i, 20 - 2 * i, 1);
  rect(ctx, 'm', x, y + 6, 18, 10);
  rect(ctx, 'M', x, y + 6, 18, 1);
  rect(ctx, 'k', x + 7, y + 10, 4, 6); // deurtje
  rect(ctx, 'h', x + 2, y + 14, 3, 2); // stro
  rect(ctx, 'h', x + 13, y + 14, 4, 2);
  // plankje omhoog
  rect(ctx, 'b', x + 18, y + 15, 4, 1);
}

// De appelboom: ronde kruin met schaduw, stam eronder; appels hangen op vaste plekjes in de kruin.
const BOOM_B = 25;
const BOOM_H = 31;
const KRUIN_H = 20;
const APPEL_PLEK = [[5, 7], [15, 5], [10, 12], [17, 11], [10, 3], [4, 13]];
const kruin = (() => {
  const vorm = [];
  const cx = (BOOM_B - 1) / 2;
  const cy = (KRUIN_H - 1) / 2;
  const binnen = (x, y) => ((x - cx) / (cx + 0.5)) ** 2 + ((y - cy) / (cy + 0.5)) ** 2 <= 1;
  for (let y = 0; y < KRUIN_H; y++)
    for (let x = 0; x < BOOM_B; x++) {
      if (!binnen(x, y)) continue;
      const rand = !binnen(x - 1, y) || !binnen(x + 1, y) || !binnen(x, y - 1) || !binnen(x, y + 1);
      let kleur = 'g';
      if (rand) kleur = 'G';
      else if ((x - cx) * 0.6 + (y - cy) > 4) kleur = 'G'; // schaduw rechtsonder
      else if ((x - cx) + (y - cy) < -9) kleur = '#7ec850'; // licht linksboven
      else if ((x * 7 + y * 13) % 17 === 0) kleur = 'G'; // blaadjes
      vorm.push([x, y, kleur]);
    }
  return vorm;
})();

function appeltje(ctx, x, y) {
  rect(ctx, 'B', x + 1, y - 1, 1, 1); // steeltje
  rect(ctx, 'r', x, y, 3, 2);
  rect(ctx, 'R', x, y + 2, 2, 1);
  rect(ctx, 'r', x + 2, y + 2, 1, 1);
  rect(ctx, '#ffb0b0', x, y, 1, 1); // glimmertje
}

// x, y = linksboven; schud = de kruin even opzij (na een tik).
function appelboom(ctx, x, y, appels, schud = 0) {
  rect(ctx, 'B', x + 10, y + KRUIN_H - 3, 5, BOOM_H - KRUIN_H + 3);
  rect(ctx, 'b', x + 11, y + KRUIN_H - 3, 3, BOOM_H - KRUIN_H + 3);
  rect(ctx, 'B', x + 9, y + BOOM_H - 1, 7, 1); // wortels
  for (const [dx, dy, kleur] of kruin) rect(ctx, kleur, x + dx + schud, y + dy, 1, 1);
  APPEL_PLEK.slice(0, appels).forEach(([dx, dy]) => appeltje(ctx, x + dx + schud, y + dy));
}

// ---------- Bomen en struiken op de achtergrond ----------
// Puur decor op de horizon, achter het hek: niet tikbaar. Iets donkerder/blauwer groen dan het gras ervoor,
// zodat ze echt 'verderop' staan. Elke vorm wordt één keer als klein plaatje getekend.
const VER = { rand: '#24543a', donker: '#2f6b44', mid: '#3c8350', licht: '#58a35c', stam: '#5d3a28', stamL: '#7a5236' };

function decorPlaatje(b, h, teken1) {
  const c = document.createElement('canvas');
  c.width = b;
  c.height = h;
  teken1(c.getContext('2d'));
  return c;
}

function ovaal(ctx, x0, y0, b, h, kleur) {
  const cx = (b - 1) / 2;
  const cy = (h - 1) / 2;
  const binnen = (x, y) => ((x - cx) / (cx + 0.5)) ** 2 + ((y - cy) / (cy + 0.5)) ** 2 <= 1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < b; x++) {
      if (!binnen(x, y)) continue;
      const rand = !binnen(x - 1, y) || !binnen(x + 1, y) || !binnen(x, y - 1) || !binnen(x, y + 1);
      rect(ctx, kleur(x, y, rand, x - cx, y - cy), x0 + x, y0 + y, 1, 1);
    }
}

const blad = (x, y, rand, dx, dy) => {
  if (rand) return VER.rand;
  if (dx * 0.6 + dy > 3) return VER.donker; // schaduw rechtsonder
  if (dx + dy < -6) return VER.licht; // licht linksboven
  return (x * 5 + y * 11) % 13 === 0 ? VER.donker : VER.mid;
};

// Loofboom: ronde kruin op een stammetje. b = breedte kruin, k = hoogte kruin, s = stamlengte.
function loofboom(b, k, s) {
  return decorPlaatje(b, k + s, (ctx) => {
    const sx = Math.floor(b / 2) - 1;
    rect(ctx, VER.stam, sx, k - 2, 3, s + 2);
    rect(ctx, VER.stamL, sx, k - 2, 1, s + 2);
    ovaal(ctx, 0, 0, b, k, blad);
  });
}

// Den: drie lagen driehoekjes boven elkaar, met een puntje.
function den(b, h) {
  return decorPlaatje(b, h, (ctx) => {
    const m = Math.floor(b / 2);
    rect(ctx, VER.stam, m - 1, h - 3, 2, 3);
    const lagen = 3;
    const lh = Math.floor((h - 3) / lagen) + 2;
    for (let l = 0; l < lagen; l++) {
      const top = l * (lh - 2);
      const breed = Math.round(((l + 2) / (lagen + 1)) * (b / 2));
      for (let y = 0; y < lh; y++) {
        const half = Math.max(0, Math.round((y / (lh - 1)) * breed));
        const yy = top + y;
        if (yy >= h - 3) break;
        rect(ctx, VER.rand, m - half, yy, half * 2 + 1, 1);
        if (half > 0) rect(ctx, y === lh - 1 ? VER.rand : VER.mid, m - half + 1, yy, half * 2 - 1, 1);
        if (half > 1 && y < lh - 1) rect(ctx, VER.licht, m - half + 1, yy, 1, 1);
        if (half > 1 && y < lh - 1) rect(ctx, VER.donker, m + Math.ceil(half / 2), yy, half - Math.ceil(half / 2), 1);
      }
    }
  });
}

// Struik: lage bolle bos tegen het hek, soms met wat bloemetjes of besjes.
function struik(b, h, stip) {
  return decorPlaatje(b, h, (ctx) => {
    ovaal(ctx, 0, 0, b, h * 2 - 1, (x, y, rand, dx, dy) => blad(x, y, rand, dx, dy + 2));
    if (stip) [[2, 2], [b - 4, 1], [Math.floor(b / 2), 3], [b - 3, 4]].forEach(([x, y]) => rect(ctx, stip, x, y, 1, 1));
  });
}

const DECOR = {
  bomen: [
    () => loofboom(17, 14, 5),
    () => loofboom(13, 11, 4),
    () => den(11, 21),
    () => loofboom(21, 16, 5),
    () => den(9, 16),
  ],
  struiken: [() => struik(11, 6, null), () => struik(9, 5, 'w'), () => struik(13, 7, 'p'), () => struik(8, 5, null)],
};
const decorCache = new Map();
function decorVorm(soort, i) {
  const sleutel = `${soort}${i}`;
  if (!decorCache.has(sleutel)) decorCache.set(sleutel, DECOR[soort][i]());
  return decorCache.get(sleutel);
}

/**
 * Zet bomen (achter) en struiken (voor, tegen het hek) over de hele breedte W, behalve op de plekken in `vrij`
 * ([van, tot]-paren: het huis, het kippenhok, de appelboom, de trekker). Altijd dezelfde plekjes bij dezelfde W.
 */
function achtergrondGroen(ctx, W, bezet) {
  const voet = GRAS_Y - 1; // onderkant op de rand van het gras, het hek staat ervoor
  // de vrije stukken horizon tussen de bezette plekken
  const vrij = [];
  let van = -2;
  for (const [a, z] of [...bezet].sort((p, q) => p[0] - q[0])) {
    if (a - van >= 8) vrij.push([van, a]);
    van = Math.max(van, z);
  }
  if (W + 2 - van >= 8) vrij.push([van, W + 2]);
  const r = rnd(23);
  for (const [a, z] of vrij) {
    // bomen dicht naast elkaar, een beetje overlappend, zodat het een bosrand wordt
    const bomen = [];
    for (let x = a; ; ) {
      const pl = decorVorm('bomen', Math.floor(r() * DECOR.bomen.length));
      if (x + pl.width > z) break;
      bomen.push([pl, x]);
      x += pl.width - 4 + Math.floor(r() * 7);
    }
    // wat er over is eerlijk verdelen: de bosrand komt in het midden van het vrije stuk
    const over = bomen.length ? z - (bomen.at(-1)[1] + bomen.at(-1)[0].width) : 0;
    const schuif = Math.floor(over / 2);
    bomen.forEach(([pl, x], i) => ctx.drawImage(pl, x + schuif, voet - pl.height + 1 + (i % 2)));
    // struiken ervoor, tegen het hek
    for (let x = a + Math.floor(r() * 4); ; ) {
      const pl = decorVorm('struiken', Math.floor(r() * DECOR.struiken.length));
      if (x + pl.width > z) break;
      if (r() < 0.8) ctx.drawImage(pl, x, voet - pl.height + 2);
      x += pl.width + 1 + Math.floor(r() * 8);
    }
  }
}

// ---------- De windmolen ----------
// Een Hollandse molen achter het hek, tussen de appelboom en de trekker. De wieken draaien altijd rustig rond
// (een rondje per 12 s); na een tik waait het even flink en draaien ze een paar seconden heel snel, dan weer rustig.
export const MOLEN_MS = 3200;
const MOLEN_RUSTIG = (Math.PI * 2) / 12000; // radialen per ms
const MOLEN_SNEL = MOLEN_RUSTIG * 14;
const WIEK = 15; // lengte van een wiek (pixels vanaf de as)
const molen = { tik: -Infinity, hoek: 0.3, vorige: null };
const molenDraaitSnel = (nu = performance.now()) => nu - molen.tik < MOLEN_MS;
function molenHoek(nu) {
  const dt = molen.vorige == null ? 0 : Math.min(250, Math.max(0, nu - molen.vorige));
  molen.vorige = nu;
  const p = (nu - molen.tik) / MOLEN_MS; // 0 = net getikt, 1 = weer rustig
  const snel = p < 1 ? MOLEN_SNEL * (1 - p) ** 1.5 : 0;
  molen.hoek = (molen.hoek + dt * (MOLEN_RUSTIG + snel)) % (Math.PI * 2);
  return molen.hoek;
}
// De romp: onderaan een stenen voet, dan het rieten lijf dat naar boven smaller wordt, de stelling (balkon) halverwege
// en bovenop de donkere kap met de as. mx = midden, voet = onderkant. Geeft de plek van de as.
function molenRomp(ctx, mx, voet) {
  const hoog = 34;
  const top = voet - hoog;
  for (let y = top + 4; y <= voet; y++) {
    const p = (y - top - 4) / (hoog - 4);
    const half = Math.round(3 + p * 4);
    const steen = y > voet - 6;
    rect(ctx, 'k', mx - half - 1, y, half * 2 + 3, 1);
    rect(ctx, steen ? 'M' : '#5e4b39', mx - half, y, half * 2 + 1, 1);
    rect(ctx, steen ? 'm' : '#7d6750', mx - half, y, 2, 1); // licht van links
    if (!steen && y % 3 === 0) rect(ctx, '#4b3b2c', mx + 1 + (y % 2), y, 1, 1); // rietstreepjes
    if (steen && y % 2 === 0) rect(ctx, '#7a2230', mx - half + 2 + ((y / 2) % 2) * 3, y, 2, 1); // voegen
  }
  // de kap
  rect(ctx, 'k', mx - 4, top, 9, 1);
  rect(ctx, 'k', mx - 5, top + 1, 11, 3);
  rect(ctx, '#3a2c22', mx - 4, top + 1, 9, 3);
  rect(ctx, '#57432f', mx - 3, top + 1, 3, 1);
  // raampje boven en deur onder
  rect(ctx, 'k', mx - 1, top + 9, 3, 4);
  rect(ctx, 'w', mx, top + 10, 1, 2);
  rect(ctx, 'k', mx - 2, voet - 5, 5, 6);
  rect(ctx, 'f', mx - 1, voet - 4, 3, 5);
  rect(ctx, 'y', mx + 1, voet - 2, 1, 1);
  // de stelling halverwege, met paaltjes eronder
  const sy = top + 18;
  rect(ctx, 'k', mx - 10, sy - 1, 21, 3);
  rect(ctx, 'f', mx - 9, sy, 19, 1);
  for (const dx of [-9, -5, 5, 9]) rect(ctx, '#4b3b2c', mx + dx, sy + 2, 1, voet - sy - 2);
  return [mx, top + 2];
}
// Vier wieken met een hekwerk van latjes, om de as (ax, ay) gedraaid over `hoek`.
function molenWieken(ctx, ax, ay, hoek) {
  const plek = new Map(); // 'x,y' -> kleur, zodat latjes en zeil netjes over elkaar liggen
  const zet = (x, y, kleur, voorrang) => {
    const k = `${Math.round(x)},${Math.round(y)}`;
    if (!plek.has(k) || voorrang) plek.set(k, kleur);
  };
  for (let w = 0; w < 4; w++) {
    const a = hoek + (w * Math.PI) / 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    for (let r = 1; r <= WIEK; r += 0.5) {
      zet(ax + c * r, ay + s * r, '#3a2c22', true); // de roe
      if (r < 4) continue;
      for (let d = 1; d <= 4; d += 0.5) {
        // het hekwerk ligt aan één kant van de roe (zo zie je dat hij draait)
        const rand = d >= 3.5 || r >= WIEK - 0.5 || Math.round(r) % 3 === 0;
        zet(ax + c * r - s * d, ay + s * r + c * d, rand ? '#e9dcc0' : '#fbf6ea');
      }
    }
  }
  for (const [k, kleur] of plek) {
    const [x, y] = k.split(',').map(Number);
    rect(ctx, kleur, x, y, 1, 1);
  }
  rect(ctx, 'k', ax - 1, ay - 1, 3, 3);
  rect(ctx, 'F', ax, ay, 1, 1);
}

// Rookwolkjes uit de uitlaat van de trekker (x, y = bovenkant van de uitlaat). De eerste puf is zwart (oude motor),
// daarna grijs; elk wolkje stijgt op, waait een beetje naar rechts, wordt groter en lost op.
export const ROOK_MS = 2400;
const PUF_ELKE = 130;
const PUF_DUUR = 1100;
function rook(ctx, x, y, ms) {
  for (let i = 0; i * PUF_ELKE < ROOK_MS - PUF_DUUR; i++) {
    const leeft = ms - i * PUF_ELKE;
    if (leeft < 0 || leeft > PUF_DUUR) continue;
    const p = leeft / PUF_DUUR;
    if (p > 0.8 && (i + Math.floor(leeft / 60)) % 2) continue; // flikkert weg
    const r = 1.2 + p * 2.8; // groeit van een klein pufje tot een flinke wolk
    const cx = x + 1 + p * (6 + (i % 3) * 3) + Math.sin(i * 2.1 + p * 5);
    const cy = y - 1 - p * 15;
    const zwart = i < 3; // de eerste pufjes zijn zwart: koude oude motor
    const kleur = zwart ? (p < 0.5 ? '#3a3436' : '#5e5a58') : p < 0.4 ? '#a9a9b0' : p < 0.7 ? '#c8c8cc' : '#e4e4e8';
    // een rond wolkje van pixels, met een lichter randje linksboven
    for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++)
      for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const rand = (dx - 1) * (dx - 1) + (dy - 1) * (dy - 1) > r * r;
        ctx.fillStyle = rand && !zwart ? '#f4f4f8' : kleur;
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
      }
  }
}

// ---------- Tikken op de dieren (hoofdscherm) ----------
// tekenBoerderij onthoudt waar de dieren staan (in doekpixels), zodat een tik erop te vinden is.
const dieren = [];
let dyTek = 0;
const VLUCHT_MS = 650;
export const HAAN_KRAAI_MS = 1600;
const kipStaat = [0, 1, 2].map(() => ({ x: 0, vlucht: null })); // x = hoeveel ze opzij gevlogen is
let haanKraaitTot = 0;
// Een kat die geaaid wordt gaat even spinnen: oogjes dicht, trillen en hartjes.
export const SPIN_MS = 2400;
const spintVan = { dexter: -Infinity, willem: -Infinity };
const spint = (kat, nu = performance.now()) => nu - spintVan[kat] < SPIN_MS;
// Een geitje waar je op tikt valt je vinger aan: 3 keer achteruit, aanloopje en BOK, met een sterretje waar je vinger zit.
export const BOK_MS = 3 * 560 + 400;
const geitStaat = [0, 1].map(() => ({ aanval: null })); // aanval = { start, kant, vx, vy }
const bokt = (g, nu = performance.now()) => g.aanval && nu - g.aanval.start < BOK_MS;

/** Of er nu een kip vliegt, de haan kraait of een kat spint: dan moet het doek vaker opnieuw getekend worden. */
export const dierBeweegt = () =>
  kipStaat.some((k) => k.vlucht) || performance.now() < haanKraaitTot || spint('dexter') || spint('willem') || boomBeweegt() ||
  performance.now() - trekkerTik < ROOK_MS || molenDraaitSnel() || gymBezig() || koeBeweegt() || (koeDaar && koeLoopt(performance.now())) || geitStaat.some((g) => bokt(g)) || !!jacht || boerBeweegt() || vogelVliegt() || molBezig(mol) ||
  (!!ufo && ufo.fase !== 'reis');

// Na een tik schudt de boom even, en de geplukte appels vallen naar beneden.
const SCHUD_MS = 500;
const VAL_MS = 700;
const boom = { tik: -Infinity, vallen: 0 };
let trekkerTik = -Infinity;
const boomBeweegt = (nu = performance.now()) => nu - boom.tik < Math.max(SCHUD_MS, VAL_MS);
// Lichtblauw wolkje (altijd even groot) met witte melkdruppels: één grote bij 1 fles,
// bij 2 of 3 flessen kleinere druppels dicht bij elkaar. Midden = mx, bovenkant = y.
const DRUPPEL = ['..w..', '..w..', '.www.', 'wwwww', 'wwwws', '.wss.'];
const DRUPPELTJE = ['.w.', 'www', 'wws', '.s.'];
const DRUPPEL_PLEK = { 1: [[1, 1, DRUPPEL]], 2: [[0, 2, DRUPPELTJE], [4, 2, DRUPPELTJE]], 3: [[2, 0, DRUPPELTJE], [0, 4, DRUPPELTJE], [4, 4, DRUPPELTJE]] };
function melkWolk(ctx, mx, y, n) {
  const x = mx - 4;
  rect(ctx, 'k', x + 1, y, 7, 1);
  rect(ctx, 'k', x + 1, y + 9, 7, 1);
  rect(ctx, 'k', x, y + 1, 1, 8);
  rect(ctx, 'k', x + 8, y + 1, 1, 8);
  rect(ctx, 'j', x + 1, y + 1, 7, 8);
  rect(ctx, 'j', mx, y + 9, 1, 1); // puntje naar de koe
  rect(ctx, 'k', mx, y + 10, 1, 1);
  for (const [dx, dy, vorm] of DRUPPEL_PLEK[Math.min(3, n)] ?? [])
    vorm.forEach((rij, ry) => [...rij].forEach((c, rx) => c !== '.' && rect(ctx, c, x + 1 + dx + rx, y + 1 + dy + ry, 1, 1)));
}

// De koe doet steeds hetzelfde rondje van 30 s: staan, grazen, een stukje naar rechts lopen, grazen, terug lopen.
// Geeft { dx (pixels opzij), plaatje, spiegel (kijkt naar links) }.
const KOE_LOOP = 8; // zo ver loopt ze heen en weer
function koeHouding(nu) {
  const s = (nu / 1000) % 30;
  const stap = (van, tot) => Math.round(((s - van) / (tot - van)) * KOE_LOOP);
  const loop = Math.floor(nu / 250) % 2 ? 'koeLoop' : 'koe';
  if (s < 6) return { dx: 0, plaatje: 'koe', spiegel: false };
  if (s < 12) return { dx: 0, plaatje: 'koeGraas', spiegel: false };
  if (s < 15) return { dx: stap(12, 15), plaatje: loop, spiegel: false };
  if (s < 21) return { dx: KOE_LOOP, plaatje: s < 17 ? 'koe' : 'koeGraas', spiegel: false };
  if (s < 24) return { dx: KOE_LOOP - stap(21, 24), plaatje: loop, spiegel: true };
  return { dx: 0, plaatje: s < 27 ? 'koe' : 'koeGraas', spiegel: true };
}
const koeLoopt = (nu) => {
  const s = (nu / 1000) % 30;
  return (s >= 12 && s < 15) || (s >= 21 && s < 24);
};
let koeDaar = false; // staat er een koe op de boerderij (gezet door tekenBoerderij)
// Na een tik op de koe zwiept ze even met haar staart.
export const KOE_TIK_MS = 900;
const koe = { tik: -Infinity, job: -Infinity };
const koeBeweegt = (nu = performance.now()) => nu - koe.tik < KOE_TIK_MS || jobBezig(nu);
// Tik je op de zieke koe, dan komt Job aanlopen (JOB_IN), zorgt voor haar (JOB_ZORG) en loopt weer weg (JOB_UIT).
// Halverwege het zorgen (JOB_BETER) staat ze weer op.
export const JOB_IN = 1400;
const JOB_ZORG = 2200;
const JOB_UIT = 1400;
const JOB_BETER = JOB_IN + 1300;
export const JOB_MS = JOB_IN + JOB_ZORG + JOB_UIT;
const JOB_AFSTAND = 46; // zo ver rechts van de koe komt hij vandaan
const jobBezig = (nu = performance.now()) => nu - koe.job < JOB_MS;

// Job naast de koe (kx = links van de koe): aanlopen van rechts, zorgen, weer teruglopen.
function tekenJob(ctx, kx, ky, nu) {
  const p = nu - koe.job;
  if (p < 0 || p >= JOB_MS) return;
  const plek = kx + 19; // hier staat hij bij de kop van de koe
  const jy = ky + 13 - 20;
  const stap = Math.floor(p / 180) % 2 ? 'jobLoop' : 'job';
  if (p < JOB_IN) {
    const x = plek + Math.round(JOB_AFSTAND * (1 - p / JOB_IN));
    teken(ctx, boerderijPlaatje(stap), x, jy, true);
  } else if (p < JOB_IN + JOB_ZORG) {
    const z = p - JOB_IN;
    teken(ctx, boerderijPlaatje('tas'), plek + 10, ky + 7);
    // hij aait haar: arm een pixeltje op en neer
    teken(ctx, boerderijPlaatje('jobZorg'), plek - 2, jy + (Math.floor(z / 220) % 2), true);
    hartjes(ctx, kx + 13, ky + 2, z);
  } else {
    const x = plek + Math.round(JOB_AFSTAND * ((p - JOB_IN - JOB_ZORG) / JOB_UIT));
    teken(ctx, boerderijPlaatje(stap), x, jy, false);
  }
}

// Wolkje met een rood kruisje boven de zieke koe: tik maar, dan komt er hulp.
function ziekWolk(ctx, mx, y) {
  const x = mx - 4;
  rect(ctx, 'k', x + 1, y, 7, 1);
  rect(ctx, 'k', x + 1, y + 9, 7, 1);
  rect(ctx, 'k', x, y + 1, 1, 8);
  rect(ctx, 'k', x + 8, y + 1, 1, 8);
  rect(ctx, 'w', x + 1, y + 1, 7, 8);
  rect(ctx, 'r', x + 3, y + 2, 3, 6);
  rect(ctx, 'r', x + 1, y + 4, 7, 2);
  rect(ctx, 'w', mx, y + 9, 1, 1); // puntje naar de koe
  rect(ctx, 'k', mx, y + 10, 1, 1);
}

/**
 * Tik op (x, y) in doekpixels. Raakt hij een kip, dan fladdert die 9-15 pixels naar links of rechts
 * (binnen het erf en het zichtbare stuk, zicht = breedte in beeld); de haan gaat kraaien, een kat spinnen.
 * Geeft het geraakte dier terug ({ soort, x, y, b, h }) of null.
 */
export function tikDier(x, y, zicht = Infinity) {
  // het ruimteschip van de aliens: op tijd tikken en de kip is gered
  if (tikUfo(x, y - dyTek)) return { soort: 'ufo', x: ufo.x - 8, y: ufo.y + dyTek, b: 17, h: 7 };
  // Boer Maarten loopt vooraan langs: tik = hij zwaait
  const bo = boer?.plek;
  if (bo && x > bo.x - 7 && x < bo.x + 7 && y - dyTek > bo.y - MAARTEN_HOOG - 1 && y - dyTek < bo.y + 1) {
    const nu = performance.now();
    Object.assign(boer, { fase: 'zwaai', van: nu, tot: nu + BOER_ZWAAI_MS, hoi: true });
    return { soort: 'boer', x: bo.x - 5, y: bo.y - MAARTEN_HOOG + dyTek, b: 11, h: MAARTEN_HOOG };
  }
  // de mol eerst: die zit vooraan in het gras
  if (molBezig(mol) && mol.plek && tikMol(mol, x, y - dyTek)) {
    return { soort: 'mol', x: mol.plek.x - 3, y: mol.plek.y - 7 + dyTek, b: 7, h: 7 };
  }
  const marge = 3; // een vinger is groter dan een kip
  let beste = null;
  let afstand = Infinity;
  for (const d of dieren) {
    if (d.soort === 'gym') continue; // de sportschool is groot: eerst kijken of er een dier (of vogel) geraakt is
    if (x < d.x - marge || x > d.x + d.b + marge || y < d.y - marge || y > d.y + d.h + marge) continue;
    const a = Math.hypot(x - (d.x + d.b / 2), y - (d.y + d.h / 2));
    if (a < afstand) [beste, afstand] = [d, a];
  }
  if (!beste) {
    const g = dieren.find((d) => d.soort === 'gym' && x >= d.x && x <= d.x + d.b && y >= d.y && y <= d.y + d.h);
    if (!g) return null;
    gymTik = performance.now();
    return g;
  }
  if (beste.soort === 'haan') {
    haanKraaitTot = performance.now() + HAAN_KRAAI_MS;
    return beste;
  }
  if (beste.soort === 'kat') {
    spintVan[beste.kat] = performance.now();
    return beste;
  }
  if (beste.soort === 'geit') {
    // ze draait naar de kant van je vinger en gaat er vol op af (nog een tik tijdens het bokken = gewoon doorgaan)
    const g = geitStaat[beste.i];
    if (!bokt(g)) {
      const kant = x < beste.x + beste.b / 2 ? -1 : 1;
      g.aanval = { start: performance.now(), kant, vx: x, vy: y - dyTek };
    }
    return beste;
  }
  if (beste.soort === 'vogel') {
    tikVogel(beste, x);
    return beste;
  }
  if (beste.soort === 'trekker') {
    trekkerTik = performance.now();
    return beste;
  }
  if (beste.soort === 'molen') {
    molen.tik = performance.now();
    return beste;
  }
  if (beste.soort === 'koe') {
    // ziek? Dan komt Job (één keer; nog een tik terwijl hij bezig is doet niks)
    if (jobBezig()) return { ...beste, job: 'bezig' };
    if (koeZiek()) {
      koe.job = performance.now();
      genees();
      return { ...beste, job: 'komt', jx: beste.x + 19, jy: beste.y + 13 - 20 };
    }
    const n = pakMelk();
    koe.tik = performance.now();
    return { ...beste, melk: n, wacht: secondenTotMelk() };
  }
  if (beste.soort === 'boom') {
    const voor = appelsAanBoom();
    const n = plukAppels();
    boom.tik = performance.now();
    boom.vallen = voor; // deze plekjes vallen
    return { ...beste, appels: n, wacht: minutenTotAppel() };
  }
  const k = kipStaat[beste.i];
  if (k.vlucht) return beste;
  // Ze scharrelt 3 pixels heen en weer om haar basis; houd basis + x binnen [links, rechts].
  const links = dieren.erf[0] + 3 - beste.basis;
  const rechts = Math.min(dieren.erf[1], zicht - 9) - 3 - beste.basis;
  const stap = 9 + Math.floor(Math.random() * 7);
  let kant = Math.random() < 0.5 ? -1 : 1;
  if (k.x + kant * stap < links || k.x + kant * stap > rechts) kant = -kant;
  const naar = Math.max(links, Math.min(rechts, k.x + kant * stap));
  if (naar === k.x) return beste;
  k.vlucht = { start: performance.now(), naar };
  return beste;
}

/** Waar het huis begint (linkerkant van de muren; het dak steekt er 7 pixels links en rechts overheen).
 * Tot 250 breed (telefoon) staat het huis links; daarboven schuift het een beetje mee naar het midden. */
export function huisX(W) {
  return 12 + Math.round(Math.max(0, W - 250) * 0.15);
}

/**
 * Tekent de hele boerderij. W = breedte in pixels (minstens ~130), t = tik (telt op, ongeveer 4 per seconde),
 * b = Set met unlocks (zie bezit()). De lucht zelf tekent tekenLucht() op een laag erachter.
 */
export function tekenBoerderij(ctx, W, t, b = bezit(), H = HOOGTE, onder = 0) {
  ctx.imageSmoothingEnabled = false;
  // Is het doek hoger dan de tekening (schermvullend), dan komt er lucht boven en gras onder bij.
  // `onder` = rijen die onderin onder het menu verdwijnen; daar staat alleen gras.
  // De lucht (en de wolkjes) staan op een eigen laag erachter: hier blijft alles boven het gras doorzichtig.
  const dy = luchtBoven(H, onder);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  // extra gras onder de tekening, met sprietjes en bloemetjes
  if (H > dy + HOOGTE) {
    rect(ctx, 'g', 0, dy + HOOGTE, W, H);
    const r = rnd(5);
    for (let i = 0; i < (W * (H - dy - HOOGTE)) / 20; i++) {
      const x = Math.floor(r() * W);
      const y = dy + HOOGTE + Math.floor(r() * (H - dy - HOOGTE));
      rect(ctx, r() < 0.08 ? ['w', 'y', 'p'][i % 3] : 'G', x, y, 1, 1);
    }
  }
  // komen de aliens, dan kleurt de lucht een beetje paars met twinkelende sterretjes (de lucht zelf ligt erachter)
  const nuL = performance.now();
  tekenAlienLucht(ctx, ufoLucht(nuL), 0, 0, W, dy + GRAS_Y - 1, nuL / 1000);
  ctx.translate(0, dy);
  dyTek = dy;
  gras(ctx, W);

  const extra = Math.max(0, W - 130);
  const hx = huisX(W);
  const rechts = hx + HUIS.b + 6; // begin van het erf rechts van het huis
  // de oude trekker staat altijd achter het hek, helemaal rechts (zo blijft hij uit de buurt van huis en dieren)
  // na een tik pruttelt hij even: hij schudt en er komen rookwolkjes uit de uitlaat (zie tikDier)
  const trekker = boerderijPlaatje('trekker');
  const tx = W - trekker.width - 3;
  const ty = GRAS_Y + 3 - trekker.height;
  const hokX = rechts + 4 + Math.round(extra * 0.1);
  const weiX = W - 36 - Math.round(extra * 0.05);
  const bx = Math.round((hokX + 22 + weiX) / 2) - Math.floor(BOOM_B / 2);
  // bomen en struiken achter alles, op de lege stukken van de horizon
  // de windmolen staat achter het hek, midden tussen de appelboom (ook als die er nog niet is) en de trekker
  const mx = Math.round((bx + BOOM_B + tx) / 2);
  const bezet = [[hx - 9, hx + HUIS.b + 9], [tx - 2, W + 9], [mx - 11, mx + 11]];
  if (b.has('kippen') || b.has('haan')) bezet.push([hokX - 3, hokX + 24]);
  if (b.has('appelboom')) bezet.push([bx - 3, bx + BOOM_B + 3]);
  achtergrondGroen(ctx, W, bezet);
  const [ax, ay] = molenRomp(ctx, mx, GRAS_Y);
  molenWieken(ctx, ax, ay, molenHoek(performance.now()));
  const tuf = performance.now() - trekkerTik;
  const schok = tuf < ROOK_MS - 600 && Math.floor(tuf / 70) % 2 ? -1 : 0; // motor sputtert
  teken(ctx, trekker, tx, ty + schok);
  if (tuf < ROOK_MS) rook(ctx, tx + 5, ty + schok, tuf);
  hek(ctx, rechts, W);
  huis(ctx, hx, b, t);

  // pad van de deur naar beneden
  // (tot onderaan het doek, ook door de extra diepe tuin)
  const padLang = Math.max(HOOGTE, H - dy) - GRAS_Y;
  rect(ctx, '#e4a672', hx + 20, GRAS_Y + 1, 10, padLang);
  rect(ctx, '#c98b59', hx + 20, GRAS_Y + 1, 1, padLang);
  rect(ctx, '#c98b59', hx + 29, GRAS_Y + 1, 1, padLang);

  if (b.has('kippen') || b.has('haan')) kippenhok(ctx, hokX);

  const nu = performance.now();
  dieren.length = 0;
  dieren.push({ soort: 'trekker', x: tx, y: ty + dyTek, b: trekker.width, h: trekker.height - 2 });
  // tikken op de romp of de wieken (de hele cirkel van de wieken telt mee)
  // de sportschool op zolder: tik erin en de gewichten gaan bewegen (alleen het rechthoekige stuk binnen de kap)
  if (b.has('gym')) {
    const [zt, zb] = huisMaten().zolder;
    dieren.push({ soort: 'gym', x: hx + 6, y: zt + 4 + dyTek, b: HUIS.b - 12, h: zb - zt - 4 });
  }
  dieren.push({ soort: 'molen', x: mx - 10, y: ay - WIEK + dyTek, b: 21, h: GRAS_Y - ay + WIEK });
  // geitjes rechtsonder, los in het gras (geen hekje)
  if (b.has('geitjes')) {
    const g = boerderijPlaatje('geit');
    const sprong = boerderijPlaatje('geitSpring');
    const springt = t % 14 < 3;
    const wandel = Math.round(Math.sin(t / 9) * 2);
    // [x, y, spiegel] van de twee geitjes als ze gewoon rondhuppelen
    const rust = [
      [weiX + 18, GRAS_Y + 5 - (springt ? (t % 14 === 1 ? 4 : 2) : 0), false, springt ? sprong : g],
      [weiX + 6 + wandel, GRAS_Y + 14, true, g],
    ];
    rust.forEach(([x, y, spiegel, pl], i) => {
      const st = geitStaat[i];
      if (bokt(st, nu)) [x, y, spiegel, pl] = bokGeit(ctx, x, y, st.aanval, nu);
      teken(ctx, pl, x, y, spiegel);
      dieren.push({ soort: 'geit', i, x: Math.round(x), y: Math.round(y) + dyTek, b: 12, h: 9 });
      if (bokt(st, nu)) bokSter(ctx, st.aanval, nu);
    });
  }

  // kippen scharrelen voor het hok; na een tik fladderen ze een stukje opzij (zie tikDier)
  dieren.erf = [rechts + 1, b.has('geitjes') ? weiX - 9 : W - 9];

  // de appelboom tussen het kippenhok en de wei, achter de kippen
  if (b.has('appelboom')) {
    const by = GRAS_Y + 4 - BOOM_H;
    const sinds = nu - boom.tik;
    const schud = sinds < SCHUD_MS ? [1, 0, -1, 0][Math.floor(sinds / 60) % 4] : 0;
    appelboom(ctx, bx, by, sinds < VAL_MS ? 0 : appelsAanBoom(), schud);
    if (sinds < VAL_MS) {
      // de geplukte appels vallen naar het gras en verdwijnen daar
      const p = sinds / VAL_MS;
      APPEL_PLEK.slice(0, boom.vallen).forEach(([dx, dy], i) => {
        const val = Math.min(1, p * (1.2 + i * 0.12)) ** 2;
        const y0 = by + dy;
        appeltje(ctx, bx + dx, y0 + (GRAS_Y + 2 + (i % 3) - y0) * val);
      });
    }
    dieren.push({ soort: 'boom', x: bx, y: by + dyTek, b: BOOM_B, h: BOOM_H });
  }

  // kippen scharrelen voor het hok; na een tik fladderen ze een stukje opzij (zie tikDier)
  if (b.has('kippen')) {
    const kip = boerderijPlaatje('kip');
    const pik = boerderijPlaatje('kipPik');
    [[0, 0], [8, 7], [15, 2]].forEach(([dx, dy], i) => {
      const k = kipStaat[i];
      kipPlekken[i] = null;
      const fase = (t + i * 5) % 16;
      const loop = Math.round(Math.sin((t + i * 13) / 7) * 3);
      let x = hokX + dx + loop + k.x;
      let y = GRAS_Y + 2 + dy;
      let plaatje = fase < 4 ? pik : kip;
      let spiegel = Math.cos((t + i * 13) / 7) < 0;
      if (k.vlucht) {
        const v = k.vlucht;
        const p = Math.min(1, (nu - v.start) / VLUCHT_MS);
        x += (v.naar - k.x) * p;
        y -= Math.sin(p * Math.PI) * 7; // boogje door de lucht
        plaatje = boerderijPlaatje(Math.floor((nu - v.start) / 90) % 2 ? 'kipVliegNeer' : 'kipVliegOp');
        spiegel = v.naar < k.x;
        if (p >= 1) {
          k.x = v.naar;
          k.vlucht = null;
        }
      }
      // bij de aliens? Dan tekent tekenUfo haar (in de lichtbundel, of ze is even weg)
      if (ufo?.i === i && ufoHeeftKip()) {
        ufo.kx ??= Math.round(x);
        ufo.ky ??= Math.round(y);
        ufo.spiegel ??= spiegel;
        return;
      }
      kipPlekken[i] = { x: Math.round(x), y: Math.round(y) };
      teken(ctx, plaatje, x, y, spiegel);
      dieren.push({ soort: 'kip', i, x: Math.round(x), y: Math.round(y) + dyTek, b: 8, h: 8, basis: hokX + dx + loop });
    });
  } else kipPlekken.fill(null);

  // de koe in het gras onder de appelboom; tik erop om de melk te pakken (zie pakMelk)
  koeDaar = b.has('koe');
  if (koeDaar) {
    const jp = nu - koe.job;
    // ziek: ze ligt stil in het gras. Komt Job, dan staat ze halverwege het zorgen weer op.
    const ligt = jobBezig(nu) ? jp < JOB_BETER : koeZiek();
    const { dx, plaatje: houding, spiegel } = ligt || jobBezig(nu) ? { dx: 0, plaatje: 'koe', spiegel: false } : koeHouding(nu);
    const kx = bx + 2 + dx;
    const ky = GRAS_Y + 12;
    // x van iets op de koe (dx vanaf links, breedte w), ook als ze de andere kant op kijkt
    const op = (x, w = 1) => (spiegel ? kx + 20 - x - w : kx + x);
    const sinds = nu - koe.tik;
    const zwiep = sinds < KOE_TIK_MS ? Math.floor(sinds / 150) % 2 === 0 : t % 18 < 2;
    if (ligt) {
      teken(ctx, boerderijPlaatje('koeZiek'), kx, ky);
      // zolang Job nog niet bij haar is: wolkje met een rood kruisje
      if (!(jp >= 0 && jp < JOB_MS)) ziekWolk(ctx, kx + 17, ky - 6 - (Math.floor(nu / 600) % 2));
    } else teken(ctx, boerderijPlaatje(houding === 'koe' && zwiep ? 'koeStaart' : houding), kx, ky, spiegel);
    // staat er melk klaar? Dan een volle uier en een wolkje met een druppel per fles dat boven haar kop op en neer dobbert
    if (!ligt && !jobBezig(nu) && sinds >= KOE_TIK_MS && melkBijKoe() > 0) {
      rect(ctx, 'p', op(7, 5), ky + 10, 5, 1);
      rect(ctx, 'p', op(8, 3), ky + 11, 3, 1);
      rect(ctx, '#d9417f', op(9), ky + 12, 1, 1);
      melkWolk(ctx, spiegel ? kx + 3 : kx + 17, ky - 10 - (Math.floor(nu / 400) % 2), melkBijKoe());
    }
    tekenJob(ctx, kx, ky, nu);
    dieren.push({ soort: 'koe', x: kx, y: ky + dyTek, b: 20, h: 13 });
  }


  // de haan op het dak van het hok, kraait af en toe (en altijd even na een tik)
  if (b.has('haan')) {
    const kraait = t % 24 < 4 || nu < haanKraaitTot;
    teken(ctx, boerderijPlaatje(kraait ? 'haanKraai' : 'haan'), hokX + 4, GRAS_Y - 14 - 10);
    dieren.push({ soort: 'haan', x: hokX + 4, y: GRAS_Y - 24 + dyTek, b: 10, h: 11 });
    if (kraait) {
      rect(ctx, 'k', hokX + 16, GRAS_Y - 30 - (t % 2), 1, 3);
      rect(ctx, 'k', hokX + 15, GRAS_Y - 28 - (t % 2), 2, 1);
    }
  }

  // Dexter zit naast het pad, Willem (met halo) ligt binnen te chillen in zijn mandje in de keuken
  // Na een tik spinnen ze even (zie tikDier).
  if (b.has('dexter')) {
    const x = hx + 32;
    const y = GRAS_Y + 8;
    dexterPlek = [x, y];
    if (jacht) {
      // er rent een muisje langs: Dexter gaat erachteraan (en is dan even niet te aaien)
      if (!muisjacht(ctx, x, y, nu)) jacht = null;
    } else if (spint('dexter', nu)) {
      teken(ctx, katPlaatje('cyperse', 'spin'), x + tril(nu), y);
      hartjes(ctx, x + 8, y + 2, nu - spintVan.dexter);
    } else {
      const houding = t % 20 < 10 ? 'zit' : t % 2 ? 'graaf1' : 'graaf2';
      teken(ctx, katPlaatje('cyperse', houding), x, y);
    }
    if (!jacht) dieren.push({ soort: 'kat', kat: 'dexter', x, y: y + 2 + dyTek, b: 12, h: 8 });
  } else {
    dexterPlek = null;
    jacht = null;
  }
  if (b.has('willem')) {
    willemInHuis(ctx, hx, t, nu);
    dieren.push({ soort: 'kat', kat: 'willem', x: hx + 30, y: HUIS.beneden[1] - 10 + dyTek, b: 14, h: 10 });
  }

  // af en toe landt er een vogeltje op het dak (zie tekenVogels); tik erop en hij vliegt weg
  tekenVogels(ctx, hx, nu);
  // heel soms komen er aliens een kip halen (zie startAliens)
  tekenUfo(ctx, nu);

  // Boer Maarten wandelt af en toe vooraan langs (zie startBoer)
  const boerOnder = Math.max(GRAS_Y + 18, Math.min(GRAS_Y + 40, H - dy - onder - 1));
  tekenBoer(ctx, W, Math.min(GRAS_Y + 18, boerOnder), boerOnder, nu);

  // de mol, vooraan in het gras (zie startMol)
  molGras = { links: hx + 18, rechts: hx + 32, boven: GRAS_Y + 24, onder: Math.max(GRAS_Y + 24, H - dy - onder - 2) };
  werkMolBij(mol, Math.min(0.05, (nu - molVorige) / 1000));
  molVorige = nu;
  tekenMol(ctx, mol);
}

// ---------- De aliens ----------
// Heel soms (src/boerderij.js zegt wanneer) kleurt de lucht paars en zweeft er een ruimteschipje boven een van de kippen.
// Een groene lichtbundel trekt haar langzaam omhoog. Tik op tijd op het schip, dan schrikt het alientje, vliegt het
// weg en valt de kip fladderend terug. Te laat? Dan gaat ze mee op ruimtereis, maar na een poosje brengen de aliens
// haar netjes terug: ze zakt in de lichtbundel weer op het gras. Je raakt nooit een kip kwijt.
// Hetzelfde schip en dezelfde lucht als in het spel (spel/spel-aliens.js). Testen: /?aliens=1 samen met ?boerderij=alles.
const ALIENS_TEST = new URLSearchParams(location.search).get('aliens') === '1';
const UFO_MS = { kom: 1600, trek: 9000, weg: 2500, reis: ALIENS_TEST ? 6000 : 45000, breng: 3500, val: 900 };
let ufo = null; // { fase, start, i, van, kx, ky, ... }
const kipPlekken = [null, null, null]; // waar de kippen nu staan (in doekpixels, zonder dyTek), voor startAliens
const zet = (fase, extra = {}) => Object.assign(ufo, { fase, start: performance.now(), ...extra });
// Of de kip nu bij de aliens is (in de bundel, in het schip of terugvallend). Anders scharrelt ze gewoon.
const ufoHeeftKip = () => ufo && !(ufo.fase === 'gered' && ufo.geland) && ufo.fase !== 'tot ziens';

/**
 * Laat de aliens nu een kip halen die in beeld staat (zichtLinks tot zichtRechts, in doekpixels).
 * vrij(x, y) zegt of dat punt van het doek te zien is (niet onder een menukaart): de kip en het schip moeten te zien zijn.
 */
export function startAliens(zichtLinks, zichtRechts, vrij = () => true) {
  if (ufo) return false;
  const tezien = (p) => [[4, 4], [-4, -38], [12, -38], [4, -34]].every(([dx, dy]) => vrij(p.x + dx, p.y + dy + dyTek));
  const kandidaten = kipPlekken.map((p, i) => p && !kipStaat[i].vlucht && p.x > zichtLinks + 10 && p.x < zichtRechts - 18 && tezien(p) ? i : -1).filter((i) => i >= 0);
  if (!kandidaten.length) return false;
  ufo = { i: kandidaten[Math.floor(Math.random() * kandidaten.length)], van: Math.random() < 0.5 ? -1 : 1 };
  zet('kom');
  return true;
}

// Hoe paars de lucht is (0 tot 1): erbij als het schip komt, weer weg als het vertrekt.
function ufoLucht(nu) {
  if (!ufo) return 0;
  const el = nu - ufo.start;
  if (ufo.fase === 'kom' || ufo.fase === 'terugKom') return Math.min(1, el / 1500);
  if (ufo.fase === 'trek' || ufo.fase === 'breng') return 1;
  if (ufo.fase === 'reis') return 0;
  return Math.max(0, 1 - el / 1500);
}

// Tik op het schip, alleen zolang de kip nog te redden is.
function tikUfo(x, y) {
  if (!ufo || (ufo.fase !== 'kom' && ufo.fase !== 'trek') || ufo.x === undefined) return false;
  if (Math.hypot(x - ufo.x, (y - (ufo.y + 4)) * 0.8) > 13) return false;
  zet('gered', { x0: ufo.x, y0: ufo.y, valVan: ufo.kipY ?? ufo.ky, geland: false });
  return true;
}

function tekenUfo(ctx, nu) {
  if (!ufo || ufo.kx === undefined) return;
  const u = ufo;
  const el = nu - u.start;
  const tijd = nu / 1000;
  const hx = u.kx + 4; // midden van het schip, boven de kip
  const hy = u.ky - 42; // bovenkant van het schip, hoog in de lucht
  const kipBoven = hy + 7 + 7; // haar pootjes net onder het schip
  const kip = (y, vliegt) => {
    const naam = vliegt ? (Math.floor(nu / 90) % 2 ? 'kipVliegNeer' : 'kipVliegOp') : 'kip';
    teken(ctx, boerderijPlaatje(naam), u.kx + (vliegt ? Math.round(Math.sin(nu / 300)) : 0), y, u.spiegel);
  };
  // aankomen (ook als ze haar terugbrengen): van schuin boven buiten beeld, afremmend
  const aankomst = () => {
    const p = Math.min(1, el / UFO_MS.kom);
    const e = 1 - (1 - p) ** 3;
    u.x = hx + u.van * 90 * (1 - e);
    u.y = hy - 45 * (1 - e);
    return p >= 1;
  };
  // wegvliegen: steeds sneller, schuin omhoog
  const vertrek = () => {
    const s = el / 1000;
    u.x = u.x0 + u.van * -1 * (12 * s + 40 * s * s);
    u.y = u.y0 - (6 * s + 35 * s * s);
  };
  const schip = (fase) => tekenSchip(ctx, Math.round(u.x), Math.round(u.y), tijd, { fase, t: el / 1000 });

  if (u.fase === 'kom') {
    const klaar = aankomst();
    kip(u.ky, false);
    schip('kom');
    if (klaar) zet('trek');
    return;
  }
  if (u.fase === 'trek') {
    const p = Math.min(1, el / UFO_MS.trek);
    u.x = hx;
    u.y = hy + Math.round(Math.sin(el / 400));
    u.kipY = u.ky + (kipBoven - u.ky) * p ** 1.6; // eerst heel langzaam, dan steeds een beetje sneller
    tekenBundel(ctx, u.x, u.y, u.ky + 9, tijd, Math.min(1, el / 300));
    kip(u.kipY, true);
    schip('trek');
    if (p >= 1) zet('weg', { x0: u.x, y0: u.y });
    return;
  }
  if (u.fase === 'weg') {
    // te laat: ze vliegen weg met de kip erin
    vertrek();
    schip('weg');
    if (el > UFO_MS.weg) zet('reis');
    return;
  }
  if (u.fase === 'reis') {
    if (el > UFO_MS.reis) zet('terugKom');
    return;
  }
  if (u.fase === 'terugKom') {
    const klaar = aankomst();
    schip('kom');
    if (klaar) zet('breng');
    return;
  }
  if (u.fase === 'breng') {
    // de kip zakt in de lichtbundel terug op het gras
    const p = Math.min(1, el / UFO_MS.breng);
    u.x = hx;
    u.y = hy + Math.round(Math.sin(el / 400));
    tekenBundel(ctx, u.x, u.y, u.ky + 9, tijd);
    kip(kipBoven + (u.ky - kipBoven) * (1 - (1 - p) ** 2), true);
    schip('trek');
    if (p >= 1) zet('tot ziens', { x0: u.x, y0: u.y });
    return;
  }
  // gered of tot ziens: het schip vertrekt; bij gered valt de kip nog even fladderend terug
  if (u.fase === 'gered' && !u.geland) {
    const p = Math.min(1, el / UFO_MS.val);
    const y = u.valVan + (u.ky - u.valVan) * p * p;
    kip(y, p < 1);
    if (p >= 1) u.geland = true;
  }
  vertrek();
  schip(u.fase);
  if (el > UFO_MS.weg && (u.fase !== 'gered' || u.geland)) ufo = null;
}

// ---------- Boer Maarten ----------
// Boer Maarten woont op de boerderij: hij is er altijd en wandelt rustig rond door het gras vooraan, over de hele
// breedte van de boerderij (op de telefoon dus ook in het stuk waar je naartoe moet vegen). Hij loopt naar een plekje,
// blijft even staan, kijkt rond of zwaait (met een hartje), en loopt weer verder. Tik op hem en hij zwaait terug.
// Hetzelfde poppetje als in het spel (spel/spel-maarten.js). Het levert niets op.
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches; // dan blijft hij gewoon staan
const BOER_V = 0.012; // pixels per ms: een rustig wandeltempo
const BOER_ZWAAI_MS = 1600;
let boer = null; // { x, y, naar: [x, y], fase: 'loop' | 'staan' | 'zwaai', van, tot, vorige, kant, plek, hoi }

// Welk stuk van de boerderij nu in beeld is (in doekpixels); op de telefoon kun je opzij vegen.
function inBeeld(ctx, W) {
  const r = ctx.canvas.getBoundingClientRect?.();
  if (!r || !r.width) return [0, W];
  const S = r.width / ctx.canvas.width;
  const links = Math.max(0, -r.left / S);
  const rechts = Math.min(W, (innerWidth - r.left) / S);
  return rechts - links > 40 ? [links, rechts] : [0, W];
}

// Een nieuw plekje om heen te lopen, in het gras vooraan (tussen boven en onder), niet te dichtbij.
// Meestal in het stuk dat in beeld is, zodat je hem ziet; soms ergens anders op de boerderij.
function nieuwDoel(ctx, W, boven, onder) {
  const r = (a, b) => a + Math.random() * (b - a);
  const [links, rechts] = Math.random() < 0.9 ? inBeeld(ctx, W) : [0, W];
  const a = Math.max(8, links + 8);
  const b = Math.min(W - 8, rechts - 8);
  let x = r(a, b);
  for (let i = 0; i < 5 && Math.abs(x - boer.x) < 25; i++) x = r(a, b);
  return [x, r(boven, onder)];
}

function tekenBoer(ctx, W, boven, onder, nu) {
  const r = (a, b) => a + Math.random() * (b - a);
  if (!boer) {
    const [links, rechts] = inBeeld(ctx, W);
    boer = { x: r(links + 10, rechts - 10), y: r(boven, onder), fase: 'staan', van: nu, tot: nu + r(1500, 4000), vorige: nu, kant: 1, hoi: false };
  }
  const dt = Math.min(100, nu - boer.vorige);
  boer.vorige = nu;
  boer.x = Math.max(6, Math.min(W - 6, boer.x)); // na draaien van de telefoon kan de boerderij smaller zijn
  boer.y = Math.max(boven, Math.min(onder, boer.y));
  if (boer.fase === 'loop') {
    const [nx, ny] = boer.naar;
    const dx = nx - boer.x;
    const dy = ny - boer.y;
    const afstand = Math.hypot(dx, dy);
    if (afstand < 0.5) {
      // aangekomen: even staan, of af en toe zwaaien
      const zwaai = Math.random() < 0.35;
      Object.assign(boer, { fase: zwaai ? 'zwaai' : 'staan', van: nu, tot: nu + (zwaai ? BOER_ZWAAI_MS : r(2500, 6000)) });
    } else {
      const stap = Math.min(afstand, BOER_V * dt);
      boer.x += (dx / afstand) * stap;
      boer.y += (dy / afstand) * stap;
      if (Math.abs(dx) > 0.5) boer.kant = dx < 0 ? -1 : 1;
    }
  } else if (nu >= boer.tot && !rustig) {
    Object.assign(boer, { fase: 'loop', van: nu, naar: nieuwDoel(ctx, W, boven, onder), hoi: false });
  }
  const x = Math.round(boer.x);
  const y = Math.round(boer.y);
  boer.plek = { x, y };
  const t = (nu - boer.van) / 1000;
  tekenMan(ctx, x, y, boer.kant, boer.fase, t, true);
  // het hartje als hij uit zichzelf zwaait; na een tik zegt hij hoi in het tekstballonnetje (src/boerderij.js)
  if (boer.fase === 'zwaai' && !boer.hoi) tekenBallon(ctx, x + 4 * boer.kant, y - MAARTEN_HOOG - 2, boer.kant);
}
const boerBeweegt = () => !!boer && (boer.fase === 'loop' || boer.fase === 'zwaai');

// ---------- De mol ----------
// Af en toe komt er een mol even boven de grond in het gras vooraan (src/boerderij.js zegt wanneer): er komt een
// molshoop omhoog, hij steekt zijn kop eruit en kijkt rond, en duikt weer weg. Tik je hem, dan schrikt hij en duikt
// meteen weg. Het levert niets op. Hoe hij eruitziet en beweegt staat in spel/spel-mol.js, dezelfde mol als in het spel.
const mol = maakMol();
let molVorige = performance.now();
let molGras = null; // waar hij mag komen: { links, rechts } = het pad (daar niet), { boven, onder } = rijen gras vooraan

/** Laat de mol nu ergens opduiken in het stuk dat in beeld is (zichtLinks tot zichtRechts, in doekpixels). */
export function startMol(zichtLinks, zichtRechts) {
  if (!molGras || molBezig(mol) || zichtRechts - zichtLinks < 40) return false;
  const r = (a, b) => a + Math.random() * (b - a);
  const y = Math.round(r(molGras.boven, molGras.onder));
  // niet op het pad en niet tegen de rand van het beeld
  for (let poging = 0; poging < 20; poging++) {
    const x = Math.round(r(zichtLinks + 10, zichtRechts - 10));
    if (x > molGras.links - 5 && x < molGras.rechts + 5) continue;
    molKomt(mol, { x, y });
    return true;
  }
  return false;
}

// Eén bok duurt 560 ms: achteruit (op de achterpootjes), aanloop, BOK met de kop precies tegen je vinger, en een stapje
// terug. Na drie bokken loopt ze weer naar haar plekje. Geeft [x, y, spiegel, plaatje] terug.
const BOK_EEN = 560;
function bokGeit(ctx, x, y, a, nu) {
  const tijd = nu - a.start;
  const spiegel = a.kant < 0;
  // waar ze staat als haar kop je vinger raakt (de kop zit rechts in het plaatje, gespiegeld links); niet te ver weg
  const raak = Math.max(x - 8, Math.min(x + 8, a.kant > 0 ? a.vx - 12 : a.vx));
  a.kopY = y + 5;
  a.raakX = a.kant > 0 ? raak + 12 : raak;
  const mix = (van, naar, p) => Math.round(van + (naar - van) * Math.min(1, Math.max(0, p)));
  if (tijd >= 3 * BOK_EEN) return [mix(raak - a.kant * 2, x, (tijd - 3 * BOK_EEN) / (BOK_MS - 3 * BOK_EEN)), y, spiegel, boerderijPlaatje('geit')];
  const ms = tijd % BOK_EEN;
  const vanaf = tijd < BOK_EEN ? x : raak - a.kant * 2; // de eerste keer vanaf haar plekje
  const terug = raak - a.kant * 5;
  if (ms < 220) return [mix(vanaf, terug, ms / 220), y - (ms > 110 ? 2 : 1), spiegel, boerderijPlaatje('geitSpring')];
  if (ms < 300) return [mix(terug, raak, (ms - 220) / 80), y, spiegel, boerderijPlaatje('geitBok')];
  if (ms < 420) return [raak, y, spiegel, boerderijPlaatje('geitBok')];
  return [mix(raak, raak - a.kant * 2, (ms - 420) / 140), y, spiegel, boerderijPlaatje('geit')];
}

// Een sterretje tegen de hoorntjes aan, net op het moment van de bok.
function bokSter(ctx, a, nu) {
  const tijd = nu - a.start;
  const ms = tijd % BOK_EEN;
  if (tijd >= 3 * BOK_EEN || ms < 290 || ms > 440 || a.raakX === undefined) return;
  const x = a.raakX + a.kant * 2;
  const y = a.kopY;
  const groot = ms < 370;
  rect(ctx, 'y', x - 1, y - 1, 3, 3);
  rect(ctx, 'w', x, y, 1, 1);
  const r = groot ? 4 : 3;
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) rect(ctx, 'y', x + dx * r, y + dy * r, 1, 1);
  if (groot) for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rect(ctx, 'w', x + dx * 3, y + dy * 3, 1, 1);
}

// ---------- Dexter en het muisje ----------
// Af en toe rent er een muisje over het gras langs Dexter (src/boerderij.js zegt wanneer). Hij ziet hem aankomen (!),
// springt erop af en... meestal schiet de muis net onder hem door: Dexter rent nog even mee, staat stil (?) en
// sjokt terug naar zijn plekje. Soms heeft hij hem wel: dan zit hij trots met het muisje in zijn bek, laat hem
// weer los en de muis rent snel terug waar hij vandaan kwam. Niemand wordt opgegeten, en het levert niets op.
const MUIS_V = 0.06; // muis: pixels per ms
const LOOP_V = 0.05; // Dexter die achter de muis aan rent
const SJOK_V = 0.03; // Dexter die terug sjokt naar zijn plekje
const SPRONG_MS = 380;
let jacht = null; // { start, x0, vang, W }
let dexterPlek = null; // [x, y] van Dexter op het doek, als hij er is

/**
 * Laat een muisje langs Dexter rennen. zichtRechts = rechterrand van wat er in beeld is (in doekpixels), daar komt
 * de muis vandaan. vang = of Dexter hem deze keer te pakken krijgt. Geeft false als het nu niet kan.
 */
export function startMuisjacht(zichtRechts, W, vang = Math.random() < 0.3) {
  if (jacht || !dexterPlek || spint('dexter')) return false;
  const [x] = dexterPlek;
  jacht = { start: performance.now(), x0: Math.max(x + 30, Math.min(W, zichtRechts) + 2), vang, W };
  return true;
}

// Tekent Dexter en de muis midden in de jacht. Geeft false als het voorbij is.
function muisjacht(ctx, D, Y, nu) {
  const { x0, vang, W } = jacht;
  const ms = nu - jacht.start;
  const my = Y + 4; // de muis is 6 hoog, met zijn pootjes op dezelfde hoogte als die van Dexter
  const pas = (snel = 80) => Math.floor(ms / snel) % 2 ? 2 : 1;
  const kat = (houding, x, y = Y, spiegel = false) => teken(ctx, katPlaatje('cyperse', houding), x, y, spiegel);
  const muis = (naam, x, spiegel) => teken(ctx, muisPlaatje(naam), x, my, spiegel);
  const tp = Math.max(300, (x0 - (D + 18)) / MUIS_V); // als de muis vlak voor hem is, springt hij
  const land = tp + SPRONG_MS;

  // 1. Hij ziet hem aankomen en zit klaar
  if (ms < tp) {
    kat('zit', D);
    if (ms > tp - 450) tekenTekst(ctx, '!', D + 9, Y - 5, KLEUR.y);
    muis(`loop${pas()}`, x0 - MUIS_V * ms, true);
    return true;
  }
  // 2. De sprong: een boogje naar voren
  if (ms < land) {
    const p = (ms - tp) / SPRONG_MS;
    kat('loop1', D + 12 * p, Y - Math.sin(p * Math.PI) * 6);
    if (vang) muis(`schrik${pas(60)}`, D + 18, true); // de muis schrikt zich rot en blijft staan
    else muis(`loop${pas()}`, x0 - MUIS_V * ms, true); // ... of schiet er net onderdoor
    return true;
  }
  const na = ms - land;
  if (!vang) {
    // 3. Mis! Hij kijkt even verbaasd, rent erachteraan, staat stil en sjokt terug.
    const mx = x0 - MUIS_V * ms;
    if (mx > -12) muis(`loop${pas()}`, mx, true);
    const ver = D + 12 - LOOP_V * 700; // tot waar hij meerent
    if (na < 250) kat('zit', D + 12);
    else if (na < 950) kat(`loop${pas(90)}`, D + 12 - LOOP_V * (na - 250), Y, true);
    else if (na < 1750) {
      kat('zit', ver, Y, true);
      tekenTekst(ctx, '?', ver + 3, Y - 5, KLEUR.w);
    } else {
      const x = ver + SJOK_V * (na - 1750);
      if (x >= D && mx <= -12) return false;
      kat(x >= D ? 'zit' : `loop${pas(140)}`, Math.min(D, x));
    }
    return true;
  }
  // 3. Hebbes! Even vastpakken, trots met het muisje in zijn bek, loslaten, en de muis rent snel weg.
  const P = D + 12;
  if (na < 300) {
    kat(`graaf${pas(70)}`, P);
    return true;
  }
  if (na < 1800) {
    kat('zit', P);
    teken(ctx, muisPlaatje('bungel'), P + 9, Y + 6);
    if (na > 500) hartjes(ctx, P + 6, Y + 2, na - 500);
    return true;
  }
  const los = na - 1800;
  const mx = P + 10 + (los < 300 ? 0 : MUIS_V * 1.3 * (los - 300));
  if (mx < W + 2) muis(los < 300 ? `schrik${pas(60)}` : `loop${pas(60)}`, mx, false);
  if (los < 600) kat('zit', P);
  else {
    const x = P - SJOK_V * (los - 600);
    if (x <= D && mx >= W + 2) return false;
    kat(x <= D ? 'zit' : `loop${pas(140)}`, Math.max(D, x), Y, x > D);
  }
  return true;
}

// Een spinnende kat trilt een heel klein beetje heen en weer.
const tril = (nu) => (Math.floor(nu / 70) % 2 ? 1 : 0);

// Kleine roze hartjes die van de kop omhoog zweven terwijl hij spint (ms = hoe lang hij al spint).
const HARTJE = ['.p.p.', 'ppppp', '.ppp.', '..p..'];
function hartjes(ctx, x, y, ms) {
  for (let i = 0; i < 3; i++) {
    const p = (ms - i * 450) / 1400; // elk hartje 1,4 s onderweg, om de 0,45 s een nieuwe
    if (p < 0 || p > 1) continue;
    const hx = Math.round(x + (i % 2 ? 3 : -1) + Math.sin(p * 6 + i) * 1.5);
    const hy = Math.round(y - 4 - p * 12);
    HARTJE.forEach((rij, dy) => [...rij].forEach((c, dx) => c === 'p' && rect(ctx, i === 1 ? 'r' : 'p', hx + dx, hy + dy, 1, 1)));
  }
}

// ---------- Vogeltjes op het dak ----------
// Af en toe komt er een vogeltje (mus, koolmees of roodborstje) aanvliegen dat even op het dak gaat zitten,
// wat rondkijkt en vanzelf weer wegvliegt. Tik je erop, dan schrikt hij en vliegt hij meteen weg (met een los veertje).
// Cijfers in de rasters: 1 kop, 2 rug/vleugel, 3 buik, 4 staart, 5 snavel, 8 oogje. De pootjes tekent vogelZit()
// zelf, tot op de dakpannen: op het schuine dak staat het ene pootje hoger dan het andere.
const VOGEL_RASTER = {
  // zittend, kijkt naar rechts (8 breed, 4 hoog; pootjes onder kolom 4 en 6)
  zit: ['.....11.', '....1185', '4422233.', '..42333.'],
  // vliegend: vleugels omhoog en omlaag (9 breed, 5 hoog; de rug op rij 2, net als bij zitten)
  op: ['..22.....', '...22.11.', '442222185', '..3333...', '.........'],
  neer: ['.........', '......11.', '442222185', '..3223...', '...22....'],
};
const VOGEL_SOORTEN = {
  mus: { 1: '#8f563b', 2: '#a8724a', 3: '#e3cfa8', 4: '#5d3a28', 5: '#f77622', 8: '#2b1d14', poot: '#b84a12' },
  // de koolmees heeft een zwart kopje: zijn 'oogje' is het witte wangetje
  mees: { 1: '#2b1d14', 2: '#7f9a4a', 3: '#fee761', 4: '#5a6988', 5: '#2b1d14', 8: '#ffffff', poot: '#5a6988' },
  roodborst: { 1: '#8f563b', 2: '#8f563b', 3: '#f77622', 4: '#5d3a28', 5: '#2b1d14', 8: '#2b1d14', poot: '#5d3a28' },
};
const vogelCache = new Map();
function vogelPlaatje(soort, vorm) {
  const sleutel = `${soort}-${vorm}`;
  if (!vogelCache.has(sleutel)) {
    const raster = VOGEL_RASTER[vorm];
    const kleur = VOGEL_SOORTEN[soort];
    const c = document.createElement('canvas');
    c.width = raster[0].length;
    c.height = raster.length;
    const ctx = c.getContext('2d');
    raster.forEach((rij, y) => [...rij].forEach((t, x) => {
      if (!kleur[t]) return;
      ctx.fillStyle = kleur[t];
      ctx.fillRect(x, y, 1, 1);
    }));
    vogelCache.set(sleutel, c);
  }
  return vogelCache.get(sleutel);
}

// Bovenste dakpan in kolom x (zelfde schuine kap als in huis(): van de nok naar de dakgoot, 3 pannen breder).
function dakBoven(x, hx, M) {
  const midden = hx + M.b / 2;
  const [zt, zb] = M.zolder;
  if (x === midden - 1 || x === midden) return zt - 8; // het nokje
  for (let y = zt - 6; y <= zb + 2; y++) {
    const half = Math.max(0, ((y - (zt - 6)) / (zb + 8 - zt)) * (M.b / 2 + 4));
    if (x >= Math.round(midden - half) - 3 && x <= Math.round(midden + half) + 2) return y;
  }
  return M.zolder[1];
}

// Plekjes op het dak (linkerkant van het zittende vogeltje, vanaf de muur van het huis): links op het dak, de nok,
// rechts. Niet verder naar rechts, daar zweven de belletjes van Willems droom.
const VOGEL_PLEK = [-7, 3, 11, 21, 31, 38];
const VOGEL_AAN_MS = 1700;
const VOGEL_AF_MS = 1200;
const VEER_MS = 1600;
const nuMs = () => performance.now();
// Twee vogeltjes die los van elkaar komen en gaan; het eerste komt al snel, zodat ze het ziet.
// Testen: /?boerderij=alles&vogels=1, dan komen ze er meteen allebei aan.
const VOGEL_TEST = typeof location !== 'undefined' && new URLSearchParams(location.search).has('vogels');
const vogels = [0, 1].map((i) => ({ fase: 'weg', tot: nuMs() + (VOGEL_TEST ? 300 + i * 900 : 5000 + i * 14000 + Math.random() * 8000), i }));
const vogelVliegt = (nu = nuMs()) =>
  vogels.some((v) => v.fase === 'aan' || v.fase === 'af' || (v.veer && nu - v.veer.start < VEER_MS));

function vogelWeg(v, kant, nu = nuMs()) {
  Object.assign(v, { fase: 'af', start: nu, kant, spiegel: kant < 0 });
}

// Zet de vogeltjes door naar hun volgende stap (komen, zitten, rondkijken, gaan).
function vogelsBijwerken(nu) {
  for (const v of vogels) {
    if (v.fase === 'weg' && nu >= v.tot) {
      const bezet = vogels.filter((o) => o !== v && o.fase !== 'weg').map((o) => o.plek);
      const vrij = VOGEL_PLEK.map((_, i) => i).filter((i) => !bezet.includes(i));
      const soorten = Object.keys(VOGEL_SOORTEN);
      const kant = Math.random() < 0.5 ? -1 : 1; // van welke kant hij aan komt vliegen
      Object.assign(v, {
        fase: 'aan', start: nu, kant, spiegel: kant > 0,
        plek: vrij[Math.floor(Math.random() * vrij.length)],
        soort: soorten[Math.floor(Math.random() * soorten.length)],
      });
    }
    if (v.fase === 'aan' && nu - v.start >= VOGEL_AAN_MS) {
      Object.assign(v, { fase: 'zit', tot: nu + 7000 + Math.random() * 13000, draai: nu + 1200 + Math.random() * 2500, hup: 0 });
    }
    if (v.fase === 'zit') {
      if (nu >= v.tot) vogelWeg(v, Math.random() < 0.5 ? -1 : 1, nu);
      else if (nu >= v.draai) {
        // even rondkijken: omdraaien met een klein hupje
        v.spiegel = !v.spiegel;
        v.hup = nu;
        v.draai = nu + 1500 + Math.random() * 3500;
      }
    }
    if (v.fase === 'af' && nu - v.start >= VOGEL_AF_MS) {
      v.fase = 'weg';
      v.tot = nu + 12000 + Math.random() * 28000;
    }
  }
}

// Een zittend vogeltje met pootjes tot op de dakpannen; geeft de y van zijn lijfje terug.
function vogelZit(ctx, v, x, hx, M, nu) {
  const pl = vogelPlaatje(v.soort, 'zit');
  const poten = [4, 6].map((c) => x + (v.spiegel ? pl.width - 1 - c : c));
  const voet = poten.map((p) => dakBoven(p, hx, M));
  const y = Math.min(...voet) - 1 - pl.height - (nu - v.hup < 160 ? 1 : 0);
  teken(ctx, pl, x, y, v.spiegel);
  poten.forEach((p, i) => rect(ctx, VOGEL_SOORTEN[v.soort].poot, p, y + pl.height, 1, voet[i] - y - pl.height));
  return y;
}

function tekenVogels(ctx, hx, nu) {
  vogelsBijwerken(nu);
  const M = huisMaten();
  for (const v of vogels) {
    if (v.veer) veertje(ctx, v.veer, nu);
    if (v.fase === 'weg') continue;
    const x = hx + VOGEL_PLEK[v.plek];
    if (v.fase === 'zit') {
      const y = vogelZit(ctx, v, x, hx, M, nu);
      dieren.push({ soort: 'vogel', i: v.i, x, y: y + dyTek, b: 8, h: 6 });
      continue;
    }
    // vliegen: aankomen en afremmen, of wegvliegen en optrekken, met een boogje
    const p = Math.min(1, (nu - v.start) / (v.fase === 'aan' ? VOGEL_AAN_MS : VOGEL_AF_MS));
    const zitY = dakBoven(x + 5, hx, M) - 6;
    const ver = v.fase === 'aan' ? (1 - p) ** 2 : p * p; // 0 = op het dak, 1 = ver weg
    const vx = x + v.kant * 95 * ver;
    const vy = zitY - 55 * ver - Math.sin(p * Math.PI) * (v.fase === 'aan' ? 6 : 3);
    const klap = Math.floor((nu - v.start) / (v.fase === 'af' ? 70 : 100)) % 2;
    teken(ctx, vogelPlaatje(v.soort, klap ? 'neer' : 'op'), vx, vy, v.spiegel);
    // vlak voor het landen is hij al aan te tikken
    if (v.fase === 'aan' && p > 0.8) dieren.push({ soort: 'vogel', i: v.i, x: Math.round(vx), y: Math.round(vy) + dyTek, b: 9, h: 5 });
  }
}

// Een los veertje dwarrelt heen en weer naar beneden en verdwijnt.
function veertje(ctx, veer, nu) {
  const p = (nu - veer.start) / VEER_MS;
  if (p > 1) return;
  if (p > 0.8 && Math.floor(nu / 80) % 2) return; // knippert weg
  const x = veer.x + Math.sin(p * 9) * 3;
  const y = veer.y + p * 16;
  const schuin = Math.cos(p * 9) > 0;
  rect(ctx, veer.kleur, x, y, 2, 1);
  rect(ctx, '#ffffff', x + (schuin ? 2 : -1), y + (schuin ? -1 : 1), 1, 1);
}

// Tik op een vogeltje: hij vliegt weg, de andere kant op dan je vinger, en verliest een veertje.
function tikVogel(d, x) {
  const v = vogels[d.i];
  if (v.fase === 'af' || v.fase === 'weg') return;
  const nu = nuMs();
  v.veer = { x: d.x + 3, y: d.y - dyTek + 2, start: nu, kleur: VOGEL_SOORTEN[v.soort][2] };
  vogelWeg(v, x < d.x + d.b / 2 ? 1 : -1, nu);
}
