// De boerderij als achtergrond van de homepage: een vast canvas achter alles, schermvullend,
// met hele pixels (zie schaal()). Het huis staat onderin, net boven het menu;
// erboven komt zoveel lucht als het scherm hoog is. Een paar keer per seconde opnieuw getekend zodat de dieren bewegen.
// Testen met alles erop: open de homepage met ?boerderij=alles
import { tekenBoerderij, bezit, UNLOCKS } from '../spel/spel-boerderij.js';

// Hoe groot een spritepixel op het scherm is. Achter het menu groot (het huis vult het scherm, de kaarten
// vallen eroverheen), in de kijkstand kleiner zodat het hele erf erop past.
// Het huis met dak is zo'n 66 pixels breed: dat moet altijd passen.
function schaal(kijk) {
  if (kijk) return Math.max(2, Math.min(Math.floor(innerWidth / 115), Math.floor((innerHeight * 0.8) / 100)));
  return Math.max(3, Math.min(Math.floor(innerWidth / 66), Math.floor((innerHeight * 0.7) / 100)));
}
const ERF = 130; // zo breed wordt de tekening minstens opgezet; is het scherm smaller, dan valt rechts wat weg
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
  let S = 3;
  let breedte = 0;
  let kijkWas = null;
  const maat = () => {
    const kijk = document.body.classList.contains('kijk-boerderij');
    // Op de telefoon verandert de hoogte steeds als de adresbalk in- of uitschuift. Dan niets opnieuw
    // indelen, anders springt de boerderij op en neer: alleen bij een andere breedte (draaien) of stand.
    if (innerWidth === breedte && kijk === kijkWas) return;
    breedte = innerWidth;
    kijkWas = kijk;
    S = schaal(kijk);
    W = Math.ceil(innerWidth / S);
    // Het doek staat vast aan de onderkant en is zo hoog als het scherm maximaal kan worden;
    // wat er bovenaan buiten beeld valt is alleen lucht.
    H = Math.ceil(Math.max(innerHeight, screen.height || 0) / S);
    const zichtbaar = innerHeight / S;
    // in kijkstand komt de boerderij wat hoger te staan, met gras eronder
    const menu = document.querySelector('nav.menu');
    onder = kijk ? Math.max(Math.ceil(90 / S), Math.round((zichtbaar - 100) * 0.4)) : Math.ceil((menu?.offsetHeight ?? 0) / S);
    doek.width = W;
    doek.height = H;
    doek.style.width = `${W * S}px`;
    doek.style.height = `${H * S}px`;
    tekenBoerderij(ctx, Math.max(ERF, W), t, b, H, onder);
  };
  maat();
  removeEventListener('resize', opMaat);
  opMaat = maat;
  addEventListener('resize', maat);
  if (!rustig) {
    klok = setInterval(() => {
      if (document.hidden) return;
      t++;
      tekenBoerderij(ctx, Math.max(ERF, W), t, b, H, onder);
    }, 250);
  }
}

/** Herteken op de nieuwe maat, bijv. als het menu verdwijnt of terugkomt. */
export const herschaalBoerderij = () => opMaat?.();
