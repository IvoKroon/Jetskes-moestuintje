// De kippen helpen mee: heb je kippen op de boerderij (gekocht op de markt), dan rent er af en toe
// een kip de tuin in die een luis of slak oppikt. Ongeveer eens per 40 seconden, dus het helpt een beetje
// maar je moet zelf nog steeds jagen. Muizen zijn te groot en lieveheersbeestjes zijn vriendjes: die laat ze met rust.
// Dit bestand doet de kip zelf (lopen, pikken, tekenen); spel.js geeft de bonus (zie kipPikt daar).
// Om te testen: spel/?kippen=1 laat de kip na 3 seconden komen en daarna om de 6 seconden,
// ook als je nog geen kippen hebt.
import { KLEUR } from './spel-sprites.js';
import { boerderijPlaatje } from './spel-boerderij.js';

const rnd = (a, b) => a + Math.random() * (b - a);

// (spel/?aliens=1 doet dat ook, zodat de aliens snel een kip hebben om te stelen)
const vlag = new URLSearchParams(location.search);
export const TEST_KIP = vlag.get('kippen') === '1' || vlag.get('aliens') === '1';
const EERSTE = TEST_KIP ? [3, 3] : [20, 30]; // seconden spelen tot de eerste kip
const TUSSEN = TEST_KIP ? [6, 6] : [35, 50]; // daarna weer na zoveel seconden

const REN = 42; // pixels per seconde als ze op het beestje afrent
const TERUG = 26; // en rustig terug naar huis
const PIK = 0.3; // na zoveel seconden pikken is het beestje op
const KLAAR = 0.75; // dan nog even nagenieten

// Alleen deze beestjes lust een kip, en alleen als ze nog in de tuin bezig zijn.
const lekker = (b) => (b.soort === 'luis' || b.soort === 'slak') && (b.fase === 'loop' || b.fase === 'eet') && !b.weg;

/** aan = heeft ze kippen (of staat de test aan). */
export function maakKip(aan) {
  return { aan: aan || TEST_KIP, klok: rnd(...EERSTE), kip: null, uitgelegd: false };
}

// Het beestje waar de kip het snelst moet zijn: eerst die al aan het eten zijn, dan wie het verst is.
// Alleen beestjes die al echt in de tuin zijn, anders pikt ze hem op voordat je de kip ziet.
function kiesBeestje(beestjes, breed, hoog) {
  const lijst = beestjes.filter((b) => lekker(b) && b.x > 12 && b.x < breed - 12 && b.y > 8 && b.y < hoog - 4);
  if (!lijst.length) return null;
  return lijst.reduce((a, c) => ((c.fase === 'eet') * 10 + (c.eet ?? 0) > (a.fase === 'eet') * 10 + (a.eet ?? 0) ? c : a));
}

/**
 * Laat de kip verder doen. Geeft het beestje terug op het moment dat ze het oppikt, anders null.
 * beestjes = S.beestjes, breed en hoog = grootte van de tuin,
 * rand = { links, rechts }: de randen van het scherm (spel-buiten.js), daar komt ze vandaan en gaat ze weer heen.
 */
export function werkKipBij(k, dt, beestjes, breed, hoog, rand) {
  if (!k.aan) return null;
  const kip = k.kip;
  if (!kip) {
    k.klok -= dt;
    if (k.klok > 0) return null;
    const doel = kiesBeestje(beestjes, breed, hoog);
    if (!doel) {
      k.klok = 1; // niks te pikken: zo meteen nog eens kijken
      return null;
    }
    // ze komt van de kant die het dichtst bij is, van buiten het scherm
    const links = doel.x < breed / 2;
    k.kip = { fase: 'ren', t: 0, doel, x: links ? rand.links : rand.rechts, y: doel.y + 2, kant: links ? 1 : -1, veren: [] };
    k.klok = rnd(...TUSSEN);
    return null;
  }

  if (kip.ontvoerd) return null; // de aliens hebben haar in hun lichtbundel (spel-aliens.js)
  kip.t += dt;
  for (const v of kip.veren) {
    v.t -= dt;
    v.vy += 40 * dt;
    v.x += v.vx * dt;
    v.y += v.vy * dt;
  }
  kip.veren = kip.veren.filter((v) => v.t > 0);

  if (kip.fase === 'ren') {
    // is het beestje al weg (weggejaagd of klaar met eten)? Dan een ander, of terug naar huis
    if (!lekker(kip.doel)) {
      const ander = kiesBeestje(beestjes, breed, hoog);
      if (ander) kip.doel = ander;
      else return naarHuis(kip, breed), null;
    }
    const b = kip.doel;
    // ze gaat naast het beestje staan, met haar snavel erbij
    const doelX = b.x - kip.kant * 6;
    const doelY = b.y + 2;
    const dx = doelX - kip.x;
    const dy = doelY - kip.y;
    const afstand = Math.hypot(dx, dy);
    if (afstand < 2.5) {
      kip.fase = 'pik';
      kip.t = 0;
      if (Math.abs(b.x - kip.x) > 0.5) kip.kant = b.x < kip.x ? -1 : 1;
      b.schrik = PIK + 0.2; // het beestje staat stokstijf: hij ziet de kip
      return null;
    }
    const stap = Math.min(afstand, REN * dt);
    kip.x += (dx / afstand) * stap;
    kip.y += (dy / afstand) * stap;
    if (Math.abs(dx) > 1) kip.kant = dx < 0 ? -1 : 1;
    return null;
  }

  if (kip.fase === 'pik') {
    const eerder = kip.t - dt;
    if (eerder < PIK && kip.t >= PIK) {
      const b = kip.doel;
      if (!lekker(b)) return null; // net weggejaagd door de speler: dan pikt ze in de lucht
      b.weg = true;
      for (let i = 0; i < 5; i++) {
        kip.veren.push({ x: b.x, y: b.y, vx: rnd(-14, 14), vy: rnd(-20, -8), t: rnd(0.3, 0.6), kleur: i % 2 ? KLEUR.g : KLEUR.w });
      }
      return b;
    }
    if (kip.t >= KLAAR) naarHuis(kip, breed);
    return null;
  }

  // terug naar huis, met een vrolijk huppeltje
  kip.x += kip.kant * TERUG * dt;
  if (kip.x < rand.links - 4 || kip.x > rand.rechts + 4) k.kip = null;
  return null;
}

function naarHuis(kip, breed) {
  kip.fase = 'terug';
  kip.t = 0;
  kip.kant = kip.x < breed / 2 ? -1 : 1;
}

/** De kip in de tuin. */
export function tekenKip(ctx, k) {
  const kip = k.kip;
  if (!kip || kip.ontvoerd) return; // in de lichtbundel tekent spel-aliens.js haar
  for (const v of kip.veren) {
    ctx.fillStyle = v.kleur;
    ctx.fillRect(Math.round(v.x), Math.round(v.y), 1, 1);
  }
  let naam = 'kip';
  let hup = 0;
  if (kip.fase === 'pik') naam = kip.t < KLAAR - 0.15 && Math.floor(kip.t * 10) % 2 === 0 ? 'kipPik' : 'kip';
  else {
    const stapje = Math.floor(kip.t * (kip.fase === 'ren' ? 12 : 8)) % 2;
    hup = stapje;
    // rennen = fladderen met de vleugels
    if (kip.fase === 'ren') naam = stapje ? 'kipVliegOp' : 'kipVliegNeer';
  }
  ctx.save();
  ctx.translate(Math.round(kip.x), Math.round(kip.y) - hup);
  if (kip.kant < 0) ctx.scale(-1, 1);
  // de kip is 8x8 en kijkt naar rechts; x, y is waar haar pootjes staan
  ctx.drawImage(boerderijPlaatje(naam), -4, -8);
  ctx.restore();
}
