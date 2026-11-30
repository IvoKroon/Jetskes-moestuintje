// Dexter, de rode cyperse kat: als hij op de boerderij woont (record van 3000 punten in één potje),
// komt hij af en toe over het hoofdscherm aanlopen met een zakje van 10 muntjes in zijn bek.
// Hij zet het zakje neer en wacht even. Tikt Jetske erop, dan krijgt ze de muntjes;
// doet ze niets, dan neemt hij het zakje weer mee en komt hij het later nog eens brengen.
// Testen zonder Dexter: open de homepage met ?dexter=1 (dan komt hij meteen en vaak).
import { eigenKatten, munten } from '../spel/spel-markt.js';
import { katPlaatje, plaatjeUrl, KLEUR } from '../spel/spel-sprites.js';
import { bewaar } from '../shared/opslag.js';
import { dexterOpBezoek } from './boerderij.js';

export const ZAKJE_MUNTEN = 10;
const SCHAAL = 5; // pixels per spritepixel
const SNELHEID = 70; // schermpixels per seconde
const WACHT_MIN = 60; // seconden tussen twee bezoekjes
const WACHT_MAX = 120;
const BLIJF = 12; // zo lang blijft hij met het zakje zitten

// Zakje met een muntje erop (6x6), dichtgeknoopt.
const ZAKJE = ['.k..k.', '..kk..', '.kbbk.', 'kbyybk', 'kbyybk', '.kkkk.'];
const B = 19; // kat (12) plus ruimte voor het zakje ernaast
const H = 10;

function tekenZakje(ctx, x, y) {
  ZAKJE.forEach((rij, dy) =>
    [...rij].forEach((t, dx) => {
      if (t === '.') return;
      ctx.fillStyle = KLEUR[t];
      ctx.fillRect(x + dx, y + dy, 1, 1);
    }),
  );
}

let gestart = false;

export function startDexter() {
  if (gestart) return;
  const test = new URLSearchParams(location.search).get('dexter') === '1';
  if (!test && !eigenKatten().includes('cyperse')) return;
  gestart = true;
  const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const knop = document.createElement('button');
  knop.type = 'button';
  knop.className = 'dexter-bezoek';
  knop.setAttribute('aria-label', `Dexter brengt een zakje met ${ZAKJE_MUNTEN} muntjes. Tik om het te pakken.`);
  knop.hidden = true;
  const doek = document.createElement('canvas');
  doek.width = B;
  doek.height = H;
  doek.style.width = `${B * SCHAAL}px`;
  doek.style.height = `${H * SCHAAL}px`;
  knop.append(doek);
  document.body.append(knop);
  const ctx = doek.getContext('2d');

  // fase: 'weg' | 'komt' (zakje in zijn bek) | 'zit' (zakje ligt naast hem) | 'gaat' (met of zonder zakje)
  let fase = 'weg';
  let metZakje = false;
  let x = 0;
  let doel = 0;
  let vorige = 0;
  let blijfTot = 0;

  const wacht = () => (test ? 8 + Math.random() * 4 : WACHT_MIN + Math.random() * (WACHT_MAX - WACHT_MIN));
  const plan = (s) => setTimeout(kom, s * 1000);

  function teken(nu) {
    ctx.clearRect(0, 0, B, H);
    const lopen = fase === 'komt' || fase === 'gaat';
    const houding = !lopen ? 'zit' : Math.floor(nu / 180) % 2 ? 'loop2' : 'loop1';
    ctx.drawImage(katPlaatje('cyperse', houding), 0, 0);
    if (!metZakje) return;
    if (lopen) tekenZakje(ctx, 10, 4); // in zijn bek
    else tekenZakje(ctx, 13, 4); // neergezet, naast hem op de grond
  }

  function zet() {
    // op hele spritepixels blijven, dan blijft de pixelart scherp
    knop.style.transform = `translateX(${Math.round(x / SCHAAL) * SCHAAL}px)`;
  }

  function kom() {
    // alleen als het hoofdscherm echt open is; anders even later nog eens kijken
    if (document.hidden) return plan(5);
    fase = 'komt';
    metZakje = true;
    x = -B * SCHAAL;
    // ergens links van het midden gaan zitten, zodat het zakje goed in beeld ligt
    doel = Math.max(8, Math.min(innerWidth * 0.3, innerWidth - B * SCHAAL - 8));
    if (rustig) {
      x = doel;
      fase = 'zit';
      blijfTot = performance.now() + BLIJF * 1000;
    }
    dexterOpBezoek(true); // hij staat even niet op zijn plekje naast het pad
    knop.hidden = false;
    knop.disabled = false;
    vorige = performance.now();
    zet();
    requestAnimationFrame(stap);
  }

  function stap(nu) {
    const dt = Math.min(0.1, (nu - vorige) / 1000);
    vorige = nu;
    if (fase === 'komt') {
      x += SNELHEID * dt;
      if (x >= doel) {
        x = doel;
        fase = 'zit';
        blijfTot = nu + BLIJF * 1000;
      }
    } else if (fase === 'zit') {
      // niet gepakt: hij neemt het zakje gewoon weer mee, en komt straks terug
      if (nu > blijfTot) fase = 'gaat';
    } else if (fase === 'gaat') {
      x += SNELHEID * 1.3 * dt;
      if (rustig || x > innerWidth + 8) {
        fase = 'weg';
        knop.hidden = true;
        dexterOpBezoek(false);
        plan(metZakje ? wacht() / 2 : wacht());
        return;
      }
    }
    zet();
    teken(nu);
    requestAnimationFrame(stap);
  }

  function pak() {
    if (!metZakje) return;
    metZakje = false;
    knop.disabled = true;
    bewaar('spel.munten', munten() + ZAKJE_MUNTEN);
    // "+10" met een muntje dat omhoog zweeft vanaf het zakje
    const r = knop.getBoundingClientRect();
    const plus = document.createElement('span');
    plus.className = 'dexter-plus';
    plus.setAttribute('role', 'status');
    const muntje = Object.assign(document.createElement('img'), { src: plaatjeUrl('muntje'), className: 'sprite', alt: '' });
    plus.append(muntje, document.createTextNode(`+${ZAKJE_MUNTEN}`));
    plus.style.left = `${r.left + 13 * SCHAAL}px`;
    plus.style.top = `${r.top - 8}px`;
    document.body.append(plus);
    setTimeout(() => plus.remove(), 1600);
    // nog heel even blijven zitten, dan tevreden verder lopen
    fase = 'zit';
    blijfTot = performance.now() + 700;
    teken(performance.now());
  }
  knop.addEventListener('click', pak);

  plan(test ? 1.5 : 15 + Math.random() * 20);
}
