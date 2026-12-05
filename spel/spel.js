// Tuinieren: zaai, oogst snel voordat het rot, en jaag de beestjes weg.
import { lees, bewaar } from '../shared/opslag.js';
import { plaatje, plaatjeUrl, katPlaatje, maakGrond, maakGras, tekenTekst, KLEUR, LUIS_KLEUREN } from './spel-sprites.js';
import { geluid } from './spel-geluid.js';
import { GYM, TEST_GYM, heeftGym, maakKlap, werkKlapBij, tekenKlap, vulKnop, toonKnop } from './spel-gym.js';
import { bewaarOogst, eigenKatten, KATTEN, KAT_PUNTEN, GEWAS_NAMEN } from './spel-markt.js';
import { FRENZY, maakFrenzy, werkFrenzyBij, tekenFrenzy, pluk, plukOver } from './spel-frenzy.js';
import { maakAchtergrond } from './spel-achtergrond.js';
import { maakBuiten } from './spel-buiten.js';
import { WEER_SOORTEN, maakWeer, wisselWeer, werkWeerBij, slaInBij, windKracht, tekenWeerVeld, tekenLucht } from './spel-weer.js';
import { maakLucht, werkVogelsBij, tekenVogels } from './spel-vogel.js';
import { maakMol, werkMolBij, tekenMol, tikMol } from './spel-mol.js';
import { tekenMuis, maakDexter, werkDexterBij, tekenDexter, tekenDexterOpSchutting, opSchutting } from './spel-muis.js';
import { maakBadkamer, werkBadkamerBij, tekenBadkamer } from './spel-badkamer.js';
import { maakKip, werkKipBij, tekenKip } from './spel-kip.js';
import { maakMaarten, werkMaartenBij, tekenMaarten, tekenMaartenAchter, tikMaarten } from './spel-maarten.js';
import { TEST_ALIENS, GERED_PUNTEN, maakAliens, werkAliensBij, tikSchip, tekenAliens, tekenAlienLucht } from './spel-aliens.js';
import { heeft } from './spel-boerderij.js';
import { vierUnlocks, vierAchievements, TEST_UNLOCK } from './spel-unlock.js';
import { telPotje, telAliens, telMaarten } from './spel-achievements.js';
import { niveau, eigenUpgrades, upgradeSprite, UPGRADES, COMPOST_GROEI, COMPOST_RIJP, VERSCHRIKKER, geluk } from './spel-upgrades.js';
import { haalTop, stuurScore, vulLijst, vulLeeg, laatsteNaam, bewaarNaam } from '../shared/highscore.js';

// ---------- Instellingen ----------

// Het veld in 'echte' pixels; de browser vergroot het scherp.
const VAK = 16;
const TUSSEN = 2;
const MARGE = 8; // de grasrand rond de vakjes; breed genoeg voor de mol
const KOLOMMEN = 3;
const RIJEN = 3;
const W = MARGE * 2 + KOLOMMEN * VAK + (KOLOMMEN - 1) * TUSSEN; // 68
const H = MARGE * 2 + RIJEN * VAK + (RIJEN - 1) * TUSSEN; // 68

// groeitijd en hoelang hij rijp blijft, in seconden
const GEWASSEN = {
  // graan is de basis: je begint ermee, het komt het vaakst, groeit snel en is weinig waard.
  // De andere gewassen komen er pas bij als je wat punten hebt.
  graan: { naam: 'Graan', meer: 'graan', groei: 2.2, rijp: 3.5, punten: 5, vanaf: 0, kans: 8, kleur: KLEUR.y },
  radijs: { naam: 'Radijs', meer: 'radijsjes', groei: 3, rijp: 3.2, punten: 10, vanaf: 40, kans: 3, kleur: KLEUR.r },
  wortel: { naam: 'Wortel', meer: 'wortels', groei: 4.5, rijp: 3.6, punten: 20, vanaf: 100, kans: 3, kleur: KLEUR.o },
  tomaat: { naam: 'Tomaat', meer: 'tomaten', groei: 6, rijp: 4, punten: 35, vanaf: 250, kans: 2, kleur: KLEUR.r },
  appel: { naam: 'Appel', meer: 'appels', groei: 5, rijp: 3.4, punten: 40, vanaf: 400, kans: 2, kleur: KLEUR.r },
  aardbei: { naam: 'Aardbei', meer: 'aardbeien', groei: 5, rijp: 2.6, punten: 45, vanaf: 600, kans: 2, kleur: KLEUR.r },
  // Komkommer: alleen als je zowel kippen als geitjes op je boerderij hebt, en dan vanaf 800 punten in een potje.
  // `dieren` = die moeten er allemaal zijn. Testen: spel/?komkommer=1 (meteen vanaf het begin, ook zonder dieren, en extra vaak).
  komkommer: { naam: 'Komkommer', meer: 'komkommers', groei: 5.5, rijp: 3, punten: 55, vanaf: 800, kans: 2, kleur: KLEUR.g, dieren: ['kippen', 'geitjes'] },
  pompoen: { naam: 'Pompoen', meer: 'pompoenen', groei: 9, rijp: 5, punten: 90, vanaf: 1200, kans: 1, kleur: KLEUR.o },
};

if (new URLSearchParams(location.search).get('komkommer') === '1') Object.assign(GEWASSEN.komkommer, { vanaf: 0, dieren: [], kans: 8 });
const magGroeien = (g) => (g.dieren ?? []).every((d) => heeft(d));

const BEESTJES = {
  luis: { snelheid: 9, leven: 1, eetTijd: 3.5, punten: 5, straal: 6 },
  slak: { snelheid: 3.5, leven: 2, eetTijd: 4.5, punten: 10, straal: 6 },
  lieveheersbeestje: { snelheid: 9, leven: 1, punten: -25, straal: 4 },
  // de muis is snel en eet ook snel: tik hem 2x (zie MUIS hieronder)
  muis: { snelheid: 15, leven: 2, eetTijd: 3, punten: 20, straal: 7 },
};

// Zaaien en oogsten gaan vanzelf; de speler geeft water en jaagt beestjes weg.
// Water: hoe snel een plantje dorst krijgt en hoe snel hij daarna uitdroogt.
const DORST_TIJD = 4; // zo lang kan een plantje zonder water in level 1 (was 6)
const DORST_MIN = 2.5; // korter wordt het nooit, ook niet in hoge levels (was 3.5)
const DORST_PER_LEVEL = 0.3; // per level zoveel seconden korter (was 0.4)
const EERSTE_DORST = [0.03, 0.12]; // eerste dorst na dit deel van de groei (was 0.08 tot 0.2)
const DORST_KEREN = 3; // zo vaak dorst per plantje (was 2)
const DORST_KEREN_TRAAG = 4; // voor trage gewassen zoals tomaat en pompoen (was 3)
const SNEL_WATER = 1; // binnen zoveel seconden water geven = extra punten
// zo lang blijft een vakje leeg voordat er vanzelf gezaaid wordt: rustig in level 1, daarna sneller
const zaaiPauze = (level) => Math.max(1, 4 - 0.6 * (level - 1));
const START_TUSSEN = 4; // aan het begin komt er om de zoveel seconden een plantje bij
const VERS_TIJD = 1; // binnen zoveel seconden na rijp oogsten = vers, extra punten

const LEVEL_DUUR = 45; // seconden per level
const COMBO_TIJD = 1.2;
const MAX_COMBO = 5; // x1, x1.5 ... x3
const START_HARTJES = 3; // de haan op de boerderij geeft er eentje bij
// Om de haan te testen zonder hem te kopen: spel/?haan=1
const TEST_HAAN = new URLSearchParams(location.search).get('haan') === '1';
const beginHartjes = () => START_HARTJES + (heeft('haan') || TEST_HAAN ? 1 : 0);
// Willem (vrijgespeeld bij 5000 punten) redt één keer per potje je laatste hartje.
// Om te testen: spel/?willem=1 doet alsof je Willem al hebt.
const TEST_WILLEM = new URLSearchParams(location.search).get('willem') === '1';
const HALO_GLANS = 2.5; // zo lang (seconden) zweeft de halo boven het geredde hartje

// Vlierbes frenzy: na een minuut spelen, en daarna om de paar minuten opnieuw.
// Om alleen de frenzy te testen: spel/?frenzy=1 start hem 2 seconden na Start, en daarna elke 20 seconden.
const TEST_FRENZY = new URLSearchParams(location.search).get('frenzy') === '1';
const FRENZY_NA = TEST_FRENZY ? 2 : 60; // seconden spelen tot de eerste frenzy
const FRENZY_ELKE = TEST_FRENZY ? 20 : 180; // daarna weer na zoveel seconden gewoon spelen
const PLUK_COMBO_TIJD = 0.5;

// Het weer wisselt na een tijdje tussen zon, regen en storm. Alle tijden zijn seconden gewoon spelen:
// tijdens de vlierbes frenzy (en de pauze) staat het weer stil.
//   zon:   alles gewoon.
//   regen: dorstige plantjes krijgen vanzelf water (en te veel water geven kan niet), maar er komen meer slakken.
//   storm: ook regen, plus wind: rijpe oogst blijft korter goed en de bliksem slaat in op een vakje.
//          Het vakje knippert eerst geel: oogst snel, want wat er dan nog staat is weg (geen hartje kwijt).
// Om te testen: spel/?weer=regen, ?weer=storm of ?weer=zon begint met dat weer en houdt het vast.
const WEER = {
  eersteZon: 25, // zo lang schijnt aan het begin de zon
  duur: { zon: [20, 30], regen: [15, 22], storm: [10, 15] }, // zo lang duurt elk weer (van, tot)
  kans: { zon: 3, regen: 3, storm: 2 }, // hoe vaak elk weer komt als het wisselt
  stormVanaf: 2, // storm pas vanaf dit level
  overgang: 2, // in zoveel seconden trekt het nieuwe weer erover
  regenWater: 0.8, // bij regen en storm krijgt een dorstig plantje na zoveel seconden vanzelf water
  slak: 0.35, // kans op een slak in plaats van een luis (vanaf level 2)...
  regenSlak: 0.65, // ...en als het regent of stormt
  stormRijp: 0.65, // bij storm blijft rijpe oogst maar zo lang goed (keer de gewone tijd)
  bliksemElke: [3.5, 6], // bij storm slaat om de zoveel seconden de bliksem in
  bliksemWaarschuwing: 1.6, // zo lang knippert het vakje voordat de bliksem inslaat
};
const TEST_WEER = Object.keys(WEER_SOORTEN).find((w) => w === new URLSearchParams(location.search).get('weer'));
const WEER_MELDING = {
  zon: 'De zon schijnt weer!',
  regen: 'Het regent! Je plantjes krijgen vanzelf water',
  storm: 'Storm! Oogst snel, de bliksem kan inslaan',
};
// De mol: komt af en toe even uit een molshoop in het gras kijken. Alleen voor de gezelligheid,
// geen punten en geen straf. Tijdens de vlierbes frenzy blijft hij onder de grond.
// Om de mol te testen: spel/?mol=1 laat hem na 2 seconden komen, en daarna om de paar seconden.
const TEST_MOL = new URLSearchParams(location.search).get('mol') === '1';
const MOL_EERSTE = TEST_MOL ? [2, 2] : [15, 25]; // seconden spelen tot de eerste mol (tussen ... en ...)
const MOL_TUSSEN = TEST_MOL ? [3, 5] : [20, 40]; // daarna weer na zoveel seconden
// Waar een molshoop mag komen: alleen in de grasrand rondom de vakjes, nooit op het veld zelf.
// (x, y) is het gat; de mol is 7 breed en steekt 7 pixels boven het gat uit.
const MOL_PLEKKEN = [
  ...[6, 18, 34, 50, 62].map((x) => ({ x, y: H - 1 })), // onderrand
  ...[18, 36, 54].flatMap((y) => [{ x: 3, y }, { x: W - 4, y }]), // linker- en rechterrand
];

// Muizen: komen af en toe langs en eten een plantje op, net als de luizen en slakken (dan ben je een hartje kwijt).
// Tik een muis 2x om hem weg te jagen. Na de eerste tik schrikt hij: hij staat even stil en ziet er anders uit.
// Heb je Dexter (de cyperse kat), dan springt die soms van de schutting en vangt de muis voor je.
// En tik je de muis voor de 2e keer, dan komt Dexter soms aanspringen en pakt hem (je krijgt dezelfde punten als wegjagen).
// Om te testen: spel/?muis=1 laat na 2 seconden een muis komen, en daarna om de paar seconden;
// spel/?muis=dexter doet hetzelfde en laat Dexter elke muis vangen (ook als je hem nog niet hebt);
// spel/?muis=tik laat Dexter juist elke keer komen als je de muis 2x tikt.
const TEST_MUIS = new URLSearchParams(location.search).get('muis');
const MUIS = {
  eerste: TEST_MUIS ? [2, 2] : [30, 40], // seconden spelen tot de eerste muis (tussen ... en ...)
  tussen: TEST_MUIS ? [4, 6] : [18, 32], // daarna weer na zoveel seconden
  schrik: 0.5, // zo lang staat hij stil van schrik na de eerste tik
  dexterKans: { dexter: 1, tik: 0 }[TEST_MUIS] ?? 0.35, // kans dat Dexter (als je hem hebt) een muis komt vangen
  dexterTikKans: TEST_MUIS === 'tik' ? 1 : 0.35, // kans dat Dexter komt als je de muis voor de 2e keer tikt
  dexterNa: [1, 2.2], // zoveel seconden nadat de muis de tuin in komt, springt Dexter
  dexterPunten: 10, // punten als Dexter een muis vangt
};

// ---------- Elementen ----------

const $ = (id) => document.getElementById(id);
const canvas = $('veld');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;
const bord = $('bord');
const scoreEl = $('score');
const recordEl = $('record');
const levelEl = $('level');
const hartjesEl = $('hartjes');
const meldingEl = $('melding');
const schermen = { start: $('start'), pauze: $('pauze'), einde: $('einde') };

const gras = maakGras(W, H);
const grond = maakGrond(VAK);

// ---------- Spelstand ----------

let S = null;
let toestand = 'start'; // start | spelen | pauze | einde

function nieuwSpel() {
  // in willekeurige volgorde, één voor één een plantje erbij
  const volgorde = [...Array(KOLOMMEN * RIJEN).keys()].sort(() => Math.random() - 0.5);
  S = {
    vakken: Array.from({ length: KOLOMMEN * RIJEN }, (_, i) => ({
      i,
      x: MARGE + (i % KOLOMMEN) * (VAK + TUSSEN),
      y: MARGE + Math.floor(i / KOLOMMEN) * (VAK + TUSSEN),
      fase: 'leeg', // leeg | groeit | rijp | rot | opgegeten
      gewas: null,
      t: 0,
      groei: 0,
      rijp: 0,
      wiebel: 0,
      wacht: volgorde.indexOf(i) * START_TUSSEN - zaaiPauze(1) + 0.5, // extra wachttijd voor het eerste zaadje
      dorsten: [], // op welke momenten van de groei hij dorst krijgt (0..1)
      perfect: true, // steeds snel water gehad
      dorstig: false,
      dorstT: 0,
      verwelkt: null,
    })),
    beestjes: [],
    deeltjes: [],
    zwevers: [],
    score: 0,
    hartjes: beginHartjes(),
    beginHartjes: beginHartjes(), // zoveel hartjesplekjes staan er minstens
    level: 1,
    tijd: 0,
    combo: 0,
    laatsteWater: -9,
    beestjeKlok: 12,
    lieveKlok: 15,
    kat: null,
    teVeelUitgelegd: false,
    katKlok: 5,
    katten: eigenKatten(), // alleen gekochte of vrijgespeelde katten lopen langs
    halo: eigenKatten().includes('zwartwit') || TEST_WILLEM, // Willems redding is nog niet gebruikt
    haloTot: -1, // tot deze speeltijd (S.tijd) zweeft de halo boven je laatste hartje
    volgendeKat: 0,
    katStof: [],
    schat: null,
    plasje: null,
    open: new Set(Object.keys(GEWASSEN).filter((g) => GEWASSEN[g].vanaf === 0 && magGroeien(GEWASSEN[g]))),
    geoogst: {},
    weggejaagd: 0,
    gym: heeftGym() ? { klok: GYM.elke, klap: null } : null, // de gym-knop (spel-gym.js), alleen als je de gym hebt
    schud: 0,
    frenzy: null, // de vlierbes frenzy, als die bezig is
    volgendeFrenzy: FRENZY_NA, // op deze speeltijd (S.tijd) begint de volgende
    frenzyTijd: 0, // tijd in frenzy's; S.tijd staat dan stil
    plukCombo: 0,
    lucht: maakLucht(), // vogeltjes die af en toe overvliegen (spel-vogel.js)
    laatstePluk: -9,
    weer: maakWeer(TEST_WEER ?? 'zon', W, KAT_H),
    weerKlok: TEST_WEER ? Infinity : WEER.eersteZon, // over zoveel seconden wisselt het weer
    bliksemKlok: 2,
    bliksemUitgelegd: false,
    mol: maakMol(MOL_PLEKKEN, { eerste: MOL_EERSTE, tussen: MOL_TUSSEN }),
    muisKlok: rnd(...MUIS.eerste),
    muisUitgelegd: false,
    dexter: null, // Dexter in de tuin, als hij een muis komt vangen (spel-muis.js)
    badkamer: maakBadkamer(heeft('badkamer')), // het gietertje uit de badkamer (spel-badkamer.js)
    bui: null, // het plensbuitje na een verloren hartje (zie adempauze)
    buiUitgelegd: false,
    // gereedschap van de markt, één keer per potje gelezen (spel-upgrades.js)
    upgrades: { gieter: niveau('gieter'), compost: niveau('compost'), vogelverschrikker: niveau('vogelverschrikker'), geluk: niveau('geluk') },
    kip: maakKip(heeft('kippen') || TEST_ALIENS), // een kip die af en toe een beestje oppikt (spel-kip.js)
    maarten: maakMaarten(), // Boer Maarten wandelt achter de schutting en helpt af en toe oogsten (spel-maarten.js)
    aliens: maakAliens(), // heel soms komen er aliens een kip stelen (spel-aliens.js)
    alienAchievements: [], // al gehaald in dit potje (de geheime), gevierd op het eindscherm
  };
}

const moeilijk = () => {
  const l = S.level - 1;
  const u = S.upgrades;
  return {
    // level 1 is extra rustig: alles groeit langzamer en blijft langer rijp
    // en daarna wordt het per level maar een klein beetje moeilijker.
    // Compost en de vogelverschrikker van de markt maken het weer wat makkelijker (spel-upgrades.js).
    groei: Math.max(0.6, 1.5 - 0.08 * l) * COMPOST_GROEI[u.compost],
    rijp: Math.max(0.6, 1.7 - 0.1 * l) * COMPOST_RIJP[u.compost],
    beestjeTussen: Math.max(1.3, 6 - 0.7 * l) * VERSCHRIKKER[u.vogelverschrikker],
    maxBeestjes: Math.min(2 + Math.floor(l / 2), 6),
    snel: 1.1 + 0.06 * l,
    eet: Math.max(0.5, 0.85 - 0.05 * l),
    dorstTijd: Math.max(DORST_MIN, DORST_TIJD - DORST_PER_LEVEL * l),
  };
};

const rnd = (a, b) => a + Math.random() * (b - a);
const kies = (lijst) => lijst[Math.floor(Math.random() * lijst.length)];

// ---------- Acties ----------

function zaai(v) {
  const m = moeilijk();
  const lijst = [];
  for (const naam of S.open) for (let i = 0; i < GEWASSEN[naam].kans; i++) lijst.push(naam);
  const naam = kies(lijst);
  const g = GEWASSEN[naam];
  const groei = g.groei * m.groei * rnd(0.85, 1.15);
  // elk plantje heeft al vroeg dorst en daarna nog eens; trage gewassen en hogere levels vaker
  let keren = g.groei > 5.5 ? DORST_KEREN_TRAAG : DORST_KEREN;
  if (S.level >= 3 && Math.random() < 0.5) keren++;
  const eerste = rnd(...EERSTE_DORST);
  const dorsten = Array.from({ length: keren }, (_, k) => eerste + (k * (0.85 - eerste)) / (keren - 1) + (k ? rnd(-0.05, 0.05) : 0));
  Object.assign(v, { fase: 'groeit', gewas: naam, t: 0, groei, rijp: g.rijp * m.rijp, dorsten, perfect: true, dorstig: false, dorstT: 0, verwelkt: null, teVeel: 0, laatsteWater: -9 });
  stof(v.x + 8, v.y + 12, KLEUR.b, 3);
  geluid.zaai();
}

function oogst(v) {
  const g = GEWASSEN[v.gewas];
  // goed verzorgd (steeds snel water) en vers geoogst = extra punten
  const vers = v.t < VERS_TIJD;
  const punten = Math.round(g.punten * (v.perfect ? 1.5 : 1) * (vers ? 1.5 : 1));
  const goud = v.perfect || vers;
  // klavertje vier van de markt: kans dat hij dubbel in je voorraad komt (punten blijven gewoon)
  const dubbel = geluk(S.upgrades.geluk) ? 2 : 1;
  S.geoogst[v.gewas] = (S.geoogst[v.gewas] ?? 0) + dubbel;
  bewaarOogst(v.gewas, dubbel); // voor de markt
  zweef(`+${punten}`, v.x + 8, v.y + 2, goud ? KLEUR.y : KLEUR.w);
  if (dubbel > 1) gelukGehad(v.x + 8, v.y + 9);
  stof(v.x + 8, v.y + 7, g.kleur, 8, true);
  if (goud) stof(v.x + 8, v.y + 5, KLEUR.y, 4, true);
  geluid.oogst(v.perfect && vers ? 5 : goud ? 3 : 1);
  trilling(10);
  Object.assign(v, { fase: 'leeg', gewas: null, t: 0 });
  punt(punten);
}

function geefWater(v) {
  const snel = v.dorstT < SNEL_WATER;
  if (!snel) v.perfect = false;
  S.combo = S.tijd - S.laatsteWater < COMBO_TIJD ? S.combo + 1 : 1;
  S.laatsteWater = S.tijd;
  const keer = Math.min(S.combo, MAX_COMBO);
  const punten = Math.round((snel ? 5 : 2) * (1 + (keer - 1) * 0.5));
  Object.assign(v, { dorstig: false, dorstT: 0, laatsteWater: S.tijd });
  stof(v.x + 8, v.y + 2, KLEUR.u, 6);
  zweef(`+${punten}`, v.x + 8, v.y + 2, snel ? KLEUR.l : KLEUR.w);
  if (keer > 1) zweef(`x${keer}`, v.x + 8, v.y + 9, KLEUR.o, 0.15);
  geluid.water(keer);
  trilling(10);
  punt(punten);
}

// De grote gieter van de markt: geef je een plantje water, dan krijgen dorstige buurtjes het ook.
// Niveau 1: één buurplantje (dat het langst dorst heeft), 2: alle buren links/rechts/boven/onder, 3: ook schuin.
// Alleen plantjes die echt dorst hebben, dus nooit te veel water. Punten zoals gewoon water geven, zonder combo.
function gieterBuren(v) {
  const n = S.upgrades.gieter;
  if (!n) return;
  const kol = v.i % KOLOMMEN, rij = Math.floor(v.i / KOLOMMEN);
  const buren = S.vakken
    .filter((b) => {
      const dk = Math.abs((b.i % KOLOMMEN) - kol), dr = Math.abs(Math.floor(b.i / KOLOMMEN) - rij);
      const naast = dk + dr === 1 || (n >= 3 && dk === 1 && dr === 1);
      return naast && b.fase === 'groeit' && b.dorstig;
    })
    .sort((a, b) => b.dorstT - a.dorstT);
  for (const b of n === 1 ? buren.slice(0, 1) : buren) {
    const snel = b.dorstT < SNEL_WATER;
    if (!snel) b.perfect = false;
    const punten = snel ? 5 : 2;
    Object.assign(b, { dorstig: false, dorstT: 0, laatsteWater: S.tijd });
    stof(b.x + 8, b.y + 2, KLEUR.u, 6);
    zweef(`+${punten}`, b.x + 8, b.y + 2, snel ? KLEUR.l : KLEUR.w, 0.1);
    punt(punten);
  }
}

// Het gietertje uit de badkamer geeft water: het plantje is gered, maar punten en combo zijn voor de speler.
// laatsteWater = nu, zodat een tik van de speler er vlak na niet als te veel water telt.
function badkamerWater(v) {
  Object.assign(v, { dorstig: false, dorstT: 0, laatsteWater: S.tijd });
  stof(v.x + 8, v.y + 4, KLEUR.u, 5);
  geluid.water(1);
  if (!S.badkamer.uitgelegd) melding('De badkamer helpt je af en toe met water geven!', 'druppel');
  S.badkamer.uitgelegd = true;
}

// Een kip pikt een beestje op: een klein bonusje, minder dan zelf wegjagen van een slak.
const KIP_PUNTEN = 5;
function kipPikt(b) {
  S.weggejaagd++;
  zweef(`+${KIP_PUNTEN}`, b.x, b.y - 8, KLEUR.y);
  geluid.tok();
  punt(KIP_PUNTEN);
  if (!S.kip.uitgelegd) melding('Je kippen pikken af en toe een beestje op!');
  S.kip.uitgelegd = true;
}

// Boer Maarten oogst een rijpe plant voor je: gewoon dezelfde punten en voorraad als zelf oogsten.
function maartenOogst(v) {
  oogst(v);
  geluid.hoi();
  if (!S.maarten.uitgelegd) melding('Boer Maarten helpt je oogsten!');
  S.maarten.uitgelegd = true;
}

// ---------- Aliens ----------
// Heel soms zweeft er een ruimteschip boven de kip en trekt haar langzaam omhoog. Tik op het schip om haar te redden.
// Te laat? Dan is ze even op ruimtereis en komt ze na een poosje terug (zie spel-aliens.js).

function werkAliens(dt) {
  const wat = werkAliensBij(S.aliens, dt, S.kip, W, H, -KAT_H + 1);
  if (wat === 'komt') {
    geluid.ufo();
    melding('Aliens! Tik snel op het ruimteschip!');
  } else if (wat === 'gestolen') {
    geluid.ufoWeg();
    melding('Oh nee, de aliens nemen je kip mee! Ze komt zo terug');
  }
}

function redKip() {
  const kip = S.aliens.schip.kip;
  geluid.wakker();
  geluid.gered();
  trilling(20);
  punt(GERED_PUNTEN);
  zweef(`+${GERED_PUNTEN}`, kip.x, Math.max(10, kip.y - 10), KLEUR.y);
  melding('Kip gered! De aliens vliegen weg');
  // de geheime achievement: niet midden in het spel vieren, maar op het eindscherm (zie eindeSpel)
  S.alienAchievements.push(...telAliens());
}

// Water geven terwijl het plantje geen dorst heeft = te veel water.
// De eerste keer wordt het bruin (met uitleg), de tweede keer gaat het dood.
function teVeelWater(v) {
  if (S.tijd - v.laatsteWater < 0.5) return; // per ongeluk dubbel getikt: niet meetellen
  v.laatsteWater = S.tijd;
  v.teVeel++;
  v.perfect = false;
  stof(v.x + 8, v.y + 4, KLEUR.u, 4);
  if (v.teVeel >= 2) {
    Object.assign(v, { fase: 'rot', t: 0, dorstig: false, verwelkt: stadium(v) });
    zweef('-', v.x + 8, v.y + 3, KLEUR.r);
    melding('Verzopen! Te veel water kost een hartje', 'druppel');
    verliesHartje();
    return;
  }
  v.wiebel = 0.3;
  zweef('!', v.x + 8, v.y + 2, KLEUR.o);
  geluid.nee();
  trilling(30);
  melding(S.teVeelUitgelegd ? 'Te veel water! Nog een keer en hij gaat dood' : 'Oei, te veel water! Alleen water geven als er een druppel is', 'druppel');
  S.teVeelUitgelegd = true;
}

const stadium = (v) => {
  const deel = v.t / v.groei;
  return deel < 0.3 ? 'zaadje' : deel < 0.65 ? 'kiemplant' : 'jong';
};

function punt(n) {
  S.score = Math.max(0, S.score + n);
  for (const [naam, g] of Object.entries(GEWASSEN)) {
    if (!S.open.has(naam) && S.score >= g.vanaf && magGroeien(g)) {
      S.open.add(naam);
      melding(`Nieuw zaadje: ${g.naam}!`, naam);
    }
  }
  toonStand();
}

// Willem redt je: je houdt je laatste hartje, maar dat kan maar één keer per potje.
function haloRedtJe() {
  S.halo = false;
  S.haloTot = S.tijd + HALO_GLANS;
  geluid.hartje();
  trilling(40);
  melding('Willem redt je laatste hartje!', 'hartje');
  for (const v of S.vakken) if (heeftGewas(v)) stof(v.x + 8, v.y + 4, KLEUR.y, 3, true);
  toonStand();
  const dit = S;
  setTimeout(() => S === dit && toonStand(), HALO_GLANS * 1000 + 100); // halo weer weg
}

function verliesHartje() {
  if (S.hartjes <= 1 && S.halo) return haloRedtJe();
  S.hartjes--;
  S.schud = 0.35;
  geluid.au();
  trilling(80);
  toonStand();
  if (S.hartjes <= 0) return eindeSpel();
  adempauze();
}

// Na een verloren hartje krijg je even lucht: elk dorstig plantje krijgt water (geen punten, maar ook
// geen straf) en de klokjes beginnen opnieuw, zodat je niet meteen nog een hartje kwijtraakt.
//   groeit:  krijgt water als hij dorst had, en de dorstklok staat weer op nul.
//   rijp:    de rijpklok begint opnieuw, dus je hebt weer de hele tijd om te oogsten.
// Groeiende plantjes groeien gewoon door (anders zou je groei kwijtraken).
function adempauze() {
  for (const v of S.vakken) {
    if (v.fase === 'groeit') {
      // laatsteWater = nu: een snelle tik er vlak na telt dan niet als te veel water
      Object.assign(v, { dorstig: false, dorstT: 0, laatsteWater: S.tijd });
    } else if (v.fase === 'rijp') v.t = 0;
  }
  S.bui = { t: 0, druppels: [], spatten: false }; // het plensbuitje dat je ziet (werkBuiBij, tekenBui)
  if (!S.buiUitgelegd) {
    // na de melding van het hartje zelf, zodat die niet meteen weg is
    setTimeout(() => toestand === 'spelen' && melding('Even op adem komen: al je plantjes krijgen water!', 'druppel'), 1900);
    S.buiUitgelegd = true;
  }
}

// Het plensbuitje na een verloren hartje: een korte, flinke bui over de hele tuin,
// en als hij de plantjes raakt spat het water op.
const BUI = {
  regenen: 0.6, // zo lang vallen er nieuwe druppels
  klaar: 1.2, // dan is alles gevallen
  perSeconde: 90, // zoveel druppels per seconde
  val: 130, // pixels per seconde
  spat: 0.3, // op dit moment spat het water op bij de plantjes
};

function werkBuiBij(dt) {
  const b = S.bui;
  if (!b) return;
  b.t += dt;
  if (b.t < BUI.regenen) {
    for (let n = Math.round(BUI.perSeconde * dt + Math.random() - 0.5); n > 0; n--) {
      b.druppels.push({ x: Math.floor(rnd(0, W)), y: rnd(-10, -2), tot: rnd(6, H - 2) });
    }
  }
  for (const d of b.druppels) {
    d.y += BUI.val * dt;
    if (d.y >= d.tot && !d.weg) {
      d.weg = true;
      stof(d.x, d.tot, KLEUR.l, 1);
    }
  }
  b.druppels = b.druppels.filter((d) => !d.weg);
  if (!b.spatten && b.t >= BUI.spat) {
    b.spatten = true;
    for (const v of S.vakken) if (heeftGewas(v)) stof(v.x + 8, v.y + 6, KLEUR.u, 6, true);
  }
  if (b.t >= BUI.klaar) S.bui = null;
}

function tekenBui() {
  if (!S.bui) return;
  for (const d of S.bui.druppels) {
    ctx.fillStyle = KLEUR.u;
    ctx.fillRect(d.x, Math.round(d.y), 1, 2);
    ctx.fillStyle = KLEUR.l;
    ctx.fillRect(d.x, Math.round(d.y) - 1, 1, 1);
  }
}

// ---------- Beestjes ----------

// Beestjes komen van de rand van het scherm (links, rechts of onder), of van onder de schutting door.
function randPunt() {
  const r = buiten.rand();
  const kant = Math.floor(Math.random() * 4);
  if (kant === 0) return { x: r.links, y: rnd(0, H), kant };
  if (kant === 1) return { x: r.rechts, y: rnd(0, H), kant };
  if (kant === 2) return { x: rnd(0, W), y: -6, kant };
  return { x: rnd(0, W), y: r.onder, kant };
}

// Buiten de tuin lopen beestjes een stuk sneller, zodat je niet lang op ze hoeft te wachten (op desktop is dat een heel eind)
const BUITEN_SNEL = 2.5;
const buitenTuin = (b) => b.x < 0 || b.x > W || b.y < 0 || b.y > H;

const heeftGewas = (v) => v.fase === 'groeit' || v.fase === 'rijp';

function vrijDoel() {
  const bezet = new Set(S.beestjes.map((b) => b.doel));
  const vrij = S.vakken.filter((v) => heeftGewas(v) && !bezet.has(v.i));
  return vrij.length ? kies(vrij).i : null;
}

function nieuwBeestje() {
  const doel = vrijDoel();
  if (doel === null) return false;
  const soort = S.level >= 2 && Math.random() < (regent() ? WEER.regenSlak : WEER.slak) ? 'slak' : 'luis';
  const { x, y } = randPunt();
  const kleur = soort === 'luis' ? kies(Object.keys(LUIS_KLEUREN)) : undefined; // elke luis een eigen kleurtje
  S.beestjes.push({ soort, kleur, x, y, doel, fase: 'loop', leven: BEESTJES[soort].leven, eet: 0, kant: 1, anim: 0, raak: 0, zij: Math.random() < 0.5 ? -1 : 1 });
  return true;
}

function nieuwMuis() {
  const doel = vrijDoel();
  if (doel === null) return false;
  // een muis komt altijd van links of rechts uit het gras
  const links = Math.random() < 0.5;
  const r = buiten.rand();
  const muis = {
    soort: 'muis', x: links ? r.links : r.rechts, y: rnd(10, H - 6), doel, fase: 'loop',
    leven: BEESTJES.muis.leven, eet: 0, kant: links ? 1 : -1, anim: 0, raak: 0, schrik: 0, zij: Math.random() < 0.5 ? -1 : 1,
  };
  S.beestjes.push(muis);
  if (!S.muisUitgelegd) melding('Een muis! Tik hem 2x om hem weg te jagen');
  S.muisUitgelegd = true;
  if (heeftDexter() && !S.dexter && Math.random() < MUIS.dexterKans) S.dexter = maakDexter(muis, rnd(...MUIS.dexterNa));
  return true;
}

const heeftDexter = () => S.katten.includes('cyperse') || TEST_MUIS === 'dexter' || TEST_MUIS === 'tik';

// Bij de 2e tik op een muis komt Dexter soms meteen aanspringen. Geeft true als hij komt.
function roepDexter(muis) {
  if (!heeftDexter() || S.frenzy || Math.random() >= MUIS.dexterTikKans) return false;
  // Dexter zat al klaar voor een andere muis: dan heeft hij het druk
  if (S.dexter && (S.dexter.muis !== muis || S.dexter.fase !== 'wacht')) return false;
  S.dexter = maakDexter(muis, 0);
  S.dexter.tik = true; // jij had hem al bijna: je krijgt de punten van wegjagen
  muis.wachtOpDexter = true; // niet meer te tikken
  muis.schrik = 9; // staat stokstijf van schrik tot Dexter hem heeft
  return true;
}

function werkMuizenBij(dt) {
  S.muisKlok -= dt;
  if (S.muisKlok <= 0) {
    const alEen = S.beestjes.some((b) => b.soort === 'muis' && (b.fase === 'loop' || b.fase === 'eet'));
    S.muisKlok = !alEen && nieuwMuis() ? rnd(...MUIS.tussen) : 1;
  }
  if (!S.dexter) return;
  const d = S.dexter;
  const wat = werkDexterBij(d, dt, W, katBuiten.rand());
  if (wat === 'komt') {
    // zat Dexter net op de schutting, dan rent hij vanaf daar; anders komt hij van buiten het scherm aanrennen
    if (S.kat?.soort === 'cyperse') {
      d.x = S.kat.x + 6;
      S.kat = null;
      S.katKlok = rnd(10, 18);
    }
  } else if (wat === 'springt') {
    geluid.miauw();
  } else if (wat === 'gevangen') {
    const punten = d.tik ? BEESTJES.muis.punten : MUIS.dexterPunten;
    if (d.tik) S.weggejaagd++;
    zweef(`+${punten}`, d.x, d.y - 12, KLEUR.y);
    melding('Dexter vangt de muis!');
    geluid.hartje();
    trilling(20);
    punt(punten);
  } else if (wat === 'klaar') S.dexter = null;
}

function nieuwLieveheersbeestje() {
  // het lieveheersbeestje wandelt dwars door de tuin naar de overkant
  const { kant, ...van } = randPunt();
  const r = buiten.rand();
  const naar = [
    { x: r.rechts, y: H - van.y },
    { x: r.links, y: H - van.y },
    { x: W - van.x, y: r.onder },
    { x: W - van.x, y: -6 },
  ][kant];
  S.beestjes.push({ soort: 'lieveheersbeestje', ...van, naar, fase: 'wandel', leven: 1, kant: 1, anim: 0, raak: 0 });
}

function vlucht(b) {
  b.fase = 'vlucht';
  b.doel = null;
  // wegrennen naar de dichtstbijzijnde rand, en dan helemaal het scherm uit (of onder de schutting door)
  const r = buiten.rand();
  const opties = [
    { x: r.links - 4, y: b.y, d: b.x },
    { x: r.rechts + 4, y: b.y, d: W - b.x },
    { x: b.x, y: -10, d: b.y },
    { x: b.x, y: r.onder + 4, d: H - b.y },
  ].sort((a, c) => a.d - c.d);
  b.naar = opties[0];
}

function raakBeestje(b) {
  const info = BEESTJES[b.soort];
  if (b.soort === 'lieveheersbeestje') {
    zweef(`${info.punten}`, b.x, b.y - 8, KLEUR.r);
    melding('Au! Lieveheersbeestjes eten luizen, laat ze leven');
    geluid.foei();
    trilling(40);
    vlucht(b);
    punt(info.punten);
    return;
  }
  b.leven--;
  b.raak = 0.15;
  stof(b.x, b.y, KLEUR.g, 3);
  if (b.leven > 0) {
    geluid.tik();
    if (b.soort === 'muis') {
      // de muis schrikt: hij ziet er anders uit en staat even stil
      b.geschrokken = true;
      b.schrik = MUIS.schrik;
      geluid.piep();
    }
    return;
  }
  if (b.soort === 'muis' && roepDexter(b)) {
    geluid.piep();
    return;
  }
  verjaag(b);
}

/** Het beestje is weggejaagd: punten, en hij rent weg. */
function verjaag(b) {
  const info = BEESTJES[b.soort];
  S.weggejaagd++;
  zweef(`+${info.punten}`, b.x, b.y - 8, KLEUR.w);
  stof(b.x, b.y, b.soort === 'slak' ? KLEUR.y : b.kleur ? KLEUR[LUIS_KLEUREN[b.kleur][0]] : KLEUR.g, 6, true);
  geluid.weg();
  trilling(20);
  vlucht(b);
  punt(info.punten);
}

function beweeg(b, doelX, doelY, snelheid, dt) {
  const dx = doelX - b.x;
  const dy = doelY - b.y;
  const afstand = Math.hypot(dx, dy);
  if (afstand < 0.5) return true;
  const stap = Math.min(afstand, snelheid * dt);
  b.x += (dx / afstand) * stap;
  b.y += (dy / afstand) * stap;
  if (Math.abs(dx) > 0.3) b.kant = dx < 0 ? -1 : 1;
  return stap >= afstand;
}

function werkBeestjesBij(dt) {
  const m = moeilijk();
  for (const b of S.beestjes) {
    const info = BEESTJES[b.soort];
    b.anim += dt;
    b.raak = Math.max(0, b.raak - dt);
    if (b.schrik > 0) {
      b.schrik -= dt; // de muis staat stil van schrik
      continue;
    }
    if (b.fase === 'loop' || b.fase === 'eet') {
      const v = S.vakken[b.doel];
      if (!heeftGewas(v)) {
        // het gewas is al weg: zoek een ander of ga weg
        const nieuw = vrijDoel();
        if (nieuw === null) vlucht(b);
        else Object.assign(b, { doel: nieuw, fase: 'loop', eet: 0 });
        continue;
      }
      if (b.fase === 'loop') {
        const buitenSnel = buitenTuin(b) ? BUITEN_SNEL : 1;
        if (beweeg(b, v.x + 8 + b.zij * 4, v.y + 10, info.snelheid * m.snel * buitenSnel, dt)) b.fase = 'eet';
      } else {
        b.eet += dt;
        if (Math.random() < dt * 3) stof(v.x + 8, v.y + 7, KLEUR.g, 1);
        if (b.eet >= info.eetTijd * m.eet) {
          Object.assign(v, { fase: 'opgegeten', gewas: null, t: 0 });
          stof(v.x + 8, v.y + 8, KLEUR.G, 8, true);
          zweef('-', v.x + 8, v.y + 3, KLEUR.r);
          vlucht(b);
          b.fase = 'tevreden'; // loopt rustig weg, kan niet meer weggejaagd worden
          verliesHartje();
        }
      }
    } else {
      const snel = (b.fase === 'vlucht' ? info.snelheid * 3 : info.snelheid) * (buitenTuin(b) ? BUITEN_SNEL : 1);
      if (beweeg(b, b.naar.x, b.naar.y, snel * m.snel, dt)) b.weg = true;
    }
  }
  S.beestjes = S.beestjes.filter((b) => !b.weg);

  S.beestjeKlok -= dt;
  const plagen = S.beestjes.filter((b) => b.soort !== 'lieveheersbeestje' && (b.fase === 'loop' || b.fase === 'eet'));
  if (S.beestjeKlok <= 0 && plagen.length < m.maxBeestjes) {
    S.beestjeKlok = nieuwBeestje() ? m.beestjeTussen * rnd(0.7, 1.3) : 0.5;
  }
  if (S.level >= 2) {
    S.lieveKlok -= dt;
    if (S.lieveKlok <= 0) {
      nieuwLieveheersbeestje();
      S.lieveKlok = rnd(14, 24);
    }
  }
}

// ---------- Effecten ----------

function stof(x, y, kleur, aantal, omhoog = false) {
  for (let i = 0; i < aantal; i++) {
    S.deeltjes.push({ x, y, vx: rnd(-14, 14), vy: omhoog ? rnd(-26, -10) : rnd(-10, 4), t: rnd(0.3, 0.6), kleur });
  }
}

function zweef(tekst, x, y, kleur, vertraging = 0) {
  S.zwevers.push({ tekst, x: Math.min(W - 6, Math.max(6, x)), y, kleur, t: -vertraging });
}

/** Geluk met het klavertje vier: een klavertje met een groene x2 onder de punten en wat groene sterretjes. */
function gelukGehad(x, y) {
  zweef('x2', x + 4, y, KLEUR.g, 0.12);
  S.zwevers.at(-1).sprite = 'klaverKlein';
  stof(x, y, KLEUR.g, 6, true);
}

function trilling(ms) {
  if (!geluid.uit && navigator.vibrate) navigator.vibrate(ms);
}

let meldingKlok = null;
function melding(tekst, sprite) {
  meldingEl.replaceChildren();
  if (sprite) {
    const img = document.createElement('img');
    img.src = plaatjeUrl(sprite);
    img.className = 'sprite';
    img.alt = '';
    meldingEl.append(img);
  }
  meldingEl.append(Object.assign(document.createElement('span'), { textContent: tekst }));
  meldingEl.classList.add('zichtbaar');
  clearTimeout(meldingKlok);
  meldingKlok = setTimeout(() => meldingEl.classList.remove('zichtbaar'), 1800);
}

// ---------- Spelverloop ----------

function werkBij(dt) {
  S.tijd += dt;
  werkWeer(dt);
  const level = 1 + Math.floor(S.tijd / LEVEL_DUUR);
  if (level !== S.level) {
    S.level = level;
    melding(`Level ${level}! Alles gaat sneller`);
    geluid.level();
    toonStand();
    if (level === 2) setTimeout(() => toestand === 'spelen' && melding('Pas op: slakken! Tik ze 2x'), 2000);
  }

  for (const v of S.vakken) {
    v.wiebel = Math.max(0, v.wiebel - dt);
    v.t += dt;
    if (v.fase === 'rijp' && S.weer.nu === 'storm') v.t += dt * (1 / WEER.stormRijp - 1); // de storm laat rijpe oogst sneller bederven
    if (v.fase === 'groeit' && v.dorstig) {
      v.t -= dt; // zonder water groeit hij niet
      v.dorstT += dt;
      if (regent() && v.dorstT >= WEER.regenWater) {
        // de regen geeft hem water; geen punten, maar ook geen straf
        Object.assign(v, { dorstig: false, dorstT: 0, laatsteWater: S.tijd });
        stof(v.x + 8, v.y + 4, KLEUR.l, 4);
      } else if (v.dorstT >= moeilijk().dorstTijd) {
        Object.assign(v, { fase: 'rot', t: 0, dorstig: false, verwelkt: stadium(v) });
        zweef('-', v.x + 8, v.y + 3, KLEUR.r);
        verliesHartje();
        if (toestand !== 'spelen') return;
      }
    } else if (v.fase === 'groeit' && v.dorsten.length && v.t / v.groei >= v.dorsten[0]) {
      v.dorsten.shift();
      Object.assign(v, { dorstig: true, dorstT: 0 });
    } else if (v.fase === 'groeit' && v.t >= v.groei) Object.assign(v, { fase: 'rijp', t: 0 });
    else if (v.fase === 'rijp' && v.t >= v.rijp) {
      // te laat geoogst: hij rot
      Object.assign(v, { fase: 'rot', t: 0, verwelkt: null });
      zweef('-', v.x + 8, v.y + 3, KLEUR.r);
      verliesHartje();
      if (toestand !== 'spelen') return;
    }
    else if (v.fase === 'leeg' && v.t >= zaaiPauze(S.level) + v.wacht && S.weer.bliksem?.vak !== v.i) {
      v.wacht = 0;
      zaai(v);
    }
    else if (v.fase === 'rot' && v.t >= 3) Object.assign(v, { fase: 'leeg', gewas: null, t: 0 });
    else if (v.fase === 'opgegeten' && v.t >= 1.2) Object.assign(v, { fase: 'leeg', t: 0 });
  }

  werkBeestjesBij(dt);
  if (toestand !== 'spelen') return;
  werkMuizenBij(dt);
  const geholpen = werkBadkamerBij(S.badkamer, dt, S.vakken, regent());
  if (geholpen) badkamerWater(geholpen);
  const gepikt = werkKipBij(S.kip, dt, S.beestjes, W, H, buiten.rand());
  if (gepikt) kipPikt(gepikt);
  const geplukt = werkMaartenBij(S.maarten, dt, S.vakken, W, buiten.rand(), !S.kat);
  if (geplukt) maartenOogst(geplukt);
  if (S.kip.opReis && S.kip.kip) {
    S.kip.opReis = false;
    melding('Je kip is terug van haar ruimtereis!');
  }
  werkAliens(dt);
  werkEffectenBij(dt);
}

function werkEffectenBij(dt) {
  werkBuiBij(dt);
  for (const d of S.deeltjes) {
    d.t -= dt;
    d.vy += 60 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
  }
  S.deeltjes = S.deeltjes.filter((d) => d.t > 0);
  for (const z of S.zwevers) z.t += dt;
  S.zwevers = S.zwevers.filter((z) => z.t < 0.9);
  S.schud = Math.max(0, S.schud - dt);
}

function tik(x, y) {
  if (toestand !== 'spelen') return;
  geluid.wakker();
  if (S.frenzy) return plukBij(x, y, FRENZY.straalTik);
  // eerst beestjes: die zitten bovenop
  let raak = null;
  let beste = Infinity;
  for (const b of S.beestjes) {
    if (b.fase === 'vlucht' || b.fase === 'tevreden' || b.wachtOpDexter) continue;
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < BEESTJES[b.soort].straal && d < beste) {
      raak = b;
      beste = d;
    }
  }
  // een plaag gaat voor een lieveheersbeestje dat er toevallig naast loopt
  const plaag = S.beestjes.find(
    (b) => b !== raak && b.soort !== 'lieveheersbeestje' && !b.wachtOpDexter && b.fase !== 'vlucht' && b.fase !== 'tevreden' && Math.hypot(b.x - x, b.y - y) < BEESTJES[b.soort].straal,
  );
  if (raak?.soort === 'lieveheersbeestje' && plaag) raak = plaag;
  if (raak) return raakBeestje(raak);
  // de mol schrikt van een tik, maar alleen als je niet op een vakje tikt
  if (!S.vakken.some((v) => x >= v.x && x < v.x + VAK && y >= v.y && y < v.y + VAK) && tikMol(S.mol, x, y)) return geluid.weg();

  const v = S.vakken.find((v) => x >= v.x - 1 && x < v.x + VAK + 1 && y >= v.y - 1 && y < v.y + VAK + 1);
  if (!v) return;
  if (v.fase === 'groeit' && v.dorstig) {
    geefWater(v);
    gieterBuren(v);
  }
  else if (v.fase === 'rijp') oogst(v);
  else if (v.fase === 'rot') {
    stof(v.x + 8, v.y + 9, KLEUR.x, 6);
    Object.assign(v, { fase: 'leeg', gewas: null, t: 0 });
    geluid.opruimen();
  }
  else if (v.fase === 'groeit' && !regent()) teVeelWater(v); // als het regent is het toch al nat
}

// ---------- Tekenen ----------

function teken() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (S.schud > 0) ctx.translate(Math.round(rnd(-1, 1)), Math.round(rnd(-1, 1)));
  ctx.drawImage(gras, 0, 0);
  const knipper = Math.floor(S.tijd * 6) % 2 === 0;

  for (const v of S.vakken) {
    ctx.drawImage(grond, v.x, v.y);
    if (v.fase === 'opgegeten' || v.fase === 'rot') {
      ctx.fillStyle = KLEUR.B;
      ctx.fillRect(v.x + 4, v.y + 9, 8, 3);
    }
    // wiebelen na te veel water, en wuiven in de storm
    const zwaai = Math.round(Math.sin(S.tijd * 7 + v.i * 1.7) * windKracht(S.weer));
    const dx = v.wiebel > 0 ? (Math.floor(v.wiebel * 40) % 2 ? 1 : -1) : zwaai;
    const sx = v.x + 3 + dx;
    const sy = v.y + 2;
    if (v.fase === 'groeit') {
      const deel = v.t / v.groei;
      if (v.dorstig) {
        // slap plantje met een knipperende druppel erboven
        const over = 1 - v.dorstT / moeilijk().dorstTijd;
        ctx.drawImage(plaatje(stadium(v), { rot: over < 0.5 && knipper }), sx, sy + 1);
        if (over > 0.4 || knipper) ctx.drawImage(plaatje('druppel'), v.x + 11, v.y - 1 + (knipper ? 0 : 1));
        balk(v, over, KLEUR.u);
      } else {
        // bruin na te veel water
        ctx.drawImage(plaatje(stadium(v), { bruin: v.teVeel > 0 }), sx, sy);
        balk(v, deel, KLEUR.l);
      }
    } else if (v.fase === 'rijp') {
      const over = 1 - v.t / v.rijp;
      const hup = Math.sin(S.tijd * 10 + v.i) > 0 ? -1 : 0;
      const img = plaatje(v.gewas);
      const groter = (img.width - 10) / 2; // het graan is 14x14: iets naar linksboven, zodat het in het vakje past
      ctx.drawImage(img, sx - groter, sy + hup - groter * 2);
      const kleur = over > 0.6 ? KLEUR.g : over > 0.3 ? KLEUR.y : KLEUR.r;
      if (over > 0.3 || knipper) balk(v, over, kleur);
      if (v.t < VERS_TIJD || v.perfect) ctx.drawImage(plaatje(knipper ? 'glinster' : 'glinsterKlein'), v.x + 11, v.y - 1);
    } else if (v.fase === 'rot') {
      const img = plaatje(v.verwelkt ?? v.gewas, { rot: true });
      const groter = (img.width - 10) / 2;
      ctx.drawImage(img, sx - groter, sy + 1 - groter * 2);
      // vliegje
      const a = S.tijd * 7 + v.i;
      ctx.fillStyle = KLEUR.k;
      ctx.fillRect(Math.round(v.x + 8 + Math.cos(a) * 5), Math.round(v.y + 4 + Math.sin(a * 1.3) * 2), 1, 1);
    }
  }

  if (!S.frenzy) tekenMol(ctx, S.mol);

  for (const b of S.beestjes) {
    tekenBeestje(ctx, b, knipper);
    if (b.fase === 'eet') eetBalk(b);
  }

  if (!S.frenzy) tekenKip(ctx, S.kip);
  if (!S.frenzy) tekenMaarten(ctx, S.maarten);
  if (S.dexter && !S.frenzy) tekenDexter(ctx, S.dexter);
  if (!S.frenzy) tekenBadkamer(ctx, S.badkamer);

  if (S.frenzy) tekenFrenzy(ctx, S.frenzy, W, H, S.tijd + S.frenzyTijd);
  else tekenWeerVeld(ctx, S.weer, H, S.tijd, VAK); // tijdens de frenzy staat het weer stil
  if (S.gym?.klap && !S.frenzy) tekenKlap(ctx, S.gym.klap, W, H);
  tekenBui();
  tekenEffecten(ctx);
}

/** Stofjes en zwevende tekst (+punten); tijdens de frenzy ook op het gras buiten de tuin. */
function tekenEffecten(c) {
  for (const d of S.deeltjes) {
    c.fillStyle = d.kleur;
    c.fillRect(Math.round(d.x), Math.round(d.y), 1, 1);
  }
  for (const z of S.zwevers) {
    if (z.t < 0) continue;
    tekenTekst(c, z.tekst, z.x, z.y - z.t * 10, z.kleur);
    // een plaatje links van de tekst (het klavertje bij Geluk x2)
    if (z.sprite) c.drawImage(plaatje(z.sprite), Math.round(z.x - z.tekst.length * 2 - 8), Math.round(z.y - z.t * 10 - 1));
  }
}

function tekenBeestje(c, b, knipper) {
  if (b.soort === 'muis') return tekenMuis(c, b, knipper);
  const img = plaatje(b.kleur ? `${b.soort}-${b.kleur}` : b.soort);
  const stapje = b.fase === 'eet' ? 0 : Math.floor(b.anim * 8) % 2;
  c.save();
  c.translate(Math.round(b.x), Math.round(b.y - stapje));
  if (b.raak > 0) c.translate(knipper ? 1 : -1, 0);
  if (b.kant < 0 && b.soort !== 'lieveheersbeestje') c.scale(-1, 1);
  c.drawImage(img, -5, -5);
  c.restore();
  if (b.fase === 'vlucht' && b.soort !== 'lieveheersbeestje') tekenTekst(c, '!', b.x, b.y - 12, KLEUR.y);
}

/** De beestjes die nog (of weer) buiten de tuin over het gras lopen; het veld tekent er de tuin overheen. */
function tekenBuiten() {
  const knipper = Math.floor(S.tijd * 6) % 2 === 0;
  buiten.teken((c) => {
    for (const b of S.beestjes) if (b.x < 6 || b.x > W - 6 || b.y > H - 6 || b.y < 6) tekenBeestje(c, b, knipper);
    // ook de kip en Dexter met zijn muis komen van buiten het scherm en gaan er weer heen
    if (!S.frenzy) tekenKip(c, S.kip);
    if (!S.frenzy) tekenMaarten(c, S.maarten);
    if (S.dexter?.fase === 'draag' && !S.frenzy) tekenDexter(c, S.dexter);
    // de frenzy groeit over het hele scherm: het veld tekent het stuk in de tuin, dit canvas het gras eromheen
    if (S.frenzy) {
      tekenFrenzy(c, S.frenzy, W, H, S.tijd + S.frenzyTijd, false);
      tekenEffecten(c);
    }
  });
}

/** Het rode balkje boven een vakje dat wordt opgegeten. */
function eetBalk(b) {
  const v = S.vakken[b.doel];
  const deel = b.eet / (BEESTJES[b.soort].eetTijd * moeilijk().eet);
  ctx.fillStyle = KLEUR.k;
  ctx.fillRect(v.x + 2, v.y, VAK - 4, 2);
  ctx.fillStyle = KLEUR.r;
  ctx.fillRect(v.x + 3, v.y, Math.ceil((VAK - 6) * deel), 1);
}

function balk(v, deel, kleur) {
  const breed = VAK - 6;
  ctx.fillStyle = KLEUR.k;
  ctx.fillRect(v.x + 2, v.y + 13, breed + 2, 2);
  ctx.fillStyle = kleur;
  ctx.fillRect(v.x + 3, v.y + 13, Math.max(1, Math.round(breed * Math.min(1, deel))), 1);
}

// ---------- Scherm en invoer ----------

function pasGrootteAan() {
  const ruimte = $('speelveld').getBoundingClientRect();
  const rand = 4; // een klein beetje lucht aan de zijkant
  const meldingRij = 64;
  const schaal = Math.max(1, Math.min((ruimte.width - rand) / W, (ruimte.height - rand - meldingRij) / (H + KAT_H)));
  bord.style.width = `${Math.floor(W * schaal)}px`;
  bord.style.height = `${Math.floor(H * schaal)}px`;
  kattenpad.style.width = `${Math.floor(W * schaal)}px`;
  kattenpad.style.height = `${Math.floor(KAT_H * schaal)}px`;
  meldingEl.parentElement.style.width = `${Math.floor(W * schaal)}px`;
}
new ResizeObserver(pasGrootteAan).observe($('speelveld'));

const veldPunt = (e) => {
  const r = canvas.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
};
let veegt = false;
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  veegt = true;
  tik(...veldPunt(e));
});
// Tijdens de frenzy pluk je ook door over de trosjes te vegen, over het hele scherm (dus ook op het gras naast de tuin)
document.addEventListener('pointermove', (e) => {
  if (!veegt || !S?.frenzy || toestand !== 'spelen') return;
  for (const ev of e.getCoalescedEvents?.() ?? [e]) plukBij(...veldPunt(ev), FRENZY.straalVeeg);
});
for (const soort of ['pointerup', 'pointercancel']) document.addEventListener(soort, () => (veegt = false));
// met de muis: wie buiten het venster loslaat, veegt niet meer door als hij terugkomt
document.documentElement.addEventListener('pointerleave', () => (veegt = false));
const buitenTik = (e) => e.target.closest?.('button, a, input, .scherm, #bord, #kattenpad, .balk');
// Tijdens de frenzy kun je ook op het gras naast en onder de tuin plukken
document.addEventListener('pointerdown', (e) => {
  if (toestand !== 'spelen' || !S.frenzy || buitenTik(e)) return;
  e.preventDefault();
  veegt = true;
  tik(...veldPunt(e));
});
// Tik op het ruimteschip van de aliens: dat gaat voor alles wat eronder ligt (de kat, de schutting, de tuin)
document.addEventListener('pointerdown', (e) => {
  if (toestand !== 'spelen' || S.frenzy || !S.aliens.schip || e.target.closest?.('button, a, input, .scherm')) return;
  if (!tikSchip(S.aliens, ...veldPunt(e), W)) return;
  e.preventDefault();
  e.stopPropagation();
  redKip();
}, { capture: true });
// Een beestje dat nog buiten de tuin over het gras loopt, kun je ook al wegtikken
document.addEventListener('pointerdown', (e) => {
  if (toestand !== 'spelen' || S.frenzy || buitenTik(e)) return;
  const [x, y] = veldPunt(e);
  if (x >= 0 && x < W && y >= 0 && y < H) return;
  const raak = S.beestjes.some((b) => Math.hypot(b.x - x, b.y - y) < BEESTJES[b.soort].straal);
  if (raak) tik(x, y);
});

// ---------- Vlierbes frenzy ----------

const frenzyBalk = $('frenzyBalk');
const frenzyKlok = $('frenzyKlok');

function startFrenzy() {
  S.frenzy = maakFrenzy(W, H, 1, buiten.gras()); // over het hele scherm, vanaf de schutting tot de randen
  S.plukCombo = 0;
  veegt = false;
  document.body.classList.add('frenzy');
  frenzyBalk.hidden = false;
  frenzyKlok.style.width = '100%';
  melding('Vlierbes frenzy! Tik en veeg over de trosjes', 'vlierbes');
  geluid.frenzy();
  trilling(120);
}

function werkFrenzy(dt) {
  S.frenzyTijd += dt;
  const bezig = werkFrenzyBij(S.frenzy, dt);
  werkEffectenBij(dt);
  frenzyKlok.style.width = `${Math.round(plukOver(S.frenzy) * 100)}%`;
  document.body.classList.toggle('frenzy-groeit', S.frenzy.fase === 'groei');
  if (!bezig) stopFrenzy();
}

function stopFrenzy() {
  const n = S.frenzy.geplukt;
  S.frenzy = null;
  S.volgendeFrenzy = S.tijd + FRENZY_ELKE;
  herstartPlantKlokjes();
  document.body.classList.remove('frenzy', 'frenzy-groeit');
  frenzyBalk.hidden = true;
  melding(n ? `${n} vlierbessen geplukt! Verder met de tuin` : 'De vlierbessen zijn weg. Verder met de tuin', 'vlierbes');
  geluid.level();
}

// Na de frenzy moet je even weer kijken hoe je tuin erbij staat. Daarom beginnen de klokjes opnieuw:
//   groeit met dorst: hij heeft nog steeds dorst, maar je hebt weer de hele tijd om water te geven.
//   rijp:             je hebt weer de hele tijd om te oogsten voordat hij rot.
// Groeien en dorst krijgen gaan gewoon verder waar ze waren.
function herstartPlantKlokjes() {
  for (const v of S.vakken) {
    if (v.fase === 'groeit' && v.dorstig) v.dorstT = 0;
    else if (v.fase === 'rijp') v.t = 0;
  }
}

/** Plukt alle rijpe trosjes rond (x, y): 1 punt per besje, en alles gaat in je voorraad. */
function plukBij(x, y, straal) {
  const raak = pluk(S.frenzy, x, y, straal);
  if (!raak.length) return;
  const aantal = raak.reduce((som, t) => som + t.n, 0);
  S.plukCombo = S.frenzyTijd - S.laatstePluk < PLUK_COMBO_TIJD ? S.plukCombo + 1 : 1;
  S.laatstePluk = S.frenzyTijd;
  // klavertje vier: per pluk kans dat alle besjes dubbel in je voorraad komen
  const dubbel = geluk(S.upgrades.geluk) ? 2 : 1;
  S.geoogst.vlierbes = (S.geoogst.vlierbes ?? 0) + aantal * dubbel;
  bewaarOogst('vlierbes', aantal * dubbel);
  if (dubbel > 1) gelukGehad(x, y + 4);
  for (const t of raak) stof(t.x, t.y, KLEUR.P, 3, true);
  zweef(`+${aantal}`, x, y - 3, raak.length > 1 ? KLEUR.y : KLEUR.w);
  geluid.pluk(S.plukCombo);
  trilling(8);
  punt(aantal);
}

// ---------- Het weer ----------

const weerEl = $('weer');
const regent = () => S.weer.nu !== 'zon';

function toonWeer(nieuw = false) {
  const soort = WEER_SOORTEN[S.weer.nu];
  weerEl.querySelector('img').src = plaatjeUrl(soort.sprite);
  weerEl.setAttribute('aria-label', `Weer: ${soort.naam}`);
  weerEl.title = soort.naam;
  if (nieuw) {
    weerEl.classList.remove('nieuw');
    void weerEl.offsetWidth; // animatie opnieuw starten
    weerEl.classList.add('nieuw');
  }
}

function werkWeer(dt) {
  const w = S.weer;
  S.weerKlok -= dt;
  if (S.weerKlok <= 0) {
    const opties = [];
    for (const [soort, n] of Object.entries(WEER.kans)) {
      if (soort === w.nu || (soort === 'storm' && S.level < WEER.stormVanaf)) continue;
      for (let i = 0; i < n; i++) opties.push(soort);
    }
    const nieuw = kies(opties);
    wisselWeer(w, nieuw);
    S.weerKlok = rnd(...WEER.duur[nieuw]);
    S.bliksemKlok = WEER.overgang + rnd(1, 2.5);
    melding(WEER_MELDING[nieuw], WEER_SOORTEN[nieuw].sprite);
    geluid.weer(nieuw);
    toonWeer(true);
  }
  werkWeerBij(w, dt, H, WEER.overgang);

  // Bliksem: eerst knippert een vakje met een plantje, daarna slaat hij in
  if (w.nu !== 'storm') w.bliksem = null;
  else if (w.bliksem) {
    w.bliksem.t += dt;
    if (w.bliksem.t >= WEER.bliksemWaarschuwing) slaIn();
  } else if ((S.bliksemKlok -= dt) <= 0) {
    const doelen = S.vakken.filter(heeftGewas);
    if (doelen.length) {
      const v = kies(doelen);
      w.bliksem = { vak: v.i, x: v.x + VAK / 2, y: v.y + VAK / 2, t: 0 };
      geluid.rommel();
    }
    S.bliksemKlok = doelen.length ? rnd(...WEER.bliksemElke) : 0.5;
  }
}

function slaIn() {
  const w = S.weer;
  const { vak, x, y } = w.bliksem;
  const v = S.vakken[vak];
  w.bliksem = null;
  slaInBij(w, x, y);
  geluid.donder();
  trilling(150);
  S.schud = 0.3;
  if (heeftGewas(v)) {
    Object.assign(v, { fase: 'opgegeten', gewas: null, t: 0, dorstig: false });
    stof(x, y, KLEUR.y, 6, true);
    stof(x, y + 2, KLEUR.k, 6, true);
    zweef('-', x, v.y + 3, KLEUR.r);
    if (!S.bliksemUitgelegd) melding('Bliksem! Oogst snel als een vakje geel knippert', 'weerStorm');
    S.bliksemUitgelegd = true;
  } else zweef('!', x, v.y + 3, KLEUR.y); // net op tijd geoogst
  // beestjes in de buurt schrikken en rennen weg
  for (const b of S.beestjes) {
    if (b.fase !== 'vlucht' && b.fase !== 'tevreden' && Math.hypot(b.x - x, b.y - y) < 14) vlucht(b);
  }
}

// ---------- De katten op de schutting ----------
// Twee katten (zwart-wit en cyperse) lopen om de beurt boven de tuin langs, nooit over het speelveld.
// Elke keer doet de kat maar één ding: zitten, springen, plassen of graven naar een schat.
// Tik op de kat voor een miauw; tik op een opgegraven schat voor extra punten.

const KAT_H = 20;
const KAT_Y = 6; // bovenkant van de kat; hij staat op de schutting
const SCHUTTING_Y = 14;
const kattenpad = $('kattenpad');
const kctx = kattenpad.getContext('2d');
kattenpad.width = W;
kattenpad.height = KAT_H;
const tekenAchtergrond = maakAchtergrond(kattenpad, W, KAT_H, SCHUTTING_Y); // lucht, schutting en gras lopen door tot de randen van het scherm
const buiten = maakBuiten(canvas, W, H); // beestjes lopen buiten de tuin over het gras het scherm in en uit
const katBuiten = maakBuiten(kattenpad, W, KAT_H); // katten en vogels komen over de schutting en door de lucht het scherm in
const voor = maakBuiten(canvas, W, H, true); // de aliens: bovenop alles
const schutting = (() => {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = KAT_H;
  const k = c.getContext('2d');
  k.fillStyle = KLEUR.l;
  k.fillRect(0, 0, W, KAT_H);
  k.fillStyle = KLEUR.b;
  k.fillRect(0, SCHUTTING_Y, W, KAT_H - SCHUTTING_Y);
  k.fillStyle = KLEUR.B;
  k.fillRect(0, SCHUTTING_Y, W, 1);
  for (let x = 3; x < W; x += 5) k.fillRect(x, SCHUTTING_Y + 1, 1, KAT_H - SCHUTTING_Y - 1);
  k.fillRect(0, SCHUTTING_Y + 3, W, 1);
  return c;
})();

const KAT_ACTIES = ['zit', 'spring', 'plas', 'graaf'];
const ACTIE_DUUR = { zit: 2.5, spring: 0.7, plas: 2, graaf: 2.2 };
const SCHAT_PUNTEN = 15;
// om te testen: spel/?katactie=graaf laat de kat altijd graven
const TEST_ACTIE = KAT_ACTIES.find((a) => a === new URLSearchParams(location.search).get('katactie'));

function werkKatBij(dt) {
  if (S.schat) {
    S.schat.t += dt;
    if (S.schat.t > 5 || S.schat.gepakt > 0.8) S.schat = null;
    else if (S.schat.gepakt) S.schat.gepakt += dt;
  }
  if (S.plasje) {
    S.plasje.t += dt;
    if (S.plasje.t > 6) S.plasje = null;
  }
  const kat = S.kat;
  if (!kat) {
    S.katKlok -= dt;
    if (S.katKlok <= 0 && !S.katten.length) S.katKlok = 10; // nog geen kat gekocht op de markt
    else if (S.katKlok <= 0 && S.dexter) S.katKlok = 3;
    else if (S.katKlok <= 0 && S.maarten.wandel) S.katKlok = 2; // Boer Maarten loopt net achter de schutting // Dexter is in de tuin een muis aan het vangen
    else if (S.katKlok <= 0) {
      const kant = Math.random() < 0.5 ? 1 : -1;
      const r = katBuiten.rand(); // hij begint buiten het scherm en loopt over de schutting naar binnen
      // de gekochte katten komen om de beurt langs
      const soort = S.katten[S.volgendeKat++ % S.katten.length];
      melding(`${KATTEN[soort].naam} komt langs!`);
      S.kat = {
        soort,
        x: kant > 0 ? r.links - 12 : r.rechts,
        y: 0,
        kant,
        fase: 'loop',
        t: 0,
        hartje: 0,
        actie: TEST_ACTIE ?? kies(KAT_ACTIES),
        actieOp: rnd(10, W - 22),
      };
    }
    return;
  }
  kat.t += dt;
  kat.hartje = Math.max(0, kat.hartje - dt);

  if (kat.fase === 'actie') {
    const duur = ACTIE_DUUR[kat.actie];
    if (kat.actie === 'spring') {
      kat.x += kat.kant * 16 * dt;
      kat.y = -Math.round(Math.sin(Math.min(1, kat.t / duur) * Math.PI) * 6);
    }
    if (kat.actie === 'graaf' && Math.random() < dt * 12) {
      const voor = kat.x + (kat.kant > 0 ? 10 : 2);
      S.katStof.push({ x: voor, y: SCHUTTING_Y - 1, vx: -kat.kant * rnd(4, 14), vy: rnd(-18, -8), t: 0.5 });
    }
    if (kat.t >= duur) {
      if (kat.actie === 'graaf') {
        const x = kat.x + (kat.kant > 0 ? 13 : -4);
        S.schat = { x: Math.min(W - 6, Math.max(1, x)), soort: Math.random() < 0.5 ? 'muntje' : 'botje', t: 0, gepakt: 0 };
        geluid.hartje();
      }
      Object.assign(kat, { fase: 'loop', t: 0, y: 0, actie: null });
    }
  } else {
    // boven de tuin wandelt hij rustig, ernaast (op een breed scherm) draaft hij wat sneller
    const bovenTuin = kat.x > -12 && kat.x < W;
    kat.x += kat.kant * (bovenTuin ? 9 : 22) * dt;
    if (kat.actie && Math.abs(kat.x - kat.actieOp) < 0.6) {
      Object.assign(kat, { fase: 'actie', t: 0 });
      if (kat.actie === 'zit') geluid.miauw();
      if (kat.actie === 'spring') geluid.zaai();
      if (kat.actie === 'plas') S.plasje = { x: Math.round(kat.x + (kat.kant > 0 ? 2 : 9)), t: 0 };
    }
    const r = katBuiten.rand();
    if (kat.x < r.links - 14 || kat.x > r.rechts + 2) {
      S.kat = null;
      S.katKlok = rnd(10, 18);
    }
  }

  for (const d of S.katStof) {
    d.t -= dt;
    d.vy += 50 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
  }
  S.katStof = S.katStof.filter((d) => d.t > 0);
}

function katHouding(kat) {
  if (kat.fase === 'actie') {
    if (kat.actie === 'zit') return 'zit';
    if (kat.actie === 'plas') return 'plas';
    if (kat.actie === 'spring') return 'loop2';
    if (kat.actie === 'graaf') return Math.floor(kat.t * 10) % 2 ? 'graaf1' : 'graaf2';
  }
  return Math.floor(kat.t * 6) % 2 ? 'loop2' : 'loop1';
}

function tekenKat() {
  // wat naast de tuin over de schutting loopt of door de lucht vliegt; het kattenpad tekent er boven de tuin overheen
  katBuiten.teken((c) => {
    if (!S.frenzy) tekenMaartenAchter(c, S.maarten, SCHUTTING_Y); // Boer Maarten loopt achter de schutting
    tekenOpSchutting(c);
  });
  kctx.drawImage(schutting, 0, 0);
  if (!S.frenzy) tekenLucht(kctx, S.weer, SCHUTTING_Y, S.tijd);
  tekenAlienLucht(kctx, S.aliens.lucht, 0, 0, W, SCHUTTING_Y, performance.now() / 1000);
  if (!S.frenzy) tekenMaartenAchter(kctx, S.maarten, SCHUTTING_Y);
  if (S.plasje) {
    // een gele druppelstraal langs de schutting en een plasje dat langzaam opdroogt
    const p = S.plasje;
    kctx.fillStyle = KLEUR.y;
    const lengte = Math.min(KAT_H - SCHUTTING_Y, Math.floor(p.t * 6));
    if (p.t < 2) kctx.fillRect(p.x, SCHUTTING_Y, 1, lengte);
    else if (p.t < 4) kctx.fillRect(p.x, SCHUTTING_Y + 2, 1, KAT_H - SCHUTTING_Y - 2);
  }
  tekenVogelverschrikker();
  tekenOpSchutting(kctx);
  const kat = S.kat;
  if (kat) {
    if (kat.hartje > 0) {
      kctx.fillStyle = KLEUR.p;
      const x = Math.round(kat.x) + 5;
      const y = Math.round(kat.hartje * 4);
      kctx.fillRect(x, y, 1, 1);
      kctx.fillRect(x + 2, y, 1, 1);
      kctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  for (const d of S.katStof) {
    kctx.fillStyle = KLEUR.B;
    kctx.fillRect(Math.round(d.x), Math.round(d.y), 1, 1);
  }
  if (S.schat) {
    const s = S.schat;
    const y = Math.round(Math.max(1, SCHUTTING_Y - 6 - s.t * 8)) - (s.gepakt ? Math.round(s.gepakt * 8) : 0);
    if (s.gepakt) tekenTekst(kctx, `+${SCHAT_PUNTEN}`, s.x + 3, Math.max(1, y), KLEUR.y);
    else if (s.t < 4 || Math.floor(s.t * 8) % 2) {
      kctx.drawImage(plaatje(s.soort), s.x, y);
      if (Math.floor(s.t * 4) % 2) {
        kctx.fillStyle = KLEUR.w;
        kctx.fillRect(s.x + 5, y - 1, 1, 1);
      }
    }
  }
}

/** De vogels, de kat en Dexter op weg naar een muis: boven de tuin op het kattenpad, ernaast op katBuiten. */
function tekenOpSchutting(c) {
  tekenVogels(c, S.lucht, KLEUR); // achter de kat langs
  const kat = S.kat;
  if (kat) {
    c.save();
    c.translate(Math.round(kat.x) + (kat.kant < 0 ? 12 : 0), KAT_Y + kat.y - 2); // plaatje heeft 2 rijen ruimte voor de halo
    if (kat.kant < 0) c.scale(-1, 1);
    c.drawImage(katPlaatje(kat.soort, katHouding(kat)), 0, 0);
    c.restore();
  }
  if (S.dexter && opSchutting(S.dexter)) tekenDexterOpSchutting(c, S.dexter, SCHUTTING_Y);
}

// De vogelverschrikker van de markt staat links voor de schutting (rechts staat het weer), met zijn voet op de onderrand.
// Per niveau ziet hij er anders uit (spel-sprites.js). Bij storm waait hij een beetje heen en weer.
const VERSCHRIKKER_UPGRADE = UPGRADES.find((u) => u.id === 'vogelverschrikker');
function tekenVogelverschrikker() {
  const n = S.upgrades.vogelverschrikker;
  if (!n) return;
  const p = plaatje(upgradeSprite(VERSCHRIKKER_UPGRADE, n));
  const wiebel = S.weer.nu === 'storm' && Math.floor(S.tijd * 3) % 2 ? 1 : 0;
  kctx.drawImage(p, 3 + wiebel, KAT_H - p.height);
}

kattenpad.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (toestand !== 'spelen' || S.frenzy) return;
  const r = kattenpad.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * W;
  geluid.wakker();
  const s = S.schat;
  if (s && !s.gepakt && Math.abs(x - (s.x + 3)) < 8) {
    s.gepakt = 0.01;
    geluid.oogst(3);
    trilling(10);
    punt(SCHAT_PUNTEN);
    return;
  }
  if (tikMaarten(S.maarten, x)) {
    geluid.hoi();
    // Achievement Hoi Maarten!: niet midden in het spel vieren, maar op het eindscherm (zoals de aliens)
    S.alienAchievements.push(...telMaarten());
    return;
  }
  const kat = S.kat;
  if (kat && Math.abs(x - (kat.x + 6)) < 10) {
    geluid.miauw();
    kat.hartje = 1;
  }
});

let vorige = 0;
function lus(nu) {
  const dt = Math.min(0.05, (nu - vorige) / 1000 || 0);
  vorige = nu;
  if (toestand === 'spelen') {
    if (S.frenzy) werkFrenzy(dt); // de gewone tuin staat stil
    else {
      werkBij(dt);
      werkKatBij(dt);
      werkVogelsBij(S.lucht, dt, katBuiten.rand(), S.weer.nu !== 'storm'); // bij storm vliegen er geen vogels
      werkMolBij(S.mol, dt);
      werkGym(dt);
      if (toestand === 'spelen' && S.tijd >= S.volgendeFrenzy && !S.aliens.schip) startFrenzy();
    }
  }
  tekenAchtergrond(S?.weer, S?.frenzy, S?.aliens.lucht);
  if (S) {
    tekenBuiten();
    teken();
    tekenKat();
    // het ruimteschip en de lichtbundel liggen over alles heen, van de lucht tot in de tuin; niet bij pauze en eindscherm
    voor.teken((c) => toestand === 'spelen' && !S.frenzy && tekenAliens(c, S.aliens, nu / 1000));
  }
  requestAnimationFrame(lus);
}

// ---------- De gym-knop ----------
// Eén keer per GYM.elke seconden: Jetske doet een paar dingen in één klap, met een topgym alles (zie spel-gym.js).
// De schokgolf doet per vakje en beestje precies wat een tik zou doen, dus punten en oogst tellen gewoon mee.

const gymKnop = $('gymKnop');
const gymTekst = $('gymTekst'); // 'PIM POWER!' groot over het veld zolang Jetske er staat
vulKnop(gymKnop);

function werkGym(dt) {
  if (!S.gym || toestand !== 'spelen') return;
  S.gym.klok = Math.max(0, S.gym.klok - dt);
  toonKnop(gymKnop, S.gym.klok);
  const k = S.gym.klap;
  if (!k) return;
  const bezig = werkKlapBij(k, dt);
  if (k.golf >= 0 && !k.knal) {
    k.knal = true;
    S.schud = 0.3;
    geluid.donder();
    trilling(60);
  }
  if (k.golf >= 0) {
    // De golf doet maar zoveel dingen als de gym aankan (GYM.acties, met upgrades meer); de dichtstbijzijnde eerst.
    const raakt = (x, y) => Math.hypot(x - k.x, y - k.y) <= k.golf;
    const kanNog = () => k.gedaan < GYM.acties;
    for (const v of S.vakken) {
      if (!kanNog()) break;
      if (k.geraakt.has(v) || !raakt(v.x + VAK / 2, v.y + VAK / 2)) continue;
      k.geraakt.add(v);
      if (v.fase === 'groeit' && v.dorstig) geefWater(v);
      else if (v.fase === 'rijp') oogst(v);
      else if (v.fase === 'rot') {
        stof(v.x + 8, v.y + 9, KLEUR.x, 6);
        Object.assign(v, { fase: 'leeg', gewas: null, t: 0 });
      } else continue;
      k.gedaan++;
    }
    for (const b of S.beestjes) {
      if (!kanNog()) break;
      // lieveheersbeestjes zijn vriendjes, die laat de golf met rust
      if (b.soort === 'lieveheersbeestje' || (b.fase !== 'loop' && b.fase !== 'eet') || k.geraakt.has(b) || !raakt(b.x, b.y)) continue;
      k.geraakt.add(b);
      b.schrik = 0;
      verjaag(b);
      k.gedaan++;
    }
    const mol = S.mol;
    if (kanNog() && mol.plek && !k.geraakt.has(mol) && raakt(mol.plek.x, mol.plek.y - 3)) {
      k.geraakt.add(mol);
      tikMol(mol, mol.plek.x, mol.plek.y - 3);
      k.gedaan++;
    }
  }
  if (!bezig) {
    S.gym.klap = null;
    gymTekst.hidden = true;
  }
}

gymKnop.addEventListener('click', () => {
  if (toestand !== 'spelen' || S.frenzy || !S.gym) return;
  geluid.wakker();
  if (S.gym.klok > 0 || S.gym.klap) {
    // nog niet opgeladen: even schudden
    geluid.nee();
    gymKnop.classList.remove('nee');
    void gymKnop.offsetWidth;
    gymKnop.classList.add('nee');
    return;
  }
  S.gym.klap = maakKlap(W / 2, H / 2);
  S.gym.klok = GYM.elke;
  toonKnop(gymKnop, S.gym.klok);
  gymTekst.hidden = false;
  gymTekst.classList.remove('nieuw');
  void gymTekst.offsetWidth; // animatie opnieuw starten
  gymTekst.classList.add('nieuw');
  geluid.kracht();
  trilling(40);
  melding(GYM.acties === Infinity ? 'Jetske komt uit de gym! Alles in één klap' : `Jetske komt uit de gym! ${GYM.acties} dingen in één klap`);
});

function toonStand() {
  scoreEl.textContent = S.score;
  levelEl.textContent = `Level ${S.level}`;
  hartjesEl.replaceChildren();
  const halo = S.tijd < S.haloTot; // Willem heeft net je laatste hartje gered
  for (let i = 0; i < Math.max(S.beginHartjes, S.hartjes); i++) {
    const img = document.createElement('img');
    img.src = hartUrl;
    img.className = `sprite${i < S.hartjes ? '' : ' leeg'}`;
    img.alt = '';
    if (halo && i === S.hartjes - 1) {
      const plekje = Object.assign(document.createElement('span'), { className: 'halo-hart' });
      const ring = Object.assign(document.createElement('img'), { src: haloUrl, className: 'sprite halo', alt: '' });
      plekje.append(ring, img);
      hartjesEl.append(plekje);
    } else hartjesEl.append(img);
  }
  hartjesEl.setAttribute('aria-label', `${S.hartjes} hartjes`);
}

function toon(naam) {
  for (const [n, el] of Object.entries(schermen)) el.hidden = n !== naam;
  gymKnop.hidden = !S?.gym;
  gymTekst.hidden = !S?.gym?.klap || naam !== null;
  document.body.classList.toggle('speelt', naam === null);
}

function start() {
  geluid.wakker();
  document.body.classList.remove('frenzy', 'frenzy-groeit');
  frenzyBalk.hidden = true;
  nieuwSpel();
  toonStand();
  toonWeer();
  toestand = 'spelen';
  toon(null);
  melding('Druppel? Tik het plantje om water te geven!', 'gieter');
}

function pauzeer() {
  if (toestand !== 'spelen') return;
  toestand = 'pauze';
  toon('pauze');
}

function hervat() {
  if (toestand !== 'pauze') return;
  toestand = 'spelen';
  toon(null);
}

function eindeSpel() {
  toestand = 'einde';
  document.body.classList.remove('frenzy', 'frenzy-groeit');
  frenzyBalk.hidden = true;
  geluid.einde();
  const scores = lees('spel.scores', []);
  const oudRecord = lees('spel.highscore', 0) ?? 0;
  const nieuwRecord = S.score > oudRecord;
  const kattenVoor = eigenKatten(); // gekochte katten tellen mee, die zijn niet 'nieuw'
  if (nieuwRecord) bewaar('spel.highscore', S.score);
  // Nieuwe kat vrijgespeeld? Dexter komt bij 3000 punten, Willem bij 5000 (zie KAT_PUNTEN).
  const nieuweKatten = TEST_UNLOCK ?? eigenKatten().filter((k) => !kattenVoor.includes(k));
  // Achievements: record, oogst en beestjes van dit potje tellen mee (spel-achievements.js)
  const nieuweAchievements = [...S.alienAchievements, ...telPotje({ geoogst: S.geoogst, weggejaagd: S.weggejaagd })];
  scores.push({ score: S.score, datum: new Date().toISOString().slice(0, 10) });
  scores.sort((a, b) => b.score - a.score);
  bewaar('spel.scores', scores.slice(0, 5));

  $('eindScore').textContent = S.score;
  $('eindTitel').textContent = nieuwRecord && S.score > 0 ? 'Nieuw record!' : 'Oogst voorbij';
  $('eindTekst').textContent = nieuwRecord && S.score > 0 ? 'Wauw Jetske, dat is je beste ooit!' : `Je record is ${oudRecord}. Nog een keer?`;
  if (nieuweKatten.length) {
    const namen = nieuweKatten.map((k) => KATTEN[k].naam).join(' en ');
    $('eindTekst').textContent += ` ${namen} ${nieuweKatten.length > 1 ? 'komen' : 'komt'} op je boerderij wonen!`;
  }
  toonVolgendeUnlock();
  const oogst = $('eindOogst');
  oogst.replaceChildren();
  const lijst = Object.entries(S.geoogst).sort((a, b) => b[1] - a[1]);
  for (const [naam, aantal] of lijst) {
    const namen = GEWASSEN[naam] ?? GEWAS_NAMEN[naam];
    const li = document.createElement('li');
    const img = document.createElement('img');
    img.src = plaatjeUrl(naam);
    img.className = 'sprite';
    img.alt = '';
    li.append(img, `${aantal} ${aantal === 1 ? namen.naam.toLowerCase() : namen.meer}`);
    oogst.append(li);
  }
  if (S.weggejaagd) {
    const li = document.createElement('li');
    const img = document.createElement('img');
    img.src = plaatjeUrl('luis');
    img.className = 'sprite';
    img.alt = '';
    li.append(img, `${S.weggejaagd} beestjes weggejaagd`);
    oogst.append(li);
  }
  if (!lijst.length && !S.weggejaagd) oogst.append(Object.assign(document.createElement('li'), { textContent: 'Nog niks geoogst' }));
  toonRecords();
  toonOnline();
  setTimeout(() => toestand === 'einde' && toon('einde'), 700);
  // de feestmelding komt net na het eindscherm, eroverheen
  if (nieuweKatten.length) setTimeout(() => toestand === 'einde' && vierUnlocks(nieuweKatten), 1000);
  if (nieuweAchievements.length) setTimeout(() => toestand === 'einde' && vierAchievements(nieuweAchievements), 1000);
}

// Onder 'Nog een keer': hoeveel punten ze in één potje nog tekortkwam voor de volgende kat.
// Verdwijnt als Dexter en Willem allebei al op de boerderij wonen.
function toonVolgendeUnlock() {
  const vak = $('volgendeUnlock');
  const eigen = eigenKatten();
  const volgende = Object.keys(KAT_PUNTEN)
    .filter((k) => !eigen.includes(k))
    .sort((a, b) => KAT_PUNTEN[a] - KAT_PUNTEN[b])[0];
  vak.hidden = !volgende;
  if (!volgende) return;
  const doel = KAT_PUNTEN[volgende];
  const nog = Math.max(1, doel - S.score);
  $('volgendeTekst').textContent = `Nog ${nog.toLocaleString('nl-NL')} punten tot je ${KATTEN[volgende].naam} unlocked!`;
  $('volgendeBalk').style.width = `${Math.min(100, (S.score / doel) * 100)}%`;
}

// ---------- Online highscore ----------

const naamForm = $('naamForm');
const naamVeld = $('naamVeld');
const naamKnop = $('naamKnop');
const naamMelding = $('naamMelding');
const onlineRecords = $('onlineRecords');
let teVersturen = null; // { score, tijd } van het spel dat net klaar is

function toonTop(top, plek = null) {
  if (!top?.length) {
    onlineRecords.hidden = true;
    return;
  }
  vulLijst($('onlineScores'), top, plek);
  onlineRecords.hidden = false;
}

function toonOnline() {
  // speeltijd inclusief de frenzy's; een testpotje (?frenzy=1, ?weer=... of ?gym=1) gaat niet naar de online top 10
  teVersturen = S.score > 0 && !TEST_FRENZY && !TEST_WEER && !TEST_GYM && !TEST_ALIENS ? { score: S.score, tijd: S.tijd + S.frenzyTijd } : null;
  naamForm.hidden = !teVersturen;
  naamForm.querySelector('.naam-rij').hidden = false;
  naamVeld.disabled = naamKnop.disabled = false;
  naamVeld.value = laatsteNaam();
  naamMelding.textContent = '';
  // meteen ruimte vrijhouden voor de top 10, zodat het eindscherm niet verspringt als hij binnenkomt
  vulLeeg($('onlineScores'), 10);
  onlineRecords.hidden = false;
  haalTop().then((top) => toestand === 'einde' && toonTop(top));
}

naamForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const naam = naamVeld.value.trim();
  if (!teVersturen || !naam) return;
  naamVeld.blur();
  naamVeld.disabled = naamKnop.disabled = true;
  naamMelding.textContent = 'Even versturen...';
  const uit = await stuurScore(naam, teVersturen.score, teVersturen.tijd);
  if (uit.fout) {
    naamMelding.textContent = uit.fout;
    naamVeld.disabled = naamKnop.disabled = false;
    return;
  }
  bewaarNaam(naam);
  teVersturen = null;
  naamForm.querySelector('.naam-rij').hidden = true;
  naamMelding.textContent = uit.plek === 1 ? 'Nummer 1 van iedereen!' : uit.plek ? `Je staat op plek ${uit.plek}!` : 'Opgeslagen! Nog net niet in de top 10.';
  toonTop(uit.top, uit.plek);
});

function toonRecords() {
  const record = lees('spel.highscore', 0) ?? 0;
  recordEl.textContent = `Record ${record}`;
  const scores = lees('spel.scores', []);
  for (const id of ['startScores', 'eindScores']) {
    const ol = $(id);
    ol.replaceChildren();
    scores.forEach((s) => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${Number(s.score)}</span><span>${String(s.datum).split('-').reverse().slice(0, 2).join('-')}</span>`;
      ol.append(li);
    });
    ol.closest('.records').hidden = scores.length === 0;
  }
}

const hartUrl = plaatjeUrl('hartje');
const haloUrl = plaatjeUrl('halo');

$('startKnop').addEventListener('click', start);

$('opnieuwKnop').addEventListener('click', start);
$('verderKnop').addEventListener('click', hervat);
$('stopKnop').addEventListener('click', () => {
  toestand = 'einde';
  eindeSpel();
});
$('pauzeKnop').addEventListener('click', () => (toestand === 'pauze' ? hervat() : pauzeer()));
const geluidKnop = $('geluidKnop');
const zetGeluidKnop = () => {
  geluidKnop.textContent = geluid.uit ? 'Geluid uit' : 'Geluid aan';
  geluidKnop.setAttribute('aria-pressed', String(!geluid.uit));
};
geluidKnop.addEventListener('click', () => {
  geluid.zet(!geluid.uit);
  zetGeluidKnop();
});
document.addEventListener('visibilitychange', () => document.hidden && pauzeer());

// Uitleg op het startscherm met de echte plaatjes
for (const img of document.querySelectorAll('img[data-sprite]')) img.src = plaatjeUrl(img.dataset.sprite);

const naamLijst = (n) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} en ${n.at(-1)}` : n[0]);

// Op het startscherm: het gereedschap van de markt dat meehelpt (spel-upgrades.js)
function toonGereedschap() {
  const li = $('gereedschap');
  const eigen = eigenUpgrades();
  li.hidden = !eigen.length;
  // Nog geen gereedschap: niets te tonen (naamLijst([]) geeft undefined en dan crasht het hele spel)
  if (!eigen.length) return li.replaceChildren();
  li.replaceChildren(
    ...eigen.map((u) => Object.assign(document.createElement('img'), { src: plaatjeUrl(upgradeSprite(u)), className: 'sprite', alt: '' })),
    Object.assign(document.createElement('span'), { textContent: `${naamLijst(eigen.map((u) => u.naam.toLowerCase())).replace(/^./, (c) => c.toUpperCase())} ${eigen.length > 1 ? 'helpen' : 'helpt'} je mee` }),
  );
}
toonGereedschap();
window.addEventListener('pageshow', toonGereedschap);

zetGeluidKnop();
nieuwSpel();
toonStand();
toonWeer();
toonRecords();
toon('start');
pasGrootteAan();
requestAnimationFrame(lus);
