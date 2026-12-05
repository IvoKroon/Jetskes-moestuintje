// Alle achievements op een rij: wat je al gehaald hebt (met datum) en wat je nog kunt halen (met hoe ver je bent).
// De achievements zelf staan in spel/spel-achievements.js.
// Testen: ?achievements=alle (alles gehaald, niks bewaard) en ?feest=<id> (de feestmelding, niks bewaard).
import { ACHIEVEMENTS, behaald, voortgang, controleer, achievement } from '../spel/spel-achievements.js';
import { vierAchievements, achievementPlaatje, alienTekst, geheimPlaatje } from '../spel/spel-unlock.js';
import { plaatjeUrl } from '../spel/spel-sprites.js';

const $ = (id) => document.getElementById(id);
const el = (tag, klasse, tekst) => {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (tekst !== undefined) e.textContent = tekst;
  return e;
};
const img = (src, klasse = 'sprite') => Object.assign(document.createElement('img'), { src, className: klasse, alt: '' });
const getal = (n) => n.toLocaleString('nl-NL');
const datumTekst = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });

function kaart(a, wanneer) {
  const li = el('li', `kaartje${wanneer ? ' gehaald' : ''}`);
  // een geheime achievement die je nog niet hebt: alienschrift, en een alienteken als plaatje
  const verborgen = a.geheim && !wanneer;
  if (verborgen) li.classList.add('geheim');
  const foto = img(verborgen ? geheimPlaatje(a) : achievementPlaatje(a), 'sprite foto');
  li.append(foto);

  const midden = el('div', 'midden');
  if (verborgen) {
    const naam = el('strong', 'naam');
    naam.append(alienTekst(a.naam));
    const uitleg = el('small', 'uitleg');
    uitleg.append(alienTekst(a.tekst));
    midden.append(naam, uitleg, el('small', 'wanneer', 'Geheim! Niemand weet wat hier staat...'));
  } else midden.append(el('strong', 'naam', a.naam), el('small', 'uitleg', a.tekst));
  if (wanneer) {
    midden.append(el('small', 'wanneer', `Gehaald op ${datumTekst(wanneer)}`));
  } else {
    const { nu, doel } = voortgang(a);
    if (doel > 1) {
      const balk = el('div', 'balk');
      balk.setAttribute('role', 'img');
      balk.setAttribute('aria-label', `${getal(nu)} van ${getal(doel)}`);
      const vul = el('div');
      vul.style.width = `${(nu / doel) * 100}%`;
      balk.append(vul);
      midden.append(balk, el('small', 'wanneer', `${getal(nu)} van ${getal(doel)}`));
    }
  }
  li.append(midden);

  const beloning = el('span', 'beloning');
  beloning.append(img(plaatjeUrl('muntje')), `${wanneer ? '' : '+'}${a.munten}`);
  beloning.title = wanneer ? `Je kreeg ${a.munten} munten` : `Je krijgt ${a.munten} munten`;
  li.append(beloning);
  return li;
}

function teken() {
  const b = behaald();
  const gehaald = ACHIEVEMENTS.filter((a) => b[a.id]);
  const nog = ACHIEVEMENTS.filter((a) => !b[a.id]);
  const verdiend = gehaald.reduce((s, a) => s + a.munten, 0);
  $('samen').textContent = gehaald.length
    ? `${gehaald.length} van de ${ACHIEVEMENTS.length} gehaald, samen ${verdiend} munten verdiend.`
    : `Nog niks gehaald. Haal ze alle ${ACHIEVEMENTS.length} en verdien munten!`;
  $('samenBalk').style.width = `${(gehaald.length / ACHIEVEMENTS.length) * 100}%`;
  // nieuwste eerst
  gehaald.sort((x, y) => (b[y.id] > b[x.id] ? 1 : b[y.id] < b[x.id] ? -1 : 0));
  $('gehaald').replaceChildren(...gehaald.map((a) => kaart(a, b[a.id])));
  $('nog').replaceChildren(...nog.map((a) => kaart(a, null)));
  $('gehaaldKop').hidden = $('gehaald').hidden = !gehaald.length;
  $('nogKop').hidden = $('nog').hidden = !nog.length;
}

for (const plaatje of document.querySelectorAll('img[data-sprite]')) plaatje.src = plaatjeUrl(plaatje.dataset.sprite);
// Al iets verdiend dat nog niet gevierd is (bijv. 1000 munten gespaard)? Dan eerst het feestje.
const nieuw = controleer();
teken();
if (nieuw.length) vierAchievements(nieuw, teken);
const feest = achievement(new URLSearchParams(location.search).get('feest'));
if (feest) vierAchievements([feest]);
addEventListener('pageshow', (e) => e.persisted && teken());
