// Boer Maarten: een vrolijke boer met een kale kruin, grijs haar opzij, een ronde bril en een brede glimlach.
// Hij doet twee dingen in het tuinspel:
//   1. Wandelen: af en toe loopt hij achter de schutting langs (je ziet zijn hoofd erboven) en zwaait even.
//      Tik op hem voor een 'hoi'.
//   2. Helpen: af en toe komt hij van de rand van het scherm de tuin in, oogst een rijpe plant voor je
//      (de plant die het eerst zou rotten) en houdt hem trots omhoog. Je krijgt de gewone oogstpunten.
//      Hij laat nooit iets rotten en kost nooit een hartje: tik je de plant zelf eerder, dan zoekt hij een andere
//      of loopt hij gewoon weer weg.
// Dit bestand doet Maarten zelf (lopen, tekenen); spel.js oogst echt (zie maartenOogst daar).
// Om te testen: spel/?maarten=1 laat hem na 2 seconden wandelen en na 6 seconden helpen, en daarna steeds snel weer.
import { KLEUR, plaatje } from './spel-sprites.js';

const rnd = (a, b) => a + Math.random() * (b - a);

export const TEST_MAARTEN = new URLSearchParams(location.search).get('maarten') === '1';
export const MAARTEN = {
  helpEerste: TEST_MAARTEN ? [6, 6] : [35, 50], // seconden spelen tot hij voor het eerst komt helpen
  helpTussen: TEST_MAARTEN ? [10, 12] : [55, 85], // daarna weer na zoveel seconden
  wandelEerste: TEST_MAARTEN ? [2, 2] : [12, 20], // tot hij voor het eerst achter de schutting langsloopt
  wandelTussen: TEST_MAARTEN ? [5, 7] : [30, 50],
  loop: 26, // pixels per seconde in de tuin
  snel: 65, // buiten de tuin (op een breed scherm) stapt hij flink door
  wandel: 13, // achter de schutting slentert hij
  buk: 0.45, // zo lang bukt hij voor hij de plant plukt
  trots: 1.1, // zo lang houdt hij de oogst omhoog
  zwaai: 1.3, // zo lang zwaait hij achter de schutting
};

// ---------- Het plaatje ----------
// 11 breed en 20 hoog, van voren. Eigen kleuren bovenop KLEUR.
const KLEUREN = {
  S: '#f2b48c', // huid
  Z: '#d08a68', // schaduw: oren en neus
  L: '#ffd9bd', // glimmende kale kruin
  s: '#d4dbe6', // grijs-wit haar opzij
  E: '#9fc3e6', // glazen van de bril
  U: '#3d6bb3', // blauwe overall
  N: '#2a4a80', // donkerblauw: zakje
  G: KLEUR.G, // groene laarzen
  w: KLEUR.w, // wit T-shirt
  k: KLEUR.k, // bril en mond
  y: KLEUR.y, // knoopjes
  b: '#c08a4a', // mandje
  B: KLEUR.b,
};

const HOOFD = [
  '...SSSSS...',
  '..SSLSSSS..',
  '.sSLSSSSSs.',
  '.sSkSSSkSs.',
  'ZskEkkkEksZ',
  '.sSkSSSkSs.',
  '.sSSSZSSSs.',
  '..SkwwwkS..',
  '...SSSSS...',
];
const LIJF = [
  '...wSSSw...',
  '.wwUwwwUww.',
  'wwwUyUyUwww',
  'wUUUUUUUUUw',
  'SUUUNNNUUUS',
  '.UUUNNNUUU.',
  '..UUUUUUU..',
];
const BENEN = [
  ['..UUU.UUU..', '..UUU.UUU..', '..GGG.GGG..', '.GGGG.GGGG.'], // staan
  ['..UUU.UUU..', '..GGG.UUU..', '.GGGG.GGG..', '......GGGG.'], // stapje (linkerbeen omhoog)
  ['..UUU.UUU..', '..UUU.GGG..', '..GGG.GGGG.', '.GGGG......'], // stapje (rechterbeen omhoog)
];
// armen omhoog: om te zwaaien of de oogst trots op te houden
const ARMEN_OP = (rijen) => rijen.map((rij, y) => {
  const zet = (r, t) => t + r.slice(1, -1) + t;
  if (y === 2 || y === 3) return zet(rij, 'S');
  if (y >= 4 && y <= 10) return zet(rij, 'w');
  if (y >= 11 && y <= 13) return zet(rij, '.');
  return rij;
});

const MAND = ['.BBB.', 'B...B', 'bbbbb', 'BbBbB', '.bbb.'];
const BALLON = ['.wwwwwww.', 'wwwwwwwww', 'wwpwwwpww', 'wpppwpppw', 'wwpppppww', 'wwwpppwww', '.wwwpwww.', '..ww.....', '.w.......'];

function maak(raster) {
  const c = document.createElement('canvas');
  c.width = Math.max(...raster.map((r) => r.length));
  c.height = raster.length;
  const ctx = c.getContext('2d');
  raster.forEach((rij, y) => [...rij].forEach((t, x) => {
    const kleur = KLEUREN[t] ?? KLEUR[t];
    if (t === '.' || !kleur) return;
    ctx.fillStyle = kleur;
    ctx.fillRect(x, y, 1, 1);
  }));
  return c;
}

const PLAATJES = {
  staan: maak([...HOOFD, ...LIJF, ...BENEN[0]]),
  stap1: maak([...HOOFD, ...LIJF, ...BENEN[1]]),
  stap2: maak([...HOOFD, ...LIJF, ...BENEN[2]]),
  juich: maak(ARMEN_OP([...HOOFD, ...LIJF, ...BENEN[0]])),
  mand: maak(MAND),
  ballon: maak(BALLON),
};
export const MAARTEN_BREED = 11;
export const MAARTEN_HOOG = 20;

/** Voor de uitleg of de markt: Maarten als los plaatje (canvas). */
export const maartenPlaatje = (houding = 'staan') => PLAATJES[houding];

// ---------- Spelstand ----------

export function maakMaarten() {
  return {
    help: null, // Maarten in de tuin
    wandel: null, // Maarten achter de schutting
    helpKlok: rnd(...MAARTEN.helpEerste),
    wandelKlok: rnd(...MAARTEN.wandelEerste),
    uitgelegd: false,
    keer: 0, // zo vaak heeft hij geholpen in dit potje
  };
}

// De plant waar hij heen gaat: de rijpe plant die het eerst zou rotten.
function kiesPlant(vakken) {
  const rijp = vakken.filter((v) => v.fase === 'rijp');
  if (!rijp.length) return null;
  return rijp.reduce((a, c) => (c.rijp - c.t < a.rijp - a.t ? c : a));
}

// Waar hij gaat staan: naast het vakje, met zijn hand bij de plant. Zijn voeten staan onderaan het vakje.
const plek = (v, kant) => ({ x: kant > 0 ? v.x - 2 : v.x + 18, y: v.y + 16 });

/**
 * Laat Maarten verder doen. Geeft het vakje terug op het moment dat hij het oogst, anders null.
 * vakken = S.vakken, breed = breedte van de tuin,
 * rand = { links, rechts }: de randen van het scherm (spel-buiten.js).
 * magWandelen: false als er net een kat over de schutting loopt.
 */
export function werkMaartenBij(m, dt, vakken, breed, rand, magWandelen = true) {
  werkWandelBij(m, dt, breed, rand, magWandelen);
  const h = m.help;
  if (!h) {
    if (m.wandel) return null; // eerst klaar met wandelen
    m.helpKlok -= dt;
    if (m.helpKlok > 0) return null;
    const v = kiesPlant(vakken);
    if (!v) {
      m.helpKlok = 1; // nog niks rijp: zo meteen nog eens kijken
      return null;
    }
    const kant = v.x + 8 < breed / 2 ? 1 : -1; // van de kant die het dichtst bij is
    const p = plek(v, kant);
    m.help = { fase: 'komt', t: 0, v, kant, x: kant > 0 ? rand.links - 6 : rand.rechts + 6, y: p.y, gewas: null };
    m.helpKlok = rnd(...MAARTEN.helpTussen);
    return null;
  }

  h.t += dt;
  if (h.fase === 'komt') {
    // is de plant al geoogst of verrot? Dan een andere, of weer naar huis
    if (h.v.fase !== 'rijp') {
      const ander = kiesPlant(vakken);
      if (!ander) return naarHuis(h, breed), null;
      h.v = ander;
    }
    const doel = plek(h.v, h.kant);
    const dx = doel.x - h.x;
    const dy = doel.y - h.y;
    const afstand = Math.hypot(dx, dy);
    if (afstand < 1) {
      Object.assign(h, { fase: 'buk', t: 0, x: doel.x, y: doel.y, kant: h.v.x + 8 > doel.x ? 1 : -1 });
      return null;
    }
    const inTuin = h.x > -4 && h.x < breed + 4;
    const stap = Math.min(afstand, (inTuin ? MAARTEN.loop : MAARTEN.snel) * dt);
    h.x += (dx / afstand) * stap;
    h.y += (dy / afstand) * stap;
    if (Math.abs(dx) > 0.5) h.kant = dx < 0 ? -1 : 1;
    return null;
  }
  if (h.fase === 'buk') {
    if (h.t < MAARTEN.buk) return null;
    if (h.v.fase !== 'rijp') return naarHuis(h, breed), null; // net door de speler zelf geoogst
    Object.assign(h, { fase: 'trots', t: 0, gewas: h.v.gewas });
    m.keer++;
    return h.v;
  }
  if (h.fase === 'trots') {
    if (h.t >= MAARTEN.trots) naarHuis(h, breed);
    return null;
  }
  // terug naar de rand van het scherm
  const inTuin = h.x > -4 && h.x < breed + 4;
  h.x += h.kant * (inTuin ? MAARTEN.loop : MAARTEN.snel) * dt;
  if (h.x < rand.links - 8 || h.x > rand.rechts + 8) m.help = null;
  return null;
}

function naarHuis(h, breed) {
  h.fase = 'terug';
  h.t = 0;
  h.kant = h.x < breed / 2 ? -1 : 1;
}

function werkWandelBij(m, dt, breed, rand, magWandelen) {
  const w = m.wandel;
  if (!w) {
    if (m.help) return;
    m.wandelKlok -= dt;
    if (m.wandelKlok > 0) return;
    if (!magWandelen) {
      m.wandelKlok = 2;
      return;
    }
    const kant = Math.random() < 0.5 ? 1 : -1;
    m.wandel = { x: kant > 0 ? rand.links - 6 : rand.rechts + 6, kant, t: 0, fase: 'loop', zwaaiOp: rnd(14, breed - 14), hoi: 0 };
    m.wandelKlok = rnd(...MAARTEN.wandelTussen);
    return;
  }
  w.t += dt;
  w.hoi = Math.max(0, w.hoi - dt);
  if (w.fase === 'zwaai') {
    if (w.t >= MAARTEN.zwaai) Object.assign(w, { fase: 'loop', t: 0, zwaaiOp: null });
    return;
  }
  const bovenTuin = w.x > -6 && w.x < breed + 6;
  w.x += w.kant * (bovenTuin ? MAARTEN.wandel : MAARTEN.snel * 0.6) * dt;
  if (w.zwaaiOp != null && Math.abs(w.x - w.zwaaiOp) < 0.6) Object.assign(w, { fase: 'zwaai', t: 0 });
  if (w.x < rand.links - 8 || w.x > rand.rechts + 8) m.wandel = null;
}

/** Tik op Maarten achter de schutting (x in pixels van het spel): hij zwaait terug. Geeft true als je hem raakte. */
export function tikMaarten(m, x) {
  const w = m.wandel;
  if (!w || Math.abs(x - w.x) > 7) return false;
  Object.assign(w, { fase: 'zwaai', t: 0, hoi: 1.4 });
  return true;
}

// ---------- Tekenen ----------

function houding(fase, t) {
  if (fase === 'trots' || fase === 'zwaai') return 'juich';
  if (fase === 'buk') return 'staan';
  const stap = Math.floor(t * 7) % 4;
  return stap === 1 ? 'stap1' : stap === 3 ? 'stap2' : 'staan';
}

// x, y = waar zijn voeten staan (midden onder)
export function tekenMan(ctx, x, y, kant, fase, t, mand) {
  const img = PLAATJES[houding(fase, t)];
  const links = Math.round(x) - 5;
  const top = Math.round(y) - MAARTEN_HOOG;
  if (fase === 'buk') {
    // bukken: zijn bovenlijf zakt 3 pixels, de laarzen blijven staan
    ctx.drawImage(img, 0, 0, MAARTEN_BREED, 16, links, top + 3, MAARTEN_BREED, 16);
    ctx.drawImage(img, 0, 18, MAARTEN_BREED, 2, links, top + 18, MAARTEN_BREED, 2);
  } else {
    const hup = fase !== 'trots' && fase !== 'zwaai' && houding(fase, t) !== 'staan' ? 1 : 0;
    ctx.drawImage(img, links, top - hup);
  }
  // het mandje hangt aan de hand aan de kant waar hij heen loopt (niet als hij zijn armen omhoog heeft)
  if (mand && houding(fase, t) !== 'juich') {
    const zak = fase === 'buk' ? 3 : 0;
    ctx.drawImage(PLAATJES.mand, kant > 0 ? links + 9 : links - 3, top + 13 + zak);
  }
}

// Een wit ballonnetje met een roze hartje, rechtsboven (of linksboven) van zijn hoofd.
export function tekenBallon(ctx, x, y, kant) {
  const b = PLAATJES.ballon;
  ctx.save();
  if (kant < 0) {
    ctx.translate(Math.round(x) - 4, Math.round(y));
    ctx.scale(-1, 1);
    ctx.drawImage(b, 0, 0);
  } else ctx.drawImage(b, Math.round(x) + 4, Math.round(y));
  ctx.restore();
}

/** Maarten in de tuin (of op het gras ernaast, op het canvas eromheen). */
export function tekenMaarten(ctx, m) {
  const h = m.help;
  if (!h) return;
  tekenMan(ctx, h.x, h.y, h.kant, h.fase, h.t, true);
  if (h.fase === 'trots' && h.gewas) {
    // de oogst trots boven zijn hoofd
    const img = plaatje(h.gewas);
    ctx.drawImage(img, Math.round(h.x) - Math.round(img.width / 2), Math.round(h.y) - MAARTEN_HOOG - img.height + 3);
  }
  // het hartje pas als hij wegloopt, anders zit het de oogst en de punten in de weg
  if (h.fase === 'terug' && h.t < 1.2) tekenBallon(ctx, h.x + 3 * h.kant, h.y - MAARTEN_HOOG - 2, h.kant);
}

/**
 * Maarten achter de schutting: alleen wat boven de schutting uitkomt (hoofd en schouders).
 * schuttingY = bovenkant van de schutting, onder = hoogte van het kattenpad.
 */
export function tekenMaartenAchter(ctx, m, schuttingY) {
  const w = m.wandel;
  if (!w) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-2000, -2000, 4000, 2000 + schuttingY);
  ctx.clip();
  tekenMan(ctx, w.x, schuttingY + 10, w.kant, w.fase, w.t, false);
  ctx.restore();
  if (w.hoi > 0 || w.fase === 'zwaai') tekenBallon(ctx, w.x + 4 * w.kant, 0, w.kant);
}
