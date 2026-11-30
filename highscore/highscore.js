// De hele online highscorelijst (tot 100 plekken), via dezelfde /api/highscores als het spel.
import { haalTop, laatsteNaam } from '../shared/highscore.js';

const AANTAL = 100;
const MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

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

const melding = document.getElementById('melding');
const lijst = document.getElementById('lijst');

haalTop(AANTAL).then((top) => {
  if (!top) {
    melding.textContent = 'De highscore is nu even niet bereikbaar. Probeer het straks nog eens.';
    return;
  }
  if (!top.length) {
    melding.textContent = 'Nog niemand op de lijst. Speel een potje en wees de eerste!';
    return;
  }
  const mijnNaam = laatsteNaam();
  lijst.replaceChildren(...top.map((s, i) => {
    const li = el('li');
    if (mijnNaam && s.naam === mijnNaam) li.classList.add('jij');
    const naam = el('span', 'naam', s.naam);
    const datum = datumTekst(s.datum);
    const wie = el('span');
    wie.append(naam);
    if (datum) wie.append(el('span', 'datum', datum));
    li.append(el('span', 'plek', `${i + 1}.`), wie, el('span', 'score', String(Number(s.score))));
    return li;
  }));
  melding.textContent = '';
  lijst.hidden = false;
}, () => {
  melding.textContent = 'De highscore is nu even niet bereikbaar. Probeer het straks nog eens.';
});
