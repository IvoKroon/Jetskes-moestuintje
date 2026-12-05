// Muizen en Dexter.
// Een muis is een vijand, net als de luis en de slak: hij rent naar een plantje en eet het op.
// Tik hem 2x om hem weg te jagen; na de eerste tik schrikt hij en ziet hij er anders uit.
// Heb je Dexter (de cyperse kat), dan springt die af en toe van de schutting en vangt de muis.
// Dit bestand doet de plaatjes van de muis en alles van Dexter in de tuin;
// spel.js laat de muis lopen (als beestje) en zegt wanneer hij komt (de tijden staan daar bovenin).
import { KLEUR, katPlaatje, tekenTekst } from './spel-sprites.js';

const rnd = (a, b) => a + Math.random() * (b - a);

const MUIS_KLEUR = {
  M: '#9b9aa8', // grijze vacht
  m: '#6c6b7a', // donker grijs (oortjes, rug)
  c: '#d8d4dc', // lichte buik
  p: KLEUR.p, // oortje, neusje en staart
  k: KLEUR.k,
  w: KLEUR.w,
};

// De muis kijkt naar rechts, 10 breed en 6 hoog. De staart krult links omlaag.
const MUIS = {
  loop1: [
    '..........',
    '......mm..',
    '..mmmmmpm.',
    '.MMMMMMMkM',
    'pMcccMMMMp',
    'p.k...k...',
  ],
  loop2: [
    '..........',
    '......mm..',
    '..mmmmmpm.',
    '.MMMMMMMkM',
    'pMcccMMMMp',
    '.p..k...k.',
  ],
  // geschrokken: grote rechtopstaande oren, haren overeind, ogen wijd open, staart recht omhoog
  schrik1: [
    'p....m.m..',
    'p.m.mmpmp.',
    'pMmMmMMMMM',
    '.MMMMMMwkM',
    '.MccccMMMp',
    '..k.k..k.k',
  ],
  schrik2: [
    'p....m.m..',
    'p.m.mmpmp.',
    'pMmMmMMMMM',
    '.MMMMMMwkM',
    '.MccccMMMp',
    '.k.k..k.k.',
  ],
};

// Een gevangen muis, aan zijn nekvel in Dexters bek: 5 breed, 7 hoog
const BUNGEL = ['.mm..', 'mMMk.', '.MMMp', '.Mcc.', '.k.k.', '..p..', '..p..'];

function maakPlaatje(raster) {
  const c = document.createElement('canvas');
  c.width = raster[0].length;
  c.height = raster.length;
  const ctx = c.getContext('2d');
  raster.forEach((rij, y) => [...rij].forEach((teken, x) => {
    if (!MUIS_KLEUR[teken]) return;
    ctx.fillStyle = MUIS_KLEUR[teken];
    ctx.fillRect(x, y, 1, 1);
  }));
  return c;
}

let plaatjes = null;
const maakPlaatjes = () => ({
  ...Object.fromEntries(Object.entries(MUIS).map(([naam, r]) => [naam, maakPlaatje(r)])),
  bungel: maakPlaatje(BUNGEL),
});

/** Een plaatje van de muis (loop1, loop2, schrik1, schrik2 of bungel), kijkt naar rechts. Ook voor de boerderij. */
export function muisPlaatje(naam) {
  plaatjes ??= maakPlaatjes();
  return plaatjes[naam];
}

/**
 * Tekent een muis (een beestje uit spel.js) op zijn plek.
 * Na de eerste tik (b.geschrokken) heeft hij het geschrokken plaatje.
 */
export function tekenMuis(ctx, b, knipper) {
  plaatjes ??= maakPlaatjes();
  const stapje = b.fase !== 'eet' && Math.floor(b.anim * 12) % 2;
  const naam = `${b.geschrokken ? 'schrik' : 'loop'}${stapje ? 2 : 1}`;
  ctx.save();
  ctx.translate(Math.round(b.x), Math.round(b.y));
  if (b.raak > 0) ctx.translate(knipper ? 1 : -1, 0);
  if (b.kant < 0) ctx.scale(-1, 1);
  ctx.drawImage(plaatjes[naam], -5, -4);
  ctx.restore();
  if (b.geschrokken && b.fase !== 'tevreden') tekenTekst(ctx, '!', b.x, b.y - 11, KLEUR.y);
}

// ---------- Dexter ----------

// Hoe lang elke stap van Dexter duurt, in seconden
const DUUR = {
  sprong: 0.5, // van de schutting op de muis
  vang: 0.6, // even vastpakken
};
const DRAAG_SNELHEID = 20; // pixels per seconde als hij er met de muis vandoor gaat
const AANLOOP = 34; // zo hard rent hij over de schutting naar de muis toe (pixels per seconde)
const AANLOOP_MAX = 1.3; // en nooit langer dan zoveel seconden: op een breed scherm rent hij dan wat harder

/**
 * Dexter gaat over `wacht` seconden op deze muis af.
 * x, y is waar zijn pootjes staan (midden onder).
 */
export function maakDexter(muis, wacht) {
  return { muis, fase: 'wacht', t: 0, wacht, x: muis.x, y: -12, kant: 1, van: null, stof: [], snel: AANLOOP, plek: rnd(-12, 12) };
}

const kanVangen = (muis) => !muis.weg && muis.fase !== 'vlucht' && muis.fase !== 'tevreden';

/** Rent Dexter (nog) over de schutting? Dan tekent spel.js hem daar, net als de katten die langskomen. */
export const opSchutting = (d) => d.fase === 'aanloop' || d.fase === 'terug';

/**
 * Laat Dexter verder doen. Geeft terug wat er gebeurde:
 * 'komt' (hij rent van buiten het scherm over de schutting aan), 'springt' (hij springt van de schutting),
 * 'gevangen' (hij heeft de muis), 'klaar' (hij is weg) of niks.
 * breed = breedte van de tuin, rand = { links, rechts }: de randen van het scherm (spel-buiten.js).
 * Bij 'komt' mag spel.js d.x nog verzetten, als Dexter toevallig al op de schutting zat.
 */
export function werkDexterBij(d, dt, breed, rand) {
  d.t += dt;
  for (const s of d.stof) {
    s.t -= dt;
    s.vy += 60 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  d.stof = d.stof.filter((s) => s.t > 0);

  const doelX = () => Math.min(breed - 8, Math.max(8, d.muis.x + d.plek)); // waar hij van de schutting springt
  switch (d.fase) {
    case 'wacht': {
      // de muis is al weggejaagd of klaar met eten: dan hoeft Dexter niet meer
      if (!kanVangen(d.muis)) return 'klaar';
      if (d.t < d.wacht) return null;
      // hij komt van de kant van het scherm die het dichtst bij de muis is
      const links = d.muis.x < breed / 2;
      d.x = links ? rand.links - 6 : rand.rechts + 6;
      d.fase = 'aanloop';
      d.t = 0;
      d.snel = Math.max(AANLOOP, Math.abs(doelX() - d.x) / AANLOOP_MAX);
      return 'komt';
    }
    case 'aanloop': {
      if (!kanVangen(d.muis)) {
        // te laat: dan loopt hij maar weer terug naar waar hij vandaan kwam
        d.fase = 'terug';
        d.t = 0;
        d.kant = d.x < breed / 2 ? -1 : 1;
        d.snel = Math.max(AANLOOP, (d.kant < 0 ? d.x - rand.links : rand.rechts - d.x) / AANLOOP_MAX);
        return null;
      }
      const dx = doelX() - d.x;
      if (Math.abs(dx) > 0.5) d.kant = dx < 0 ? -1 : 1;
      const stap = d.snel * dt;
      if (Math.abs(dx) > stap) {
        d.x += d.kant * stap;
        return null;
      }
      d.x += dx;
      d.fase = 'sprong';
      d.t = 0;
      d.van = { x: d.x, y: -2 };
      return 'springt';
    }
    case 'terug':
      d.x += d.kant * d.snel * dt;
      if (d.x < rand.links - 8 || d.x > rand.rechts + 8) return 'klaar';
      return null;
    case 'sprong': {
      // in een boogje naar de muis toe, die intussen gewoon doorrent
      const p = Math.min(1, d.t / DUUR.sprong);
      const naar = { x: d.muis.x, y: d.muis.y + 3 };
      d.kant = naar.x < d.van.x ? -1 : 1;
      d.x = d.van.x + (naar.x - d.van.x) * p;
      d.y = d.van.y + (naar.y - d.van.y) * p - Math.sin(p * Math.PI) * 8;
      if (p < 1) return null;
      d.fase = 'vang';
      d.t = 0;
      d.muis.weg = true;
      for (let i = 0; i < 8; i++) {
        d.stof.push({ x: d.x + rnd(-4, 4), y: d.y - 1, vx: rnd(-16, 16), vy: rnd(-22, -8), t: rnd(0.3, 0.6) });
      }
      return 'gevangen';
    }
    case 'vang':
      if (d.t < DUUR.vang) return null;
      d.fase = 'draag';
      d.t = 0;
      d.kant = d.x < breed / 2 ? -1 : 1; // naar de dichtstbijzijnde kant
      return null;
    case 'draag':
      // helemaal het scherm uit, over het gras naast de tuin (spel.js tekent hem daar ook)
      d.x += d.kant * DRAAG_SNELHEID * dt;
      if (d.x < rand.links - 6 || d.x > rand.rechts + 6) return 'klaar';
      return null;
  }
  return null;
}

function dexterHouding(d) {
  if (d.fase === 'sprong') return 'loop2';
  if (d.fase === 'vang') return Math.floor(d.t * 10) % 2 ? 'graaf1' : 'graaf2';
  return Math.floor(d.t * 8) % 2 ? 'loop2' : 'loop1';
}

/** Dexter als hij over de schutting rent; x, y is waar zijn pootjes staan. */
export function tekenDexterOpSchutting(ctx, d, y) {
  ctx.save();
  ctx.translate(Math.round(d.x), y);
  if (d.kant < 0) ctx.scale(-1, 1);
  ctx.drawImage(katPlaatje('cyperse', Math.floor(d.t * 10) % 2 ? 'loop2' : 'loop1'), -6, -10);
  ctx.restore();
}

/** Tekent Dexter in de tuin (niet als hij nog wacht of over de schutting rent). */
export function tekenDexter(ctx, d) {
  plaatjes ??= maakPlaatjes();
  for (const s of d.stof) {
    ctx.fillStyle = KLEUR.G;
    ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
  }
  if (d.fase === 'wacht' || opSchutting(d)) return;
  ctx.save();
  ctx.translate(Math.round(d.x), Math.round(d.y));
  if (d.kant < 0) ctx.scale(-1, 1);
  // de kat is 12x10 (met 2 lege rijen bovenaan) en kijkt naar rechts
  ctx.drawImage(katPlaatje('cyperse', dexterHouding(d)), -6, -10);
  // de muis bungelt in zijn bek (bij het vastpakken zit hij onder zijn voorpootjes)
  if (d.fase === 'draag') ctx.drawImage(plaatjes.bungel, 3, -4);
  else if (d.fase === 'vang') ctx.drawImage(plaatjes.loop1, 1, -4);
  ctx.restore();
}
