// Dexter, de rode cyperse kat: als hij op de boerderij woont (record van 3000 punten in één potje),
// steekt hij af en toe zijn grote kop onderin het hoofdscherm omhoog, met een zakje van 10 muntjes in zijn bek.
// Tikt Jetske erop, dan krijgt ze de muntjes; doet ze niets, dan zakt hij weer weg met het zakje
// en komt hij het wat eerder nog eens brengen. Er gaat dus nooit iets verloren.
// Testen zonder Dexter: open de homepage met ?dexter=1 (dan komt hij meteen en vaak).
import { eigenKatten, munten } from '../spel/spel-markt.js';
import { plaatjeUrl, KLEUR } from '../spel/spel-sprites.js';
import { bewaar } from '../shared/opslag.js';

export const ZAKJE_MUNTEN = 10;
const WACHT_MIN = 60; // seconden tussen twee bezoekjes
const WACHT_MAX = 120;
const BLIJF = 12; // zo lang blijft hij met het zakje omhoog kijken

// Linkerhelft van zijn kop (spiegelbeeld rechts), van voren. T vacht, t strepen, c lichte snuit,
// p roze, g ogen (amber), w snorharen. Onderaan loopt zijn nek door achter het menu.
const HELFT = [
  '.....kk.......',
  '....kTTk......',
  '....kTpTk.....',
  '....kTppTkkkkk',
  '...kTTTTTTtTTt',
  '...kTTTTTTTtTT',
  '...kTTTTTTTTTt',
  '...kTTTkkkTTTT',
  '...kTTkgggkTTT',
  '...kTTkgkgkTTT',
  '...kTTkgggkTTT',
  '...kTTTkkkTTTc',
  'wwwkTTTTTTTccp',
  '...kTTTTTTcccc',
  'wwwktTTTTTcckc',
  '....kTTTTTTckk',
  '.....kTTTTTTcc',
  '......kTTTTTTT',
  '.....kTTTTTTTT',
  '....kTTTTTTTTT',
  '...kTTtTTTTTTT',
  '...kTTTtTTTTTT',
  '..kTTTTTTTTTTT',
  '..kTTTTTTTTTTT',
  '..kTTTTTTTTTTT',
];
const B = HELFT[0].length * 2;
const H = HELFT.length;
const KOP = HELFT.map((r) => r + [...r].reverse().join(''));
// g: zijn ogen, warm amber zoals bij een echte cyperse kat
const KLEUREN = { ...KLEUR, g: '#f0a830' };

// Zakje dat aan een touwtje uit zijn bek hangt, met een muntje erop.
const ZAKJE = [
  '....kk....',
  '...kaak...',
  '....kk....',
  '..kcccck..',
  '.kcckkcck.',
  'kcckyykcck',
  'kckyyyykck',
  'kcckyykcck',
  'kacckkccak',
  '.kaaaaaak.',
  '..kkkkkk..',
];
const ZAKJE_Y = 14;

function tekenRaster(ctx, raster, x0, y0) {
  raster.forEach((rij, y) =>
    [...rij].forEach((t, x) => {
      if (t === '.') return;
      ctx.fillStyle = KLEUREN[t];
      ctx.fillRect(x0 + x, y0 + y, 1, 1);
    }),
  );
}

// ogen: open, dicht (knipperen) of blij (^ ^) nadat ze het zakje gepakt heeft
function tekenOgen(ctx, stand) {
  if (stand === 'open') return;
  for (const x of [6, B - 11]) {
    // het hele oog (5x5 met rand) overschilderen met vacht, dan dicht of blij erop tekenen
    ctx.fillStyle = KLEUR.T;
    ctx.fillRect(x, 7, 5, 5);
    ctx.fillStyle = KLEUR.k;
    if (stand === 'dicht') ctx.fillRect(x, 9, 5, 1);
    else {
      ctx.fillRect(x, 10, 1, 1);
      ctx.fillRect(x + 1, 9, 1, 1);
      ctx.fillRect(x + 2, 8, 1, 1);
      ctx.fillRect(x + 3, 9, 1, 1);
      ctx.fillRect(x + 4, 10, 1, 1);
    }
  }
}

let gestart = false;

export function startDexter() {
  if (gestart) return;
  const test = new URLSearchParams(location.search).get('dexter') === '1';
  if (!test && !eigenKatten().includes('cyperse')) return;
  gestart = true;

  const knop = document.createElement('button');
  knop.type = 'button';
  knop.className = 'dexter-bezoek';
  knop.setAttribute('aria-label', `Dexter brengt een zakje met ${ZAKJE_MUNTEN} muntjes. Tik om het te pakken.`);
  knop.hidden = true;
  const doek = document.createElement('canvas');
  doek.width = B;
  doek.height = H;
  knop.append(doek);
  document.body.append(knop);
  const ctx = doek.getContext('2d');

  let metZakje = false;
  let ogen = 'open';
  let wegTimer = 0;
  let knipperKlok = 0;

  const wacht = () => (test ? 8 + Math.random() * 4 : WACHT_MIN + Math.random() * (WACHT_MAX - WACHT_MIN));
  const plan = (s) => setTimeout(kom, s * 1000);

  function teken() {
    ctx.clearRect(0, 0, B, H);
    tekenRaster(ctx, KOP, 0, 0);
    tekenOgen(ctx, ogen);
    if (metZakje) tekenRaster(ctx, ZAKJE, B / 2 - 5, ZAKJE_Y);
  }

  // Groot, maar altijd op hele pixels: zo'n halve schermbreedte breed.
  function maat() {
    const s = Math.max(4, Math.min(9, Math.floor((innerWidth * 0.5) / B)));
    doek.style.width = `${B * s}px`;
    doek.style.height = `${H * s}px`;
    // ergens onderin, niet helemaal tegen de rand
    const ruimte = Math.max(0, innerWidth - B * s - 16);
    knop.style.left = `${8 + Math.round(ruimte * (0.15 + Math.random() * 0.7))}px`;
  }

  function kom() {
    // alleen als het hoofdscherm echt open is; anders even later nog eens kijken
    if (document.hidden) return plan(5);
    metZakje = true;
    ogen = 'open';
    maat();
    teken();
    knop.disabled = false;
    knop.hidden = false;
    knop.classList.remove('omhoog');
    void knop.offsetWidth; // eerst onder het menu, dan omhoog schuiven
    knop.classList.add('omhoog');
    // af en toe met zijn ogen knipperen
    knipperKlok = setInterval(() => {
      if (ogen !== 'open') return;
      ogen = 'dicht';
      teken();
      setTimeout(() => {
        if (ogen === 'dicht') ogen = 'open';
        teken();
      }, 160);
    }, 2600);
    // niet gepakt: hij neemt het zakje gewoon weer mee, en komt straks terug
    wegTimer = setTimeout(() => ga(wacht() / 2), BLIJF * 1000);
  }

  function ga(volgende) {
    clearTimeout(wegTimer);
    clearInterval(knipperKlok);
    knop.disabled = true;
    knop.classList.remove('omhoog');
    setTimeout(() => {
      knop.hidden = true;
    }, 700);
    plan(volgende);
  }

  function pak() {
    if (!metZakje) return;
    metZakje = false;
    ogen = 'blij';
    teken();
    bewaar('spel.munten', munten() + ZAKJE_MUNTEN);
    // "+10" met een muntje dat omhoog zweeft vanaf zijn kop
    const r = knop.getBoundingClientRect();
    const plus = document.createElement('span');
    plus.className = 'dexter-plus';
    plus.setAttribute('role', 'status');
    const muntje = Object.assign(document.createElement('img'), { src: plaatjeUrl('muntje'), className: 'sprite', alt: '' });
    plus.append(muntje, document.createTextNode(`+${ZAKJE_MUNTEN}`));
    plus.style.left = `${r.left + r.width / 2}px`;
    plus.style.top = `${r.top - 12}px`;
    document.body.append(plus);
    setTimeout(() => plus.remove(), 1600);
    // nog heel even blij kijken, dan weer wegzakken
    clearTimeout(wegTimer);
    wegTimer = setTimeout(() => ga(wacht()), 900);
  }
  knop.addEventListener('click', pak);

  plan(test ? 1.5 : 15 + Math.random() * 20);
}
