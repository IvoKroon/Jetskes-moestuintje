import { PLANNER_AAN } from '../shared/functies.js';
import { sprite } from '../shared/sprites.js';
import { lees } from '../shared/opslag.js';
import { BEGROETING } from './config.js';
import { haalTop, vulLijst } from '../shared/highscore.js';
import { startWillem } from './willem.js';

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
  const kop = el('header', 'home-kop');
  const rij = el('div', 'sprites');
  ['wortel', 'tomaat', 'aardbei', 'radijs', 'pompoen'].forEach((naam, i) => {
    const s = sprite(naam, { grootte: 40, klasse: 'wiebel' });
    s.style.animationDelay = `${i * 0.2}s`;
    rij.append(s);
  });
  kop.append(rij, el('h1', '', 'Jetskes moestuintje'));

  const begroeting = el('section', 'kader begroeting');
  begroeting.append(
    el('h2', '', BEGROETING.titel),
    el('p', '', BEGROETING.tekst),
    el('p', 'afzender', BEGROETING.afzender),
  );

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

  // De bakkerij moet eerst gekocht worden (op de markt- of bakkerijpagina); de kaart linkt altijd
  const bakkerijOpen = lees('spel.bakkerij', false) === true;
  const bakkerij = el('a', 'knop breed');
  bakkerij.href = './bakkerij/';
  const bakkerijTekst = el('span', '', 'Bakkerij');
  bakkerijTekst.append(
    el('small', '', bakkerijOpen ? 'Bak lekkers van je oogst' : 'Op slot: koop hem voor 50 munten'),
  );
  bakkerij.append(sprite('brood', { grootte: 40 }), bakkerijTekst);

  keuzes.append(spel, tuin, markt, bakkerij);

  // Laatste actie uit de moestuinplanner, alleen als die er is
  const weetjes = el('section', 'kader weetjes');
  const laatste = PLANNER_AAN ? lees('moestuin.laatsteActie', null) : null;
  if (laatste?.tekst) weetjes.append(el('p', '', `Laatst in de tuin: ${laatste.tekst}`));
  else weetjes.hidden = true;

  // Online top 5 van het spel; verschijnt alleen als die er is
  const online = el('section', 'kader weetjes online-top');
  online.hidden = true;
  const ol = el('ol');
  online.append(el('h2', '', 'Top 5 Tuinieren'), ol);
  haalTop().then((top) => {
    if (!top?.length) return;
    vulLijst(ol, top.slice(0, 5));
    online.hidden = false;
  });

  root.replaceChildren(kop, begroeting, keuzes, weetjes, online);
}

const app = document.getElementById('app');
render(app);
// Terug met de terugknop (pagina uit het geheugen van de browser): opnieuw tekenen,
// anders staat de bakkerij nog op slot terwijl ze hem net gekocht heeft.
// Ook Willem kan dan net gekocht zijn.
addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  render(app);
  startWillem();
});
// Willem de engelenkat vliegt af en toe omhoog, als hij gekocht is (of met ?willem=1).
startWillem();
