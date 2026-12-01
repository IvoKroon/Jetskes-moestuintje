import { PLANNER_AAN } from '../shared/functies.js';
import { sprite } from '../shared/sprites.js';
import { lees } from '../shared/opslag.js';
import { haalTop, vulLijst, vulLeeg } from '../shared/highscore.js';
import { startWillem } from './willem.js';
import { startDexter } from './dexter.js';
import { startBoerderij } from './boerderij.js';
import { aantalUnlocks, totaalUnlocks } from '../spel/spel-boerderij.js';
import { heeftBakkerij, munten, BAKKERIJ_PRIJS } from '../spel/spel-markt.js';
import { plaatjeUrl } from '../spel/spel-sprites.js';

function el(tag, klasse, tekst) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (tekst !== undefined) e.textContent = tekst;
  return e;
}

function moestuinKaart() {
  const tuin = el('a', 'knop breed');
  tuin.href = './planner/';
  const tuinTekst = el('span', '', 'Moestuin');
  tuinTekst.append(el('small', '', 'Plan je moestuintje en houd bij wat je doet'));
  tuin.append(sprite('kiemplant', { grootte: 40 }), tuinTekst);
  return tuin;
}

function render(root) {
  // De boerderij is de achtergrond (src/boerderij.js) en groeit met alles wat ze op de markt koopt.
  const kop = el('header', 'home-kop');
  const n = aantalUnlocks();
  const bekijk = el('button', 'knop breed bekijk-knop');
  bekijk.type = 'button';
  const bekijkTekst = el('span', '', 'Bekijk je boerderij');
  bekijkTekst.append(el('small', '', n ? `${n} van ${totaalUnlocks} gebouwd` : 'Nog leeg: bouw hem op de markt!'));
  bekijk.append(sprite('kiemplant', { grootte: 32 }), bekijkTekst);
  bekijk.addEventListener('click', () => kijkNaarBoerderij(true));
  kop.append(el('h1', '', 'Jetskes moestuintje'));

  const keuzes = el('div', 'keuzes');
  const spel = el('a', 'knop groen breed');
  spel.href = './spel/';
  const spelTekst = el('span', '', 'Tuinieren');
  spelTekst.append(el('small', '', 'Oogst snel, jaag de beestjes weg'));
  spel.append(sprite('tomaat', { grootte: 40 }), spelTekst);

  // De moestuinplanner staat voorlopig uit (shared/functies.js); dan is dit een leeg stukje zonder kaart.
  const tuin = PLANNER_AAN ? moestuinKaart() : document.createDocumentFragment();

  const markt = el('a', 'knop oranje breed');
  markt.href = './markt/';
  const marktTekst = el('span', '', 'Markt');
  marktTekst.append(el('small', '', 'Verkoop je oogst voor munten'));
  markt.append(sprite('wortel', { grootte: 40 }), marktTekst);

  // De bakkerij zit in de nieuwe keuken van de boerderij. Zolang die er niet is: grijze kaart met slotje,
  // die naar de markt gaat waar ze de keuken kan bouwen.
  const bakkerijOpen = heeftBakkerij();
  const bakkerij = el('a', `knop breed${bakkerijOpen ? '' : ' op-slot'}`);
  bakkerij.href = bakkerijOpen ? './bakkerij/' : './markt/#boerderij';
  const bakkerijTekst = el('span', '', bakkerijOpen ? 'Bakkerij' : 'Bakkerij (op slot)');
  bakkerijTekst.append(el('small', '', bakkerijOpen
    ? 'Bak lekkers van je oogst'
    : `Bouw eerst de nieuwe keuken op de markt: ${Math.min(munten(), BAKKERIJ_PRIJS)} van ${BAKKERIJ_PRIJS} munten gespaard`));
  const icoon = el('span', 'slot-icoon');
  icoon.append(sprite('brood', { grootte: 40 }));
  if (!bakkerijOpen) {
    icoon.append(Object.assign(document.createElement('img'), { src: plaatjeUrl('slot'), className: 'sprite slotje', alt: 'op slot' }));
  }
  bakkerij.append(icoon, bakkerijTekst);

  keuzes.append(bekijk, spel, tuin, markt, bakkerij);

  // Laatste actie uit de moestuinplanner, alleen als die er is
  const weetjes = el('section', 'kader weetjes');
  const laatste = PLANNER_AAN ? lees('moestuin.laatsteActie', null) : null;
  if (laatste?.tekst) weetjes.append(el('p', '', `Laatst in de tuin: ${laatste.tekst}`));
  else weetjes.hidden = true;

  // Online top 5 van het spel. Staat er meteen (met lege regels), zodat de pagina niet verspringt
  // als de scores binnenkomen; alleen als er niets op te halen valt verdwijnt hij weer.
  const online = el('section', 'kader weetjes online-top');
  const ol = el('ol');
  const alles = el('a', 'alle-scores', 'Bekijk de hele highscorelijst');
  alles.href = './highscore/';
  online.append(el('h2', '', 'Top 5 Tuinieren'), ol, alles);
  vulLeeg(ol, 5);
  haalTop().then((top) => {
    if (!top?.length) online.hidden = true;
    else vulLijst(ol, top.slice(0, 5));
  });

  root.replaceChildren(kop, keuzes, weetjes, online);
  startBoerderij();
}

// Bekijk je boerderij: alleen de kaarten verdwijnen, de boerderij blijft precies staan.
const terug = el('div', 'kijk-terug');
const terugKnop = el('button', 'knop', 'Terug');
terugKnop.type = 'button';
const marktLink = el('a', 'knop oranje', 'Bouw verder');
marktLink.href = './markt/#boerderij';
terugKnop.addEventListener('click', () => kijkNaarBoerderij(false));
const veegHint = el('p', 'veeg-hint', '\u2190 Veeg opzij om alles te zien \u2192');
veegHint.setAttribute('aria-hidden', 'true');
terug.append(terugKnop, marktLink, veegHint);
document.body.append(terug);

// Onthoud waar ze in het menu was, zodat het menu na Terug niet naar boven springt.
let menuScroll = 0;
function kijkNaarBoerderij(aan) {
  if (aan === document.body.classList.contains('kijk-boerderij')) return;
  if (aan) menuScroll = scrollY;
  document.body.classList.toggle('kijk-boerderij', aan);
  if (!aan) {
    // Weer helemaal naar links (met het huis), zoals de boerderij achter het menu staat.
    document.querySelector('.boerderij-veld')?.scrollTo(0, 0);
    scrollTo(0, menuScroll);
  }
  (aan ? terugKnop : document.querySelector('.bekijk-knop'))?.focus({ preventScroll: true });
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') kijkNaarBoerderij(false);
});

const app = document.getElementById('app');
render(app);

// Pijltje aan de rechterkant: er staat nog meer boerderij (kippen, haan, geitjes) rechts buiten beeld.
// Alleen als het scherm te smal is; verdwijnt zodra ze een stukje opzij geveegd heeft. Tikken veegt voor haar.
const veegPijl = el('button', 'veeg-pijl');
veegPijl.type = 'button';
veegPijl.setAttribute('aria-label', 'Kijk naar rechts');
veegPijl.innerHTML =
  '<svg viewBox="0 0 7 9" width="28" height="36" shape-rendering="crispEdges" aria-hidden="true">' +
  '<path fill="#2b1d14" d="M0 0h2v1h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v1h-2v-1h1v-1h1v-1h1v-1h1v-1h-1v-1h-1v-1h-1v-1h-1z"/></svg>';
document.body.append(veegPijl);
const veld = document.querySelector('.boerderij-veld');
veegPijl.addEventListener('click', () => veld?.scrollBy({ left: innerWidth * 0.6, behavior: 'smooth' }));
veld?.addEventListener(
  'scroll',
  () => document.body.classList.toggle('boerderij-gescrold', veld.scrollLeft > 8),
  { passive: true },
);
// Terug met de terugknop (pagina uit het geheugen van de browser): opnieuw tekenen,
// anders staat de bakkerij nog op slot terwijl ze hem net gekocht heeft.
// Ook Willem kan dan net gekocht zijn.
addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  render(app);
  startWillem();
  startDexter();
});
// Willem de engelenkat vliegt af en toe omhoog, als hij gekocht is (of met ?willem=1).
startWillem();
// Dexter brengt af en toe een zakje muntjes, als hij op de boerderij woont (of met ?dexter=1).
startDexter();
