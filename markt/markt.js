// De markt als eigen pagina: verkoop je oogst en taarten voor munten en bouw je boerderij uit.
// De voorraad, munten en katten zijn dezelfde als in het spel (localStorage via spel-markt.js).
import { voorraad, munten, verkoop, record, PRIJZEN, RECEPTEN, GEWAS_NAMEN, opbrengstVan, prijsTekst, WEGGEVEN, geefWeg } from '../spel/spel-markt.js';
import { UNLOCKS, heeft, kanKopen, koop, puntenTekort, unlockIcoon, aantalUnlocks, totaalUnlocks } from '../spel/spel-boerderij.js';
import { KAMERS, MAX_UPGRADES, kamerUpgrades, volgendeKamerPrijs, kanVerbouwen, verbouw } from '../spel/spel-boerderij.js';
import { plaatjeUrl } from '../spel/spel-sprites.js';
import { UPGRADES, MAX_NIVEAU, niveau, volgendePrijs, kanKopen as kanUpgraden, koopUpgrade, upgradeSprite } from '../spel/spel-upgrades.js';
import { bewaar } from '../shared/opslag.js';
import { geluid } from '../spel/spel-geluid.js';
import { controleer } from '../spel/spel-achievements.js';
import { vierAchievements } from '../spel/spel-unlock.js';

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

// Eén regel in een lijst: plaatje links, naam bovenaan, knop rechts, uitleg eronder over de volle breedte.
function rij({ klasse = '', foto, naam, bij, uitleg, rechts }) {
  const li = el('li', `rij ${klasse}`.trim());
  foto.classList.add('foto');
  const kop = el('div', 'naam');
  kop.append(el('strong', '', naam));
  if (bij) kop.append(bij);
  li.append(foto, kop);
  if (uitleg) li.append(typeof uitleg === 'string' ? el('small', 'uitleg', uitleg) : uitleg);
  if (rechts) li.append(rechts);
  return li;
}

// Koopknop met de prijs. Kan ze hem nog niet betalen, dan staat eronder hoeveel munten er nog missen.
function prijsKnop({ prijs, kan, label, opKlik }) {
  const vak = el('div', 'rechts');
  const knop = el('button', `knop klein${kan ? ' groen' : ''}`);
  knop.append(img(plaatjeUrl('muntje')), `${prijs}`);
  knop.disabled = !kan;
  knop.setAttribute('aria-label', label);
  knop.addEventListener('click', opKlik);
  vak.append(knop);
  if (!kan) vak.append(el('small', 'tekort', `nog ${prijs - munten()}`));
  return vak;
}

// Na het weggeven van vlierbessen staat er even een bedankje bovenaan de kraam.
let bedankje = null;
let bedankjeTimer;

// Vlierbessen verkoop je niet: die geef je weg met een eigen knop (hartje), zonder munten.
function weggeefRij(g, n) {
  const vak = el('div', 'rechts');
  const knop = el('button', 'knop klein roze');
  knop.append(img(plaatjeUrl('hartje')), 'Geef weg');
  knop.setAttribute('aria-label', `Geef ${n} ${meervoud(g, n)} weg`);
  knop.addEventListener('click', () => {
    const gift = geefWeg(g);
    if (!gift) return;
    geluid.wakker();
    geluid.hartje();
    bedankje = { g, ...gift };
    clearTimeout(bedankjeTimer);
    bedankjeTimer = setTimeout(() => { bedankje = null; toonKraam(); }, 4000);
    toonAlles();
  });
  vak.append(knop);
  return rij({ klasse: 'weggeven', foto: img(plaatjeUrl(g)), naam: `${n} ${meervoud(g, n)}`, bij: el('small', '', 'niet te koop'), uitleg: 'Deze geef je weg. Of kook er jam van in de bakkerij.', rechts: vak });
}

function toonKraam() {
  const v = voorraad();
  const lijst = $('kraam');
  lijst.replaceChildren();
  if (bedankje) {
    const { g, aantal, aan, totaal } = bedankje;
    const uitleg = `${aantal} ${meervoud(g, aantal)} voor ${aan}. Die zijn er blij mee! Al ${totaal} weggegeven.`;
    const li = rij({ klasse: 'bedankje', foto: img(plaatjeUrl('hartje')), naam: 'Weggegeven!', uitleg });
    li.setAttribute('role', 'status');
    lijst.append(li);
  }
  // eerst groente, dan taarten, in de volgorde van de prijslijst
  const soorten = Object.keys(PRIJZEN).filter((g) => v[g] > 0 && NAMEN[g]);
  const weg = WEGGEVEN.filter((g) => v[g] > 0);
  if (!soorten.length && !weg.length && !bedankje) {
    lijst.append(rij({ klasse: 'leeg', foto: img(plaatjeUrl('kiemplant')), naam: 'Nog niks te verkopen', uitleg: 'Ga oogsten bij Tuinieren!' }));
  }
  let alles = 0;
  for (const g of soorten) {
    const n = v[g];
    const totaal = opbrengstVan(g, n);
    alles += totaal;
    const vak = el('div', 'rechts');
    const knop = el('button', 'knop klein groen');
    knop.append(`+${totaal}`, img(plaatjeUrl('muntje')));
    knop.setAttribute('aria-label', `Verkoop ${n} ${meervoud(g, n)} voor ${totaal} munten`);
    knop.disabled = !totaal;
    knop.addEventListener('click', () => {
      const opbrengst = verkoop(g);
      geluid.wakker();
      geluid.hartje();
      plop(`+${opbrengst}`);
      toonAlles();
    });
    vak.append(knop);
    lijst.append(rij({ foto: img(plaatjeUrl(g)), naam: `${n} ${meervoud(g, n)}`, bij: el('small', '', prijsTekst(g)), rechts: vak }));
  }
  for (const g of weg) lijst.append(weggeefRij(g, v[g]));
  const allesKnop = $('allesKnop');
  allesKnop.hidden = soorten.length < 2;
  allesKnop.replaceChildren(`Verkoop alles +${alles}`, img(plaatjeUrl('muntje')));
}

// Je boerderij: wat je nog kunt kopen, de katten (komen bij een hoog genoeg record) en wat je al hebt.
function toonBoerderij() {
  $('boerderijTeller').textContent = `${aantalUnlocks()}/${totaalUnlocks}`;
  const koopLijst = $('boerderijLijst');
  const katLijst = $('kattenLijst');
  const bezitLijst = $('bezitLijst');
  koopLijst.replaceChildren();
  katLijst.replaceChildren();
  bezitLijst.replaceChildren();
  for (const u of UNLOCKS) {
    const heb = heeft(u.id);
    const foto = img(unlockIcoon(u.id).toDataURL(), 'sprite icoon');
    if (heb) {
      // Klein tegeltje: plaatje met de naam eronder
      const li = el('li');
      li.append(foto, el('span', '', u.naam));
      bezitLijst.append(li);
    } else if (u.punten) {
      // Kat: balkje van je record naar de punten die nodig zijn
      const nu = Math.min(record(), u.punten);
      const uitleg = el('div', 'uitleg');
      const balk = el('div', 'balk');
      balk.setAttribute('role', 'img');
      balk.setAttribute('aria-label', `je record ${record()} van ${u.punten} punten`);
      const vul = el('i');
      vul.style.width = `${Math.round((nu / u.punten) * 100)}%`;
      balk.append(vul);
      uitleg.append(el('small', '', u.tekst), balk, el('small', 'balk-tekst', `Record ${record()} van ${u.punten} punten`));
      foto.classList.add('op-slot');
      katLijst.append(rij({ foto, naam: u.naam, uitleg, rechts: el('span', 'punten', `nog ${puntenTekort(u.id)}`) }));
    } else {
      const kan = kanKopen(u.id);
      foto.classList.add('op-slot');
      const knop = prijsKnop({
        prijs: u.prijs,
        kan,
        label: `Koop ${u.naam} voor ${u.prijs} munten`,
        opKlik: () => {
          if (!koop(u.id)) return;
          geluid.wakker();
          geluid.level();
          plop(`-${u.prijs}`);
          toonAlles();
        },
      });
      koopLijst.append(rij({ klasse: kan ? 'kan' : '', foto, naam: u.naam, uitleg: u.tekst, rechts: knop }));
    }
  }
  // Lege stukjes niet laten zien
  for (const [kop, lijst, extra] of [['koopKop', koopLijst], ['kattenKop', katLijst, 'kattenUitleg'], ['bezitKop', bezitLijst]]) {
    const leeg = !lijst.children.length;
    $(kop).hidden = leeg;
    lijst.hidden = leeg;
    if (extra) $(extra).hidden = leeg;
  }
}

// Niveau-blokjes onder de naam (zelfde als bij het gereedschap)
function blokjes(n, max) {
  const sterren = el('span', 'niveau');
  sterren.setAttribute('role', 'img');
  sterren.setAttribute('aria-label', `niveau ${n} van ${max}`);
  for (let i = 0; i < max; i++) sterren.append(el('i', i < n ? 'aan' : ''));
  return sterren;
}

// Verbouwen: de keuken, badkamer en gym die je al hebt 3 keer upgraden (spel/spel-kamers.js).
// Elke upgrade maakt de kamer op de boerderij groter en de bonus sterker.
function toonVerbouwen() {
  const lijst = $('verbouwLijst');
  lijst.replaceChildren();
  for (const k of KAMERS) {
    if (!heeft(k.id)) continue;
    const n = kamerUpgrades(k.id);
    const klaar = n >= MAX_UPGRADES;
    const uitleg = klaar ? `${k.upgrades[n - 1]} Helemaal klaar!` : `Upgrade ${n + 1}: ${k.upgrades[n]}`;
    const foto = img(unlockIcoon(k.id).toDataURL(), 'sprite icoon');
    let rechts;
    if (klaar) {
      rechts = el('span', 'punten klaar', 'Klaar!');
    } else {
      const prijs = volgendeKamerPrijs(k.id);
      rechts = prijsKnop({
        prijs,
        kan: kanVerbouwen(k.id),
        label: `Maak de ${k.naam.toLowerCase()} groter voor ${prijs} munten`,
        opKlik: () => {
          if (!verbouw(k.id)) return;
          geluid.wakker();
          geluid.level();
          plop(`-${prijs}`);
          toonAlles();
        },
      });
    }
    const klasse = ['van-jou', !klaar && kanVerbouwen(k.id) ? 'kan' : ''].join(' ');
    lijst.append(rij({ klasse, foto, naam: k.naam, bij: blokjes(n, MAX_UPGRADES), uitleg, rechts }));
  }
  const leeg = !lijst.children.length;
  for (const id of ['verbouwKop', 'verbouwUitleg', 'verbouwLijst']) $(id).hidden = leeg;
}

// Gereedschap: blijvende upgrades voor het spel, elk met 3 niveaus (spel/spel-upgrades.js).
function toonGereedschap() {
  const lijst = $('gereedschapLijst');
  lijst.replaceChildren();
  for (const u of UPGRADES) {
    const n = niveau(u.id);
    const klaar = n >= MAX_NIVEAU;
    const sterren = el('span', 'niveau');
    sterren.setAttribute('role', 'img');
    sterren.setAttribute('aria-label', `niveau ${n} van ${MAX_NIVEAU}`);
    for (let i = 0; i < MAX_NIVEAU; i++) sterren.append(el('i', i < n ? 'aan' : ''));
    // Wat het volgende niveau doet (of het laatste, als hij klaar is)
    const uitleg = klaar ? `${u.niveaus[n - 1]} Helemaal klaar!` : n ? `Niveau ${n + 1}: ${u.niveaus[n]}` : u.niveaus[0];
    const foto = img(plaatjeUrl(upgradeSprite(u, n)), `sprite icoon${n ? '' : ' op-slot'}`);
    let rechts;
    if (klaar) {
      rechts = el('span', 'punten klaar', 'Klaar!');
    } else {
      const prijs = volgendePrijs(u.id);
      const kan = kanUpgraden(u.id);
      rechts = prijsKnop({
        prijs,
        kan,
        label: `${n ? 'Maak' : 'Koop'} ${u.naam} ${n ? `niveau ${n + 1}` : ''} voor ${prijs} munten`,
        opKlik: () => {
          if (!koopUpgrade(u.id)) return;
          geluid.wakker();
          geluid.level();
          plop(`-${prijs}`);
          toonAlles();
        },
      });
    }
    const klasse = [n ? 'van-jou' : '', !klaar && kanUpgraden(u.id) ? 'kan' : ''].join(' ');
    lijst.append(rij({ klasse, foto, naam: u.naam, bij: sterren, uitleg, rechts }));
  }
}

// Snelknoppen bovenin: groen stipje als je daar nu iets kunt doen.
function toonSnel() {
  const v = voorraad();
  const zet = (naar, aan) => document.querySelector(`.snel a[data-naar="${naar}"]`).classList.toggle('stip', aan);
  zet('kraamKader', Object.keys(PRIJZEN).some((g) => NAMEN[g] && opbrengstVan(g, v[g] ?? 0) > 0) || WEGGEVEN.some((g) => v[g] > 0));
  zet('boerderij', UNLOCKS.some((u) => kanKopen(u.id)) || KAMERS.some((k) => kanVerbouwen(k.id)));
  zet('gereedschap', UPGRADES.some((u) => kanUpgraden(u.id)));
}

// Welk stuk is nu in beeld? Die knop wordt geel.
function kleurSnel() {
  const grens = document.querySelector('.markt-balk').getBoundingClientRect().bottom + 24;
  const knoppen = [...document.querySelectorAll('.snel a')];
  let actief = knoppen[0];
  for (const a of knoppen) if ($(a.dataset.naar).getBoundingClientRect().top <= grens) actief = a;
  // helemaal onderaan: het laatste stuk
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) actief = knoppen.at(-1);
  for (const a of knoppen) a.classList.toggle('actief', a === actief);
}

function toonAlles() {
  // Na kopen of verkopen: misschien een achievement gehaald (1000 munten, alle gereedschap, hele boerderij).
  // De munten erbij staan dan meteen in de beurs; na de laatste melding tekenen we alles nog een keer.
  const nieuw = controleer();
  if (nieuw.length) vierAchievements(nieuw, toonAlles);
  toonBeurs();
  toonKraam();
  toonBoerderij();
  toonVerbouwen();
  toonGereedschap();
  toonSnel();
  kleurSnel();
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

// Testen zonder te spelen: markt/?vlierbes=350 zet zoveel vlierbessen in je voorraad.
const testBessen = new URLSearchParams(location.search).get('vlierbes');
if (testBessen != null && Number(testBessen) >= 0) bewaar('spel.voorraad', { ...voorraad(), vlierbes: Math.floor(Number(testBessen)) });

// Testen zonder te spelen: markt/?munten=1000 zet je munten op 1000.
const testMunten = Number(new URLSearchParams(location.search).get('munten'));
if (testMunten >= 0 && new URLSearchParams(location.search).has('munten')) bewaar('spel.munten', Math.floor(testMunten));

// Komt ze terug van het spel (of een ander tabblad), dan meteen de nieuwe oogst laten zien
window.addEventListener('pageshow', toonAlles);
window.addEventListener('storage', toonAlles);

for (const i of document.querySelectorAll('img[data-sprite]')) i.src = plaatjeUrl(i.dataset.sprite);
$('snelBoerderij').src = unlockIcoon('kippen').toDataURL();
addEventListener('scroll', kleurSnel, { passive: true });
tekenLuifel();
toonAlles();
