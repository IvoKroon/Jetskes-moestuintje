// De boerderij als achtergrond van de homepage: een vast canvas achter alles, schermvullend,
// met hele pixels (SCHAAL schermpixels per spritepixel). Het huis staat onderin, net boven het menu;
// erboven komt zoveel lucht als het scherm hoog is. Een paar keer per seconde opnieuw getekend zodat de dieren bewegen.
// Testen met alles erop: open de homepage met ?boerderij=alles
import { tekenBoerderij, bezit, UNLOCKS } from '../spel/spel-boerderij.js';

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
let doek = null;

/** Zet de boerderij achter de pagina (of tekent hem opnieuw, bijv. na terugkomen van de markt). */
export function startBoerderij() {
  clearInterval(klok);
  if (!doek) {
    doek = document.createElement('canvas');
    doek.className = 'boerderij-doek sprite';
    doek.setAttribute('aria-hidden', 'true');
    document.body.prepend(doek);
  }
  const ctx = doek.getContext('2d');
  const b = welkeUnlocks();

  let t = 0;
  let W = 0;
  let H = 0;
  let onder = 0;
  const maat = () => {
    W = Math.max(130, Math.ceil(innerWidth / SCHAAL));
    H = Math.ceil(innerHeight / SCHAAL);
    // in kijkstand komt de boerderij wat hoger te staan, met gras eronder
    const kijk = document.body.classList.contains('kijk-boerderij');
    const menu = document.querySelector('nav.menu');
    onder = kijk ? Math.max(30, Math.round((H - 100) * 0.4)) : Math.ceil((menu?.offsetHeight ?? 0) / SCHAAL);
    doek.width = W;
    doek.height = H;
    doek.style.width = `${W * SCHAAL}px`;
    doek.style.height = `${H * SCHAAL}px`;
    tekenBoerderij(ctx, W, t, b, H, onder);
  };
  maat();
  removeEventListener('resize', opMaat);
  opMaat = maat;
  addEventListener('resize', maat);
  if (!rustig) {
    klok = setInterval(() => {
      if (document.hidden) return;
      t++;
      tekenBoerderij(ctx, W, t, b, H, onder);
    }, 250);
  }
}

/** Herteken op de nieuwe maat, bijv. als het menu verdwijnt of terugkomt. */
export const herschaalBoerderij = () => opMaat?.();
