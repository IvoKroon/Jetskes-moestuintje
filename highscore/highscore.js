// De hele online highscorelijst (tot 100 plekken), via dezelfde /api/highscores als het spel.
import { haalTop, laatsteNaam } from '../shared/highscore.js';

const AANTAL = 100;
const LADEN = 15; // zoveel lege regels staan er zolang de lijst laadt; genoeg om de knoppen onder de vouw te houden
const MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
const NIET_BEREIKBAAR = 'De highscore is nu even niet bereikbaar. Probeer het straks nog eens.';

const el = (tag, klasse, tekst) => {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (tekst !== undefined) e.textContent = tekst;
  return e;
};

// '2026-11-22' -> '22 nov 2026'
function datumTekst(d) {
  const [j, m, dag] = String(d || '').split('-').map(Number);
  return j && m && dag ? `${dag} ${MAANDEN[m - 1]} ${j}` : '';
}

// Eén regel van de lijst; lege regels (tijdens het laden) zijn precies even hoog als echte.
function regel(plek, naam, datum, score) {
  const li = el('li');
  const wie = el('span');
  wie.append(el('span', 'naam', naam), el('span', 'datum', datum || ' '));
  li.append(el('span', 'plek', plek), wie, el('span', 'score', score));
  return li;
}

const melding = document.getElementById('melding');
const lijst = document.getElementById('lijst');

lijst.replaceChildren(...Array.from({ length: LADEN }, (_, i) => {
  const li = regel(`${i + 1}.`, '...', '', '');
  li.classList.add('laden');
  return li;
}));

function nietGelukt(tekst) {
  melding.textContent = tekst;
  lijst.hidden = true;
}

haalTop(AANTAL).then((top) => {
  if (!top) return nietGelukt(NIET_BEREIKBAAR);
  if (!top.length) return nietGelukt('Nog niemand op de lijst. Speel een potje en wees de eerste!');
  const mijnNaam = laatsteNaam();
  lijst.replaceChildren(...top.map((s, i) => {
    const li = regel(`${i + 1}.`, s.naam, datumTekst(s.datum), String(Number(s.score)));
    if (mijnNaam && s.naam === mijnNaam) li.classList.add('jij');
    return li;
  }));
}, () => nietGelukt(NIET_BEREIKBAAR));
