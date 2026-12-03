// De badkamer helpt mee: heb je de nieuwe badkamer op de boerderij (gekocht op de markt),
// dan komt er ongeveer elke 30 seconden (met upgrades vaker) een gietertje dat een dorstig plantje water geeft.
// Hij kiest het plantje dat het langst dorst heeft. Heeft niemand dorst, dan kijkt hij zo weer.
// Bij regen en storm doet hij niets: dan krijgen de plantjes al water van de lucht.
// Dit bestand doet de klok en de tekening; spel.js geeft het water (zie badkamerWater daar).
// Om te testen: spel/?badkamer=1 laat het gietertje na 3 seconden komen en daarna om de 5 seconden,
// ook als je de badkamer nog niet hebt.
import { KLEUR } from './spel-sprites.js';
import { BADKAMER_TUSSEN, kamerUpgrades } from './spel-kamers.js';

const rnd = (a, b) => a + Math.random() * (b - a);

export const TEST_BADKAMER = new URLSearchParams(location.search).get('badkamer') === '1';
// Ongeveer elke 30 seconden, of vaker als de badkamer geüpgraded is (30, 22, 15, 10; zie spel-kamers.js).
const midden = BADKAMER_TUSSEN[kamerUpgrades('badkamer')];
const EERSTE = TEST_BADKAMER ? [3, 3] : [midden * 0.8, midden * 1.13]; // seconden spelen tot de eerste keer (tussen ... en ...)
const TUSSEN = TEST_BADKAMER ? [5, 5] : [midden * 0.87, midden * 1.13];

// Het verloop van één keer helpen, in seconden: erin zakken, kantelen, gieten, terug en weg.
const ERIN = 0.25;
const KANTEL = 0.4;
const WATER = 0.65; // op dit moment krijgt het plantje water
const RECHT = 1.15;
const KLAAR = 1.45;

// Een gietertje met de tuit naar links, 9 breed en 7 hoog; schuin = aan het gieten.
const GIETER = {
  recht: [
    '....kkk..',
    '...k...k.',
    'k..kkkkkk',
    'kk.ksssuk',
    '.kkssusk.',
    '..kssssk.',
    '...kkkk..',
  ],
  schuin: [
    '.....kk..',
    '....k..k.',
    '...kkkkk.',
    '..ksssuk.',
    '.kssussk.',
    'kkssssk..',
    'k.kkkk...',
  ],
};

function maak(raster) {
  const c = document.createElement('canvas');
  c.width = raster[0].length;
  c.height = raster.length;
  const ctx = c.getContext('2d');
  raster.forEach((rij, y) =>
    [...rij].forEach((t, x) => {
      if (t === '.') return;
      ctx.fillStyle = KLEUR[t];
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return c;
}
let plaatjes = null;

/** aan = heeft ze de badkamer (of staat de test aan). */
export function maakBadkamer(aan) {
  return { aan: aan || TEST_BADKAMER, klok: rnd(...EERSTE), hulp: null, uitgelegd: false };
}

/**
 * Laat de klok lopen. Geeft het vakje terug op het moment dat het water krijgt, anders null.
 * vakken = S.vakken; nat = het regent (dan is helpen niet nodig).
 */
export function werkBadkamerBij(b, dt, vakken, nat) {
  if (!b.aan) return null;
  const h = b.hulp;
  if (h) {
    const eerder = h.t;
    h.t += dt;
    if (h.t >= KLAAR) b.hulp = null;
    if (eerder < WATER && h.t >= WATER && h.v.fase === 'groeit' && h.v.dorstig) return h.v;
    return null;
  }
  b.klok -= dt;
  if (b.klok > 0) return null;
  const dorstig = vakken.filter((v) => v.fase === 'groeit' && v.dorstig);
  if (nat || !dorstig.length) {
    b.klok = 0.5; // niemand heeft dorst: zo meteen nog eens kijken
    return null;
  }
  const v = dorstig.reduce((a, c) => (c.dorstT > a.dorstT ? c : a));
  b.hulp = { v, t: 0 };
  b.klok = rnd(...TUSSEN);
  return null;
}

/** Het gietertje boven het plantje, met druppels uit de tuit. */
export function tekenBadkamer(ctx, b) {
  const h = b.hulp;
  if (!h) return;
  plaatjes ??= { recht: maak(GIETER.recht), schuin: maak(GIETER.schuin) };
  const t = h.t;
  const giet = t >= KANTEL && t < RECHT;
  // de tuitpunt van het schuine gietertje (0,6) komt net boven het midden van het plantje
  const x = h.v.x + 7;
  let y = h.v.y - 7;
  if (t < ERIN) y -= Math.round((1 - t / ERIN) * 4); // zakt van boven het vakje in
  if (t > RECHT && Math.floor(t * 16) % 2) return; // knippert weg
  ctx.drawImage(giet ? plaatjes.schuin : plaatjes.recht, x, y);
  if (!giet) return;
  // drie druppeltjes die om de beurt uit de tuit vallen
  for (let k = 0; k < 3; k++) {
    const val = ((t - KANTEL) * 24 + k * 3) % 9;
    ctx.fillStyle = k % 2 ? KLEUR.l : KLEUR.u;
    ctx.fillRect(x + (k === 1 ? 1 : 0), Math.round(y + 7 + val), 1, 1);
  }
}
