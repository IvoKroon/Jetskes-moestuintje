// Heel soms komen er aliens langs die een kip willen stelen. De lucht kleurt een beetje paars, een ruimteschipje
// zweeft boven de kip en trekt haar met een groene lichtbundel langzaam omhoog. Tik je op tijd op het schip,
// dan schrikt het en vliegt het weg: de kip valt fladderend terug en jij krijgt punten.
// Ben je te laat, dan is de kip mee op ruimtereis. Ze komt na een poosje gewoon weer terug (alleen in dit potje
// kom je haar even niet tegen), dus je raakt nooit echt een kip kwijt.
// Alleen als je kippen hebt en er net een kip in de tuin bezig is; nooit tijdens de frenzy of de pauze
// (dan loopt de klok niet). Om te testen: spel/?aliens=1 laat de kip na 3 seconden komen en de aliens meteen
// daarna, en daarna om de 12 seconden opnieuw, ook als je nog geen kippen hebt.
import { KLEUR, tekenTekst } from './spel-sprites.js';
import { boerderijPlaatje } from './spel-boerderij.js';

const rnd = (a, b) => a + Math.random() * (b - a);

export const TEST_ALIENS = new URLSearchParams(location.search).get('aliens') === '1';
const EERSTE = TEST_ALIENS ? [0, 0] : [150, 270]; // seconden spelen tot de aliens voor het eerst kunnen komen
const TUSSEN = TEST_ALIENS ? [12, 12] : [300, 480]; // daarna pas weer na zoveel seconden
export const REIS = TEST_ALIENS ? 10 : 90; // zo lang is een gestolen kip op ruimtereis
export const GERED_PUNTEN = 25;

const KOM = 1.6; // seconden om aan te komen vliegen
const TIL = 8; // zo lang duurt het om de kip helemaal omhoog te trekken: genoeg tijd om te tikken
const SCHIP_B = 17; // breedte van het schip
const RAAK = 13; // zo dichtbij moet je tikken (pixels van het spel), lekker ruim voor de telefoon

export function maakAliens() {
  return { klok: rnd(...EERSTE), schip: null, lucht: 0 };
}

// Een kip die nog met iets bezig is in de tuin (niet al op weg naar huis) en goed te zien is.
const goedeKip = (kip, breed, hoog) =>
  kip && !kip.ontvoerd && (kip.fase === 'ren' || kip.fase === 'pik') && kip.x > 8 && kip.x < breed - 8 && kip.y > 14 && kip.y < hoog;

/**
 * Laat de aliens verder doen. k = S.kip (spel-kip.js), breed en hoog = grootte van de tuin,
 * hoogte = waar het schip zweeft (y van de bovenkant, in pixels van de tuin; negatief = in de lucht erboven).
 * Geeft 'komt', 'gered' of 'gestolen' terug op het moment dat het gebeurt, anders null.
 */
export function werkAliensBij(a, dt, k, breed, hoog, hoogte) {
  const s = a.schip;
  // de lucht kleurt mee zolang het schip er is
  const doel = s && s.fase !== 'weg' ? 1 : 0;
  a.lucht += Math.sign(doel - a.lucht) * Math.min(Math.abs(doel - a.lucht), dt / 1.5);

  if (!s) {
    if (!k.aan) return null;
    a.klok -= dt;
    if (a.klok > 0) return null;
    if (!goedeKip(k.kip, breed, hoog)) {
      a.klok = 0.5; // er is nu geen kip: zo meteen nog eens kijken
      return null;
    }
    const kip = k.kip;
    kip.ontvoerd = true;
    const x = Math.max(SCHIP_B / 2 + 1, Math.min(breed - SCHIP_B / 2 - 1, kip.x));
    const van = kip.x < breed / 2 ? 1 : -1;
    a.schip = { fase: 'kom', t: 0, x: x + van * 70, y: hoogte - 40, vanX: x + van * 70, vanY: hoogte - 40, naarX: x, naarY: hoogte, kip, kipY: kip.y, kipVan: kip.y, vy: 0, vx: 0 };
    a.klok = rnd(...TUSSEN);
    return 'komt';
  }

  s.t += dt;
  const kip = s.kip;

  if (s.fase === 'kom') {
    const p = Math.min(1, s.t / KOM);
    const e = 1 - (1 - p) ** 3; // remt af als hij er bijna is
    s.x = s.vanX + (s.naarX - s.vanX) * e;
    s.y = s.vanY + (s.naarY - s.vanY) * e;
    if (p >= 1) Object.assign(s, { fase: 'trek', t: 0 });
    return null;
  }

  if (s.fase === 'trek') {
    // eerst heel langzaam, dan steeds een beetje sneller
    const p = Math.min(1, s.t / TIL);
    const boven = s.y + 7 + 7; // de pootjes van de kip net onder het schip
    kip.y = s.kipVan + (boven - s.kipVan) * p ** 1.6;
    kip.x += (s.x + Math.sin(s.t * 3) * 1.2 - kip.x) * Math.min(1, dt * 3);
    s.y = s.naarY + Math.round(Math.sin(s.t * 2.5)); // het schip deint een beetje
    if (p >= 1) {
      Object.assign(s, { fase: 'weg', t: 0, buit: true, vx: (s.x < breed / 2 ? -1 : 1) * 10, vy: -4 });
      k.kip = null;
      k.klok = REIS;
      k.opReis = true;
      return 'gestolen';
    }
    return null;
  }

  if (s.fase === 'gered') {
    // de kip valt fladderend terug naar waar ze stond en gaat dan naar huis
    if (s.kipVal) {
      s.kipVal.vy = Math.min(s.kipVal.vy + 90 * dt, 45);
      kip.y = Math.min(s.kipY, kip.y + s.kipVal.vy * dt);
      if (kip.y >= s.kipY) {
        s.kipVal = null;
        kip.ontvoerd = false;
        kip.fase = 'terug';
        kip.t = 0;
        kip.kant = kip.x < breed / 2 ? -1 : 1;
      }
    }
    vlieg(s, dt);
    if (!s.kipVal && s.t > 3) a.schip = null;
    return null;
  }

  // weg, met of zonder kip
  vlieg(s, dt);
  if (s.t > 4) a.schip = null;
  return null;
}

// wegvliegen: steeds sneller, schuin omhoog
function vlieg(s, dt) {
  s.vx *= 1 + 2.2 * dt;
  s.vy -= 70 * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
}

/** Tik op het schip: is het raak (en kan de kip nog gered worden), dan vliegt het weg. */
export function tikSchip(a, x, y, breed) {
  const s = a.schip;
  if (!s || (s.fase !== 'kom' && s.fase !== 'trek')) return false;
  if (Math.hypot(x - s.x, (y - (s.y + 4)) * 0.8) > RAAK) return false;
  const kip = s.kip;
  Object.assign(s, { fase: 'gered', t: 0, schrik: 0.4, vx: (s.x < breed / 2 ? -1 : 1) * 18, vy: -10 });
  // hing de kip al in de lucht? Dan valt ze terug; anders staat ze gewoon nog op de grond
  s.kipVal = kip.y < s.kipY - 0.5 ? { vy: 0 } : null;
  if (!s.kipVal) {
    kip.ontvoerd = false;
    kip.fase = 'terug';
    kip.t = 0;
    kip.kant = kip.x < breed / 2 ? -1 : 1;
  }
  return true;
}

/**
 * Tekent de lichtbundel, de kip die omhoog gaat en het schip.
 * Op een doorzichtig canvas dat over het hele scherm ligt, in pixels van de tuin (spel-buiten.js).
 */
export function tekenAliens(c, a, tijd) {
  const s = a.schip;
  if (!s) return;
  const kip = s.kip;
  const sx = Math.round(s.x);
  const sy = Math.round(s.y);

  if (s.fase === 'trek') tekenBundel(c, sx, sy, Math.round(s.kipVan + 1), tijd, Math.min(1, s.t * 3));

  // de kip die omhoog zweeft of terugvalt, fladderend
  if (kip.ontvoerd && (s.fase === 'trek' || s.fase === 'kom' || s.kipVal)) {
    const fladder = Math.floor(tijd * (s.fase === 'kom' ? 6 : 12)) % 2;
    const naam = s.fase === 'kom' ? 'kip' : fladder ? 'kipVliegOp' : 'kipVliegNeer';
    c.save();
    c.translate(Math.round(kip.x), Math.round(kip.y));
    if (kip.kant < 0) c.scale(-1, 1);
    c.drawImage(boerderijPlaatje(naam), -4, -8);
    c.restore();
    if (s.fase === 'trek' && s.t < 2.5) tekenTekst(c, '!', kip.x, kip.y - 14, KLEUR.y);
  }

  tekenSchip(c, sx, sy, tijd, s);
}

/** De lichtbundel: smal bij het schip (x = midden, y = bovenkant), breder naar onder, met lichte strepen die omhoog lopen. */
export function tekenBundel(c, sx, sy, onder, tijd, aan = 1) {
  for (let y = sy + 7; y < onder; y++) {
    const deel = (y - sy - 7) / Math.max(1, onder - sy - 7);
    const half = Math.round(2 + deel * 5);
    const streep = (((y + Math.floor(tijd * 14)) % 4) + 4) % 4 === 0;
    c.fillStyle = `rgb(150 255 180 / ${(streep ? 0.45 : 0.25) * aan})`;
    c.fillRect(sx - half, y, half * 2 + 1, 1);
  }
}

/**
 * Het schipje: een glazen koepel met een groen alientje erin op een zilveren schotel met knipperlampjes.
 * x = midden, y = bovenkant; s.fase 'trek' = straler aan, 'gered' (eerste halve seconde, s.t) = alientje schrikt.
 */
export function tekenSchip(c, x, y, tijd, s) {
  const l = x - 8; // links; het schip is 17 breed en x is het midden
  const rij = (dx, dy, breed, kleur) => {
    c.fillStyle = kleur;
    c.fillRect(l + dx, y + dy, breed, 1);
  };
  const schrik = s.fase === 'gered' && s.t < 0.5;
  // koepel
  rij(6, 0, 5, '#bde9e0');
  rij(5, 1, 7, '#bde9e0');
  rij(5, 2, 7, '#bde9e0');
  c.fillStyle = KLEUR.w;
  c.fillRect(l + 6, y + 1, 1, 1);
  // het alientje: groen kopje met grote zwarte ogen (rond van schrik als je tikt)
  c.fillStyle = KLEUR.g;
  c.fillRect(l + 7, y + 1, 3, 2);
  c.fillStyle = KLEUR.k;
  c.fillRect(l + 7, y + 1, 1, schrik ? 2 : 1);
  c.fillRect(l + 9, y + 1, 1, schrik ? 2 : 1);
  // schotel
  rij(2, 3, 13, KLEUR.s);
  rij(0, 4, 17, '#8b9bb4');
  rij(2, 5, 13, KLEUR.n);
  // lampjes die rondlopen
  const kleuren = [KLEUR.y, KLEUR.r, KLEUR.g];
  for (let i = 0; i < 5; i++) {
    c.fillStyle = kleuren[(i + Math.floor(tijd * 6)) % 3];
    c.fillRect(l + 2 + i * 3, y + 4, 1, 1);
  }
  // de straler onderin, groen als de bundel aan staat
  rij(6, 6, 5, s.fase === 'trek' && Math.floor(tijd * 8) % 2 ? '#96ffb4' : KLEUR.n);
}

// hash zodat elk sterretje steeds op dezelfde plek staat, op de achtergrond en boven de tuin precies gelijk
const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * De lucht als de aliens er zijn: een paarse gloed met hier en daar een groen of wit twinkelend sterretje.
 * l = hoe sterk (0 tot 1). Het stuk lucht in ctx loopt van (0, 0) tot (breed, hoog);
 * links en boven zeggen waar daarin de linkerbovenhoek van het kattenpad ligt.
 */
export function tekenAlienLucht(ctx, l, links, boven, breed, hoog, tijd) {
  if (l <= 0) return;
  ctx.fillStyle = `rgb(110 40 160 / ${0.35 * l})`;
  ctx.fillRect(0, 0, breed, hoog);
  if (l < 0.4) return;
  for (let y = 0; y < hoog - 2; y++) {
    for (let x = 0; x < breed; x++) {
      const h = hash(x - links + 7, y - boven + 3);
      if (h > 0.012) continue;
      if (Math.floor(tijd * 3 + h * 900) % 4 === 0) continue; // twinkelen
      ctx.fillStyle = h < 0.005 ? '#96ffb4' : KLEUR.w;
      ctx.globalAlpha = Math.min(1, (l - 0.4) * 2);
      ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}
