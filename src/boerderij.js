// De boerderij als achtergrond van de homepage: een vast canvas achter alles, schermvullend,
// met hele pixels (zie schaal()). Het huis staat onderin, net boven het menu;
// erboven komt zoveel lucht als het scherm hoog is. Een paar keer per seconde opnieuw getekend zodat de dieren bewegen.
// De lucht ligt op een eigen laag erachter. De wolkjes daarin zijn losse plaatjes die de browser zelf
// vloeiend laat drijven (Web Animations, op de grafische kaart), zodat ze niet per hele pixel verspringen.
// Testen met alles erop: open de homepage met ?boerderij=alles
import { tekenBoerderij, tekenLucht, wolkjes, bezit, UNLOCKS } from '../spel/spel-boerderij.js';

// Hoe groot een spritepixel op het scherm is: groot, zodat het huis het scherm vult; de menukaarten
// vallen eroverheen. Het huis met dak is zo'n 66 pixels breed: dat moet altijd passen.
function schaal() {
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
let luchtLaag = null;
let b = new Set();
let herteken = () => {};

/** Dexter loopt even weg van zijn plekje naast het pad (src/dexter.js) en komt daarna terug. */
export function dexterOpBezoek(weg) {
  if (weg) b.delete('dexter');
  else if (welkeUnlocks().has('dexter')) b.add('dexter');
  herteken();
}

// Achterste laag: de lucht (een stil doek) met daarin de drijvende wolkjes.
function zetLucht(W, H, S, onder) {
  if (!luchtLaag) {
    luchtLaag = document.createElement('div');
    luchtLaag.className = 'boerderij-lucht';
    luchtLaag.setAttribute('aria-hidden', 'true');
    document.body.prepend(luchtLaag);
  }
  luchtLaag.style.width = `${W * S}px`;
  luchtLaag.style.height = `${H * S}px`;
  const achter = document.createElement('canvas');
  achter.className = 'sprite';
  achter.width = W;
  achter.height = H;
  achter.style.width = `${W * S}px`;
  achter.style.height = `${H * S}px`;
  tekenLucht(achter.getContext('2d'), W, H, onder);
  const lagen = [achter];
  for (const w of wolkjes(W, H, onder)) {
    const el = w.plaatje;
    el.className = 'sprite wolkje';
    el.style.width = `${el.width * S}px`;
    el.style.height = `${el.height * S}px`;
    el.style.top = `${w.y * S}px`;
    // in schermpixels: van x = -20 tot x = periode - 20, en dan weer opnieuw (net buiten beeld)
    const van = -20 * S;
    const tot = (w.periode - 20) * S;
    const duur = (w.periode / w.snel) * 1000;
    if (rustig) {
      el.style.transform = `translateX(${van + w.x0 * S}px)`;
    } else {
      el.animate([{ transform: `translateX(${van}px)` }, { transform: `translateX(${tot}px)` }], {
        duration: duur,
        iterations: Infinity,
        easing: 'linear',
        delay: -(w.x0 / w.snel) * 1000, // begin halverwege, zodat de wolkjes verspreid staan
      });
    }
    lagen.push(el);
  }
  luchtLaag.replaceChildren(...lagen);
}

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
  b = welkeUnlocks();

  let t = 0;
  let W = 0;
  let H = 0;
  let onder = 0;
  let S = 3;
  let breedte = 0;
  const maat = () => {
    // Op de telefoon verandert de hoogte steeds als de adresbalk in- of uitschuift. Dan niets opnieuw
    // indelen, anders springt de boerderij op en neer: alleen bij een andere breedte (draaien).
    if (innerWidth === breedte) return;
    breedte = innerWidth;
    S = schaal();
    W = Math.ceil(innerWidth / S);
    // Het doek staat vast aan de onderkant en is zo hoog als het scherm maximaal kan worden;
    // wat er bovenaan buiten beeld valt is alleen lucht. Onderin staat het menu over het gras.
    H = Math.ceil(Math.max(innerHeight, screen.height || 0) / S);
    const menu = document.querySelector('nav.menu');
    onder = Math.ceil((menu?.offsetHeight ?? 0) / S);
    doek.width = W;
    doek.height = H;
    doek.style.width = `${W * S}px`;
    doek.style.height = `${H * S}px`;
    zetLucht(W, H, S, onder);
    tekenBoerderij(ctx, Math.max(ERF, W), t, b, H, onder);
  };
  herteken = () => tekenBoerderij(ctx, Math.max(ERF, W), t, b, H, onder);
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
