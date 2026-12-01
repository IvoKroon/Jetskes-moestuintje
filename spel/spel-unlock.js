// Feestelijke melding na een potje waarin je Dexter of Willem hebt vrijgespeeld.
// Verschijnt alleen in het potje waarin het record over de grens (KAT_PUNTEN) gaat;
// daarna woont de kat op de boerderij en komt de melding niet meer terug.
// Test: spel/?unlock=dexter, ?unlock=willem of ?unlock=beide (dan bij elk einde van een potje).
import { katPlaatje } from './spel-sprites.js';
import { geluid } from './spel-geluid.js';
import { KATTEN } from './spel-markt.js';

const TEST = { dexter: ['cyperse'], willem: ['zwartwit'], beide: ['cyperse', 'zwartwit'] };
export const TEST_UNLOCK = TEST[new URLSearchParams(location.search).get('unlock')] ?? null;

const KLEUREN = ['#e43b44', '#fee761', '#63c74d', '#8fd3ff', '#f77622', '#ff77a8', '#ffffff'];
const PIXEL = 4; // confetti in blokjes van 4 css-pixels

let laag = null;

/** Toon na elkaar een feestmelding voor elke nieuwe kat (sleutels uit KATTEN). */
export function vierUnlocks(katten) {
  const rij = [...katten];
  const volgende = () => {
    const kat = rij.shift();
    if (kat) toonMelding(kat, volgende);
  };
  volgende();
}

function toonMelding(kat, klaar) {
  laag?.sluit();
  const { naam, tekst } = KATTEN[kat];

  const el = document.createElement('div');
  el.className = 'unlock';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'unlockTitel');

  const doek = document.createElement('canvas');
  doek.className = 'unlock-confetti';
  doek.setAttribute('aria-hidden', 'true');

  const kader = document.createElement('div');
  kader.className = 'kader unlock-kader';
  const hoera = Object.assign(document.createElement('p'), { className: 'unlock-hoera', textContent: 'Hoera!' });
  const img = document.createElement('img');
  img.className = 'unlock-kat';
  img.alt = naam;
  img.src = katPlaatje(kat, 'zit').toDataURL();
  const titel = Object.assign(document.createElement('h2'), { id: 'unlockTitel', textContent: `Je hebt ${naam} unlocked!` });
  const uitleg = Object.assign(document.createElement('p'), { className: 'unlock-tekst', textContent: `${naam} komt op je boerderij wonen. ${tekst}` });
  const knop = Object.assign(document.createElement('button'), { className: 'knop groen breed', textContent: 'Jippie!' });
  kader.append(hoera, img, titel, uitleg, knop);
  el.append(doek, kader);
  document.body.append(el);
  geluid.level();
  knop.focus({ preventScroll: true });

  const stop = startConfetti(doek);
  laag = {
    sluit() {
      stop();
      el.remove();
      laag = null;
    },
  };
  knop.addEventListener('click', () => {
    laag?.sluit();
    klaar();
  });
}

/** Pixelconfetti die vanuit de bovenrand naar beneden dwarrelt. Geeft een stopfunctie terug. */
function startConfetti(doek) {
  const ctx = doek.getContext('2d');
  let b = 0;
  let h = 0;
  const maat = () => {
    b = doek.width = Math.ceil(innerWidth / PIXEL);
    h = doek.height = Math.ceil(innerHeight / PIXEL);
  };
  maat();
  addEventListener('resize', maat);

  const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stukjes = [];
  const nieuw = (opStart) => ({
    x: Math.random() * b,
    y: opStart ? Math.random() * h * 0.6 - h * 0.3 : -2 - Math.random() * 20,
    vx: (Math.random() - 0.5) * 6,
    vy: 6 + Math.random() * 10,
    breed: Math.random() < 0.5 ? 2 : 1,
    kleur: KLEUREN[(Math.random() * KLEUREN.length) | 0],
    fase: Math.random() * 6,
  });
  for (let i = 0; i < 70; i++) stukjes.push(nieuw(true));

  const teken = () => {
    ctx.clearRect(0, 0, b, h);
    for (const s of stukjes) {
      ctx.fillStyle = s.kleur;
      // om en om plat en rechtop: zo lijkt het blokje te draaien
      const plat = Math.sin(s.fase) > 0;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), plat ? s.breed : 1, plat ? 1 : s.breed);
    }
  };

  if (rustig) {
    teken();
    return () => removeEventListener('resize', maat);
  }

  let vorige = performance.now();
  let tijd = 0;
  let frame = requestAnimationFrame(function stap(nu) {
    const dt = Math.min((nu - vorige) / 1000, 0.05);
    vorige = nu;
    tijd += dt;
    for (let i = stukjes.length - 1; i >= 0; i--) {
      const s = stukjes[i];
      s.fase += dt * 8;
      s.x += (s.vx + Math.sin(s.fase * 0.5) * 3) * dt;
      s.y += s.vy * dt;
      if (s.y > h + 2) {
        // de eerste vier seconden komt er steeds nieuwe confetti bij, daarna dwarrelt het uit
        if (tijd < 4) stukjes[i] = nieuw(false);
        else stukjes.splice(i, 1);
      }
    }
    teken();
    if (stukjes.length) frame = requestAnimationFrame(stap);
  });
  return () => {
    cancelAnimationFrame(frame);
    removeEventListener('resize', maat);
  };
}
