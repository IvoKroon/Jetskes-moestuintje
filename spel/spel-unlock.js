// Feestelijke meldingen met confetti:
//  - na een potje waarin je Dexter of Willem hebt vrijgespeeld (alleen in het potje waarin het record
//    over de grens (KAT_PUNTEN) gaat; daarna woont de kat op de boerderij en komt de melding niet meer terug);
//  - als je een achievement haalt (spel-achievements.js), op elke pagina, met de munten die je krijgt.
// Meerdere meldingen komen netjes na elkaar.
// Test: spel/?unlock=dexter, ?unlock=willem of ?unlock=beide (dan bij elk einde van een potje),
//       achievements/?feest=vijfVlaaien (een achievement, er wordt niks bewaard).
import { katPlaatje, plaatjeUrl } from './spel-sprites.js';
import { geluid } from './spel-geluid.js';
import { KATTEN } from './spel-markt.js';
import { maartenPlaatje } from './spel-maarten.js';
import { boerderijPlaatje } from './spel-boerderij.js';

const TEST = { dexter: ['cyperse'], willem: ['zwartwit'], beide: ['cyperse', 'zwartwit'] };
export const TEST_UNLOCK = TEST[new URLSearchParams(location.search).get('unlock')] ?? null;

const KLEUREN = ['#e43b44', '#fee761', '#63c74d', '#8fd3ff', '#f77622', '#ff77a8', '#ffffff'];
const PIXEL = 4; // confetti in blokjes van 4 css-pixels

let laag = null;
const wachtrij = [];

/** Toon na elkaar een feestmelding voor elke nieuwe kat (sleutels uit KATTEN). */
export function vierUnlocks(katten) {
  for (const kat of katten) {
    const { naam, tekst } = KATTEN[kat];
    wachtrij.push({
      hoera: 'Hoera!',
      titel: `Je hebt ${naam} unlocked!`,
      tekst: `${naam} komt op je boerderij wonen. ${tekst}`,
      plaatje: katPlaatje(kat, 'zit').toDataURL(),
      alt: naam,
      klasse: 'unlock-kat',
    });
  }
  volgende();
}

// ---------- Alienschrift ----------
// Een geheime achievement staat tot je hem haalt in alienschrift: elke letter wordt een eigen pixelteken van 5x7.
// Dezelfde letter geeft altijd hetzelfde teken (een echt geheimschrift), zodat het bij het halen letter voor letter
// 'vertaalt' naar gewone tekst.
const glyphs = new Map();
function alienTeken(letter, kleur = '#2b1d14') {
  const sleutel = `${letter}${kleur}`;
  if (glyphs.has(sleutel)) return glyphs.get(sleutel);
  let zaad = letter.toLowerCase().codePointAt(0) * 7919 + 13;
  const rnd = () => ((zaad = (zaad * 16807) % 2147483647) / 2147483647);
  const c = document.createElement('canvas');
  c.width = 5;
  c.height = 7;
  const ctx = c.getContext('2d');
  ctx.fillStyle = kleur;
  const spiegel = rnd() < 0.6; // de meeste tekens zijn symmetrisch, net als echte letters
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < (spiegel ? 3 : 5); x++) {
      // altijd een ruggengraat in het midden of aan de zijkant, dan blijft het één teken
      const vast = (x === (spiegel ? 2 : 0) && rnd() < 0.7) || (y === 0 && rnd() < 0.5);
      if (!vast && rnd() > 0.38) continue;
      ctx.fillRect(x, y, 1, 1);
      if (spiegel) ctx.fillRect(4 - x, y, 1, 1);
    }
  }
  const url = c.toDataURL();
  glyphs.set(sleutel, url);
  return url;
}

/**
 * Tekst in alienschrift: een rij spans, één per teken (spaties blijven spaties).
 * vertaal(ms) laat ze in willekeurige volgorde terugspringen naar gewone letters.
 */
export function alienTekst(tekst, kleur) {
  const rij = document.createElement('span');
  rij.className = 'alien-tekst';
  rij.setAttribute('aria-label', 'Geheim');
  const letters = [];
  for (const letter of tekst) {
    const s = document.createElement('span');
    if (letter === ' ') s.textContent = ' ';
    else if (/[.,!?'"-]/.test(letter)) s.textContent = letter;
    else {
      s.className = 'alien-letter';
      s.append(Object.assign(document.createElement('img'), { src: alienTeken(letter, kleur), alt: '' }));
      letters.push([s, letter]);
    }
    rij.append(s);
  }
  rij.vertaal = (ms) => {
    const volgorde = letters.sort(() => Math.random() - 0.5);
    volgorde.forEach(([s, letter], i) =>
      setTimeout(() => {
        s.className = 'vertaald';
        s.textContent = letter;
        if (i === volgorde.length - 1) rij.removeAttribute('aria-label');
      }, (ms * (i + 1)) / volgorde.length),
    );
  };
  return rij;
}

/** Het icoontje van een geheime achievement die je nog niet hebt: een groot alienteken. */
export const geheimPlaatje = (a) => alienTeken(a.naam[0] ?? '?', '#63c74d');

/** Icoontje van een achievement als url (sprite, kat of iets van de boerderij). */
export const achievementPlaatje = (a) =>
  a.icoon === 'maarten' ? maartenPlaatje('juich').toDataURL()
  : a.icoon.startsWith('kat:') ? katPlaatje(a.icoon.slice(4), 'zit').toDataURL()
  : a.icoon.startsWith('boer:') ? boerderijPlaatje(a.icoon.slice(5)).toDataURL()
  : plaatjeUrl(a.icoon);

/**
 * Een feestmelding per nieuw achievement (uit controleer/telBak/... in spel-achievements.js).
 * `klaar` wordt aangeroepen als de laatste melding weg is.
 */
export function vierAchievements(lijst, klaar) {
  lijst.forEach((a, i) => {
    wachtrij.push({
      hoera: a.geheim ? 'Geheime achievement unlocked!' : 'Achievement unlocked!',
      titel: a.naam,
      tekst: a.tekst,
      plaatje: achievementPlaatje(a),
      alt: '',
      klasse: 'unlock-icoon',
      geheim: !!a.geheim,
      munten: a.munten,
      klaar: i === lijst.length - 1 ? klaar : null,
    });
  });
  volgende();
}

function volgende() {
  if (laag || !wachtrij.length) return;
  toonMelding(wachtrij.shift());
}

function toonMelding({ hoera, titel, tekst, plaatje, alt, klasse, munten, klaar, geheim }) {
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
  const kop = Object.assign(document.createElement('p'), { className: 'unlock-hoera', textContent: hoera });
  const img = document.createElement('img');
  img.className = klasse;
  img.alt = alt;
  img.src = plaatje;
  const h2 = Object.assign(document.createElement('h2'), { id: 'unlockTitel', textContent: titel });
  const uitleg = Object.assign(document.createElement('p'), { className: 'unlock-tekst', textContent: tekst });
  if (geheim) {
    // eerst in alienschrift, en dan vertaalt het zich letter voor letter
    const t = alienTekst(titel);
    const u = alienTekst(tekst);
    h2.replaceChildren(t);
    h2.setAttribute('aria-label', titel);
    uitleg.replaceChildren(u);
    uitleg.setAttribute('aria-label', tekst);
    setTimeout(() => t.vertaal(1400), 900);
    setTimeout(() => u.vertaal(1600), 1700);
  }
  kader.append(kop, img, h2, uitleg);
  if (munten) {
    const beloning = Object.assign(document.createElement('p'), { className: 'unlock-munten' });
    const muntje = Object.assign(document.createElement('img'), { src: plaatjeUrl('muntje'), className: 'sprite', alt: '' });
    beloning.append(muntje, `+${munten} munten`);
    kader.append(beloning);
  }
  const knop = Object.assign(document.createElement('button'), { className: 'knop groen breed', textContent: 'Jippie!' });
  kader.append(knop);
  el.append(doek, kader);
  document.body.append(el);
  geluid.level();
  knop.focus({ preventScroll: true });

  const stop = startConfetti(doek);
  laag = el;
  knop.addEventListener('click', () => {
    stop();
    el.remove();
    laag = null;
    klaar?.();
    volgende();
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
