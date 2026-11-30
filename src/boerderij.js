// De boerderij bovenaan de homepage: een canvas met hele pixels (SCHAAL schermpixels per spritepixel),
// zo breed als het scherm, dat een paar keer per seconde opnieuw getekend wordt zodat de dieren bewegen.
// Testen met alles erop: open de homepage met ?boerderij=alles
import { tekenBoerderij, bezit, HOOGTE, UNLOCKS } from '../spel/spel-boerderij.js';

const SCHAAL = 3;
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;

function welkeUnlocks() {
  const test = new URLSearchParams(location.search).get('boerderij');
  if (test === 'alles') return new Set(UNLOCKS.map((u) => u.id));
  if (test) return new Set(test.split(','));
  return bezit();
}

let klok = null;
let opMaat = null;

/** Zet de boerderij in `plek` (een lege div) en laat hem leven. */
export function startBoerderij(plek) {
  clearInterval(klok);
  const doek = document.createElement('canvas');
  doek.className = 'boerderij-doek sprite';
  doek.setAttribute('role', 'img');
  plek.replaceChildren(doek);
  const ctx = doek.getContext('2d');
  const b = welkeUnlocks();
  doek.setAttribute('aria-label', b.size ? 'Jouw boerderij' : 'Een lege boerderij');

  let t = 0;
  let W = 0;
  const maat = () => {
    W = Math.max(130, Math.ceil(plek.clientWidth / SCHAAL));
    doek.width = W;
    doek.height = HOOGTE;
    doek.style.width = `${W * SCHAAL}px`;
    doek.style.height = `${HOOGTE * SCHAAL}px`;
    tekenBoerderij(ctx, W, t, b);
  };
  maat();
  removeEventListener('resize', opMaat);
  opMaat = maat;
  addEventListener('resize', maat);
  if (!rustig) {
    klok = setInterval(() => {
      if (document.hidden) return;
      t++;
      tekenBoerderij(ctx, W, t, b);
    }, 250);
  }
}
