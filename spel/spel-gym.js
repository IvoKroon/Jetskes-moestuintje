// De gym-knop: heb je de gym op zolder gebouwd (boerderij, op de markt), dan krijg je in het spel een knop
// die één keer per 15 seconden een paar dingen voor je doet (met upgrades meer, tot alles). Jetske springt de tuin in, tilt een halter op en er gaat
// een schokgolf over het veld: elk vakje dat de golf raakt krijgt water (als hij dorst heeft) of wordt geoogst
// (als hij rijp is), en elk beestje dat hij raakt rent weg. Precies wat je zelf met tikken zou doen, dus de
// punten en de oogst tellen gewoon mee.
// Dit bestand doet de animatie en de knop; spel.js bepaalt wat de golf doet.
// Om te testen: spel/?gym=1 geeft je de knop ook zonder gym, en hij laadt dan in 5 seconden op.
import { heeft } from './spel-boerderij.js';
import { KLEUR } from './spel-sprites.js';
import { GYM_ACTIES, kamerUpgrades } from './spel-kamers.js';

export const TEST_GYM = new URLSearchParams(location.search).get('gym') === '1';

export const GYM = {
  elke: TEST_GYM ? 5 : 15, // seconden gewoon spelen tussen twee keer (tijdens frenzy en pauze telt het niet)
  // zoveel dingen doet de schokgolf (water, oogsten, beestjes wegjagen): 3, met upgrades 5, 8 en alles (spel-kamers.js)
  acties: GYM_ACTIES[kamerUpgrades('gym')],
  til: 0.45, // na zoveel seconden tilt Jetske de halter op en begint de schokgolf
  golfSnel: 75, // de golf wordt zoveel pixels per seconde groter
  duur: 1.7, // zo lang staat Jetske in de tuin
};

export const heeftGym = () => TEST_GYM || heeft('gym');

// ---------- Plaatjes ----------
// Jetske in sportkleren (13x16): eerst met de halter op borsthoogte, dan boven haar hoofd.
// Eigen kleuren: c = huid, H = haar, S = sportshirt, U = broekje.
const KLEUREN = { ...KLEUR, c: '#f2c19e', H: '#3b2416', S: '#e43b44', U: '#0099db' };
const LAAG = [
  '.............',
  '.............',
  '.............',
  '.............',
  '.....HHH.....',
  '....HHHHH....',
  '....HcccH....',
  '....HkckHH...',
  '....HcccH.H..',
  '.kk..SSS..kk.',
  '.kkcsssssckk.',
  '.kk.SSSSS.kk.',
  '....SSSSS....',
  '....UUUUU....',
  '....cc.cc....',
  '...kk...kk...',
];
const HOOG = [
  '.kk.......kk.',
  '.kkssssssskk.',
  '.kkc.....ckk.',
  '...c.HHH.c...',
  '...cHHHHHc...',
  '...cHcccHc...',
  '...SHkckHHH..',
  '...SHcccH.H..',
  '...SSSSSSS...',
  '....SSSSS....',
  '....SSSSS....',
  '....SSSSS....',
  '....SSSSS....',
  '....UUUUU....',
  '....cc.cc....',
  '...kk...kk...',
];
const HALTER = ['kk......kk', 'kksssssskk', 'kk......kk'];

function maak(raster) {
  const c = document.createElement('canvas');
  c.width = Math.max(...raster.map((r) => r.length));
  c.height = raster.length;
  const ctx = c.getContext('2d');
  raster.forEach((rij, y) => [...rij].forEach((t, x) => {
    if (t === '.' || !KLEUREN[t]) return;
    ctx.fillStyle = KLEUREN[t];
    ctx.fillRect(x, y, 1, 1);
  }));
  return c;
}
let plaatjes = null;
const haal = () => (plaatjes ??= { laag: maak(LAAG), hoog: maak(HOOG), halter: maak(HALTER) });

// ---------- De klap: Jetske en de schokgolf ----------

export function maakKlap(x, y) {
  return { x, y, t: 0, golf: -1, geraakt: new Set(), knal: false, gedaan: 0 };
}

/** Werkt de klap bij. Geeft false als hij klaar is. `golf` is de straal van de schokgolf (-1 = nog niet). */
export function werkKlapBij(k, dt) {
  k.t += dt;
  k.golf = k.t < GYM.til ? -1 : (k.t - GYM.til) * GYM.golfSnel;
  return k.t < GYM.duur;
}

/** Tekent Jetske en de schokgolf over het veld. */
export function tekenKlap(ctx, k, breed, hoog) {
  const { laag, hoog: boven } = haal();
  // even een witte flits op het moment dat ze tilt
  if (k.t >= GYM.til && k.t < GYM.til + 0.1) {
    ctx.fillStyle = 'rgb(255 255 255 / 0.55)';
    ctx.fillRect(0, 0, breed, hoog);
  }
  // de schokgolf: een gele ring met een witte binnenrand en een oranje naloper
  if (k.golf >= 0 && k.golf < 60) {
    ring(ctx, k.x, k.y, k.golf, KLEUR.y);
    if (k.golf > 2) ring(ctx, k.x, k.y, k.golf - 1, KLEUR.w);
    if (k.golf > 8) ring(ctx, k.x, k.y, k.golf - 7, KLEUR.o, 2);
  }
  // Jetske springt erin, tilt een paar keer en springt weer weg (knippert op het eind)
  const eind = GYM.duur - k.t;
  if (eind < 0.3 && Math.floor(k.t * 16) % 2) return;
  const sprong = k.t < 0.15 ? Math.round((1 - k.t / 0.15) * -8) : eind < 0.3 ? Math.round((1 - eind / 0.3) * -6) : 0;
  const tilt = k.t >= GYM.til && Math.floor((k.t - GYM.til) / 0.22) % 2 === 0;
  const img = tilt ? boven : laag;
  const x = Math.round(k.x - img.width / 2);
  const y = Math.round(k.y + 8 - img.height) + sprong;
  // schaduwtje onder haar voeten
  ctx.fillStyle = 'rgb(43 29 20 / 0.35)';
  ctx.fillRect(x + 2, Math.round(k.y + 8), img.width - 4, 1);
  ctx.drawImage(img, x, y);
  // zweetdruppels en sterretjes als ze tilt
  if (tilt) {
    ctx.fillStyle = KLEUR.l;
    ctx.fillRect(x + 11, y + 4, 1, 1);
    ctx.fillRect(x + 1, y + 6, 1, 1);
    ctx.fillStyle = KLEUR.y;
    ctx.fillRect(x - 1, y, 1, 1);
    ctx.fillRect(x + 13, y + 1, 1, 1);
  }
}

function ring(ctx, x, y, r, kleur, stap = 1) {
  ctx.fillStyle = kleur;
  const n = Math.max(8, Math.ceil((2 * Math.PI * r) / stap));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1);
  }
}

// ---------- De knop ----------

/** Zet het halter-plaatje in de knop. */
export function vulKnop(knop) {
  knop.querySelector('img').src = haal().halter.toDataURL();
}

let vorige = '';
/** Laat zien hoe vol de knop is: een balk die van onder volloopt en de seconden die nog over zijn. */
export function toonKnop(knop, klok) {
  const klaar = klok <= 0;
  const tekst = klaar ? 'Klaar' : `${Math.ceil(klok)}`;
  knop.style.setProperty('--vol', `${Math.round((1 - klok / GYM.elke) * 100)}%`);
  if (tekst === vorige) return;
  vorige = tekst;
  knop.classList.toggle('klaar', klaar);
  knop.querySelector('small').textContent = tekst;
  knop.setAttribute('aria-label', klaar ? 'Gym: doe alles in één keer' : `Gym: nog ${tekst} seconden`);
}
