// De markt als eigen pagina: verkoop je oogst en taarten voor munten en bouw je boerderij uit.
// De voorraad, munten en katten zijn dezelfde als in het spel (localStorage via spel-markt.js).
import { voorraad, munten, verkoop, heeftBakkerij, record, PRIJZEN, RECEPTEN, GEWAS_NAMEN, opbrengstVan, prijsTekst } from '../spel/spel-markt.js';
import { UNLOCKS, heeft, kanKopen, koop, puntenTekort, unlockIcoon, aantalUnlocks, totaalUnlocks } from '../spel/spel-boerderij.js';
import { plaatjeUrl } from '../spel/spel-sprites.js';
import { UPGRADES, MAX_NIVEAU, niveau, volgendePrijs, kanKopen as kanUpgraden, koopUpgrade, upgradeSprite } from '../spel/spel-upgrades.js';
import { bewaar } from '../shared/opslag.js';
import { geluid } from '../spel/spel-geluid.js';

const NAMEN = { ...GEWAS_NAMEN, ...RECEPTEN };
const $ = (id) => document.getElementById(id);
const el = (tag, klasse, tekst) => {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (tekst !== undefined) e.textContent = tekst;
  return e;
};
const img = (src, klasse = 'sprite') => Object.assign(document.createElement('img'), { src, className: klasse, alt: '' });
const meervoud = (g, n) => (n === 1 ? NAMEN[g].klein ?? NAMEN[g].naam.toLowerCase() : NAMEN[g].meer);

// Kort muntjesgeluid plus een tekstje dat even boven de beurs verschijnt
function plop(tekst) {
  const p = el('span', 'plop', tekst);
  $('beurs').append(p);
  setTimeout(() => p.remove(), 900);
}

function toonBeurs() {
  const b = $('beurs');
  b.replaceChildren(img(plaatjeUrl('muntje')), el('span', '', `${munten()} munten`));
}

function toonKraam() {
  const v = voorraad();
  const lijst = $('kraam');
  lijst.replaceChildren();
  // eerst groente, dan taarten, in de volgorde van de prijslijst
  const soorten = Object.keys(PRIJZEN).filter((g) => v[g] > 0 && NAMEN[g]);
  if (!soorten.length) {
    const li = el('li', 'leeg');
    li.append(img(plaatjeUrl('kiemplant')), el('span', '', 'Nog niks te verkopen. Ga oogsten bij Tuinieren!'));
    lijst.append(li);
  }
  for (const g of soorten) {
    const n = v[g];
    const totaal = opbrengstVan(g, n);
    const li = el('li');
    const wat = el('div', 'wat');
    wat.append(el('strong', '', `${n} ${meervoud(g, n)}`), el('small', '', prijsTekst(g)));
    const knop = el('button', 'knop klein groen');
    knop.append(`+${totaal}`, img(plaatjeUrl('muntje')));
    knop.setAttribute('aria-label', `Verkoop ${n} ${meervoud(g, n)} voor ${totaal} munten`);
    knop.disabled = !totaal; // bijv. 3 vlierbessen: nog geen hele munt waard
    knop.addEventListener('click', () => {
      const opbrengst = verkoop(g);
      geluid.wakker();
      geluid.hartje();
      plop(`+${opbrengst}`);
      toonAlles();
    });
    li.append(img(plaatjeUrl(g)), wat, knop);
    lijst.append(li);
  }
  $('allesKnop').hidden = soorten.length < 2;
}

// Je boerderij: dieren en verbouwingen koop je hier, de katten komen bij een hoog genoeg record.
function toonBoerderij() {
  $('boerderijTeller').textContent = `${aantalUnlocks()} van ${totaalUnlocks} op je boerderij`;
  const lijst = $('boerderijLijst');
  lijst.replaceChildren();
  for (const u of UNLOCKS) {
    const heb = heeft(u.id);
    const li = el('li', heb ? 'van-jou' : '');
    const foto = img(unlockIcoon(u.id).toDataURL(), `sprite icoon${heb ? '' : ' op-slot'}`);
    const wie = el('div', 'wie');
    let uitleg = u.tekst;
    if (heb) uitleg = u.id === 'keuken' ? 'Klaar! De bakkerij is open.' : 'Staat op je boerderij!';
    // Bij een korte uitleg (Dexter) blijft alleen de tekst staan; het tekort staat er al naast.
    else if (u.punten && !u.kort) uitleg = `${u.tekst} Komt bij ${u.punten} punten in één potje (je record: ${record()}).`;
    wie.append(el('strong', '', u.naam), el('small', '', uitleg));
    li.append(foto, wie);
    if (!heb && u.punten) {
      li.append(el('span', 'punten', `nog ${puntenTekort(u.id)}`));
    } else if (!heb) {
      const kan = kanKopen(u.id);
      const knop = el('button', `knop klein${kan ? ' groen' : ''}`);
      knop.append(img(plaatjeUrl('muntje')), `${u.prijs}`);
      knop.disabled = !kan;
      knop.setAttribute('aria-label', `Koop ${u.naam} voor ${u.prijs} munten`);
      knop.addEventListener('click', () => {
        if (!koop(u.id)) return;
        geluid.wakker();
        geluid.level();
        plop(`-${u.prijs}`);
        toonAlles();
      });
      li.append(knop);
    }
    lijst.append(li);
  }
}

// Gereedschap: blijvende upgrades voor het spel, elk met 3 niveaus (spel/spel-upgrades.js).
function toonGereedschap() {
  const lijst = $('gereedschapLijst');
  lijst.replaceChildren();
  for (const u of UPGRADES) {
    const n = niveau(u.id);
    const klaar = n >= MAX_NIVEAU;
    const li = el('li', n ? 'van-jou' : '');
    const wie = el('div', 'wie');
    const naam = el('strong', '', u.naam);
    const sterren = el('span', 'niveau');
    sterren.setAttribute('aria-label', `niveau ${n} van ${MAX_NIVEAU}`);
    for (let i = 0; i < MAX_NIVEAU; i++) sterren.append(el('i', i < n ? 'aan' : ''));
    // Wat het volgende niveau doet (of het laatste, als hij klaar is)
    const uitleg = klaar ? `${u.niveaus[n - 1]} Helemaal klaar!` : n ? `Niveau ${n + 1}: ${u.niveaus[n]}` : u.niveaus[0];
    wie.append(naam, sterren, el('small', '', uitleg));
    li.append(img(plaatjeUrl(upgradeSprite(u, n)), `sprite icoon${n ? '' : ' op-slot'}`), wie);
    if (klaar) {
      li.append(el('span', 'punten', 'Klaar!'));
    } else {
      const prijs = volgendePrijs(u.id);
      const kan = kanUpgraden(u.id);
      const knop = el('button', `knop klein${kan ? ' groen' : ''}`);
      knop.append(img(plaatjeUrl('muntje')), `${prijs}`);
      knop.disabled = !kan;
      knop.setAttribute('aria-label', `${n ? 'Maak' : 'Koop'} ${u.naam} ${n ? `niveau ${n + 1}` : ''} voor ${prijs} munten`);
      knop.addEventListener('click', () => {
        if (!koopUpgrade(u.id)) return;
        geluid.wakker();
        geluid.level();
        plop(`-${prijs}`);
        toonAlles();
      });
      li.append(knop);
    }
    lijst.append(li);
  }
}

// Is de keuken er, dan staat hier een knop naar de bakkerij.
function toonBakkerij() {
  const plek = $('bakkerijPlek');
  plek.replaceChildren();
  if (!heeftBakkerij()) return;
  const a = el('a', 'knop breed');
  a.href = '../bakkerij/';
  a.append(img(plaatjeUrl('brood')), 'Naar de bakkerij');
  plek.append(a);
}

function toonAlles() {
  toonBeurs();
  toonBakkerij();
  toonKraam();
  toonBoerderij();
  toonGereedschap();
}

$('allesKnop').addEventListener('click', () => {
  const v = voorraad();
  let opbrengst = 0;
  for (const g of Object.keys(PRIJZEN)) if (v[g] > 0) opbrengst += verkoop(g);
  geluid.wakker();
  geluid.level();
  plop(`+${opbrengst}`);
  toonAlles();
});

// Rood-witte marktluifel in pixels
function tekenLuifel() {
  const c = $('luifel');
  const w = 40, h = 7;
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  for (let x = 0; x < w; x++) {
    ctx.fillStyle = Math.floor(x / 5) % 2 ? '#fff6d9' : '#e43b44';
    const diep = x % 5 === 2 ? h : h - 1; // geschulpte onderrand
    ctx.fillRect(x, 0, 1, diep);
  }
  ctx.fillStyle = '#2b1d14';
  ctx.fillRect(0, 0, w, 1);
}

// Testen zonder te spelen: markt/?munten=1000 zet je munten op 1000.
const testMunten = Number(new URLSearchParams(location.search).get('munten'));
if (testMunten >= 0 && new URLSearchParams(location.search).has('munten')) bewaar('spel.munten', Math.floor(testMunten));

// Komt ze terug van het spel (of een ander tabblad), dan meteen de nieuwe oogst laten zien
window.addEventListener('pageshow', toonAlles);
window.addEventListener('storage', toonAlles);

for (const i of document.querySelectorAll('img[data-sprite]')) i.src = plaatjeUrl(i.dataset.sprite);
tekenLuifel();
toonAlles();
