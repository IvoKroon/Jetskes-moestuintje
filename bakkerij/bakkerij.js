// De bakkerij: van je oogst uit het spel bak je taarten. Die verkoop je op de markt (markt/)
// voor meer munten dan de losse groente. Voorraad en munten deelt hij met het spel en de markt.
import {
  RECEPTEN, GEWAS_NAMEN, RUILEN, BAKKERIJ_PRIJS,
  voorraad, munten, kanBakken, bak, beurs, heeftBakkerij, koopBakkerij,
  heeftDier, kanRuilen, ruil, losseWaarde, receptBekend, KATTEN, KAT_PUNTEN, prijsVan, receptOpSlot,
} from '../spel/spel-markt.js';
import { plaatjeUrl } from '../spel/spel-sprites.js';
import { geluid } from '../spel/spel-geluid.js';
import { boerderijPlaatje } from '../spel/spel-boerderij.js';
import { telBak, telRuil, controleer } from '../spel/spel-achievements.js';
import { vierAchievements } from '../spel/spel-unlock.js';

const $ = (id) => document.getElementById(id);
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wacht = (ms) => new Promise((ok) => setTimeout(ok, rustig ? Math.min(ms, 150) : ms));

const el = (tag, klasse, tekst) => {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (tekst !== undefined) e.textContent = tekst;
  return e;
};
const img = (naam, klasse = '') => Object.assign(document.createElement('img'), { src: plaatjeUrl(naam), className: `sprite ${klasse}`.trim(), alt: '' });

/** "1 wortel", "3 wortels", "2 wortelcakes" */
const hoeveel = (n, ding) => {
  const namen = GEWAS_NAMEN[ding] ?? RUILEN[ding] ?? RECEPTEN[ding];
  return `${n} ${n === 1 ? namen.klein ?? namen.naam.toLowerCase() : namen.meer}`;
};
// afgerond, want 100 vlierbessen van 0.01 is in JavaScript niet altijd precies 1
const losWaard = (recept) => Math.round(Object.entries(RECEPTEN[recept].nodig).reduce((s, [g, n]) => s + n * losseWaarde(g), 0) * 10) / 10;
const VIJF = 5;
const werkwoord = (r) => (r.maken || r.kook === 'melk' ? 'maken' : r.kook ? 'koken' : 'bakken');
const aantalTeBakken = (recept, v) => Math.min(...Object.entries(RECEPTEN[recept].nodig).map(([g, n]) => Math.floor((v[g] ?? 0) / n)));

function tekenDicht() {
  const tekort = BAKKERIJ_PRIJS - munten();
  $('dichtTekst').textContent = tekort > 0
    ? `De bakkerij zit in de nieuwe keuken van je boerderij. Bouw de keuken voor ${BAKKERIJ_PRIJS} munten. Je mist nog ${tekort} munten: verkoop je oogst op de markt!`
    : `De bakkerij zit in de nieuwe keuken van je boerderij. Bouw de keuken voor ${BAKKERIJ_PRIJS} munten en bak lekkers van je oogst.`;
  $('dichtBalk').style.width = `${Math.min(munten() / BAKKERIJ_PRIJS, 1) * 100}%`;
  const knop = $('koopBakkerij');
  knop.replaceChildren(img('muntje'), `Bouw de keuken: ${BAKKERIJ_PRIJS}`);
  knop.disabled = tekort > 0;
  knop.classList.toggle('groen', tekort <= 0);
}

function tekenOogst(v) {
  const lijst = $('oogst');
  lijst.replaceChildren();
  let iets = false;
  for (const g of Object.keys(GEWAS_NAMEN)) {
    const n = v[g] ?? 0;
    iets ||= n > 0;
    const li = el('li', n ? '' : 'leeg');
    li.append(img(g), el('span', '', `${n}`));
    li.title = hoeveel(n, g);
    lijst.append(li);
  }
  $('geenOogst').hidden = iets;
}

// Dieren voeren: geef de kippen graan, dan leggen ze eieren; geef de geitjes appels, dan geven ze melk.
// Elk dier staat er groot bij, de knop zegt wat je geeft ("Geef 2 graan"), en na het voeren
// zie je het graan bij de kip vallen, pikt ze het op en rolt er een ei uit.
const DIER = {
  kippen: { titel: 'Je kippen', plaatje: 'kip', bezig: 'kipPik', geluid: 'Tok tok!', eet: 'aten', geeft: 'legden' },
  geitjes: { titel: 'Je geitjes', plaatje: 'geit', bezig: 'geitSpring', geluid: 'Mèèh!', eet: 'aten', geeft: 'gaven' },
};
const dierUrl = (naam) => boerderijPlaatje(naam).toDataURL();
const lijstje = (delen) => (delen.length > 1 ? `${delen.slice(0, -1).join(', ')} en ${delen.at(-1)}` : delen[0]);
/** Wat je net gevoerd hebt, per ruil; blijft staan tot je weggaat. */
const gevoerd = {};

function tekenRuilen(v) {
  const lijst = $('ruilen');
  lijst.replaceChildren();
  for (const [wat, r] of Object.entries(RUILEN)) {
    const heb = v[wat] ?? 0;
    const dier = heeftDier(r.dier);
    const d = DIER[r.dier];
    const x = kanRuilen(wat, v);
    const li = el('li', dier ? (x ? 'kan' : '') : 'op-slot');
    const voer = Object.keys(r.voor);
    const voerNamen = lijstje(voer.map((g) => GEWAS_NAMEN[g].meer));

    // Kop: het dier groot, met wat het lust
    const kop = el('div', 'dier-kop');
    const plek = el('div', 'dier-plek');
    const beest = Object.assign(document.createElement('img'), { src: dierUrl(d.plaatje), className: 'sprite dier', alt: '' });
    plek.append(beest);
    if (!dier) plek.append(el('span', 'slotje', '🔒'));
    const naam = el('div', 'dier-naam');
    naam.append(el('strong', '', dier ? d.titel : r.dierNaam[0].toUpperCase() + r.dierNaam.slice(1)));
    naam.append(el('small', '', dier ? `Lusten ${voerNamen}. Dan ${r.doen} ${r.meer}.` : `Koop ${r.dierNaam} op de markt. Voer ze ${voerNamen}, dan ${r.doen} ${r.meer}.`));
    kop.append(plek, naam);
    li.append(kop);

    // De som: 2 graan -> 1 ei, met hoeveel je er al hebt
    const som = el('div', 'som');
    for (const [g, n] of Object.entries(r.voor)) som.append(el('span', '', `${n}`), img(g));
    som.append(el('span', 'pijl', '→'), el('span', '', '1'), img(wat));
    const stapel = el('span', 'heb', `${heb}`);
    stapel.title = `Je hebt ${hoeveel(heb, wat)}`;
    som.append(stapel);
    li.append(som);

    if (dier) {
      const uitleg = lijstje(Object.entries(r.voor).map(([g, n]) => hoeveel(n, g)));
      const knoppen = el('div', 'ruil-knoppen');
      const een = el('button', `knop klein${x ? ' groen' : ''}`);
      een.append(img(voer[0]), `Geef ${uitleg}`);
      een.disabled = !x;
      een.setAttribute('aria-label', `Geef je ${r.dierNaam} ${uitleg}, dan ${r.doen} 1 ${r.naam.toLowerCase()}`);
      een.addEventListener('click', () => voerDier(wat, 1, li));
      const alles = el('button', `knop klein${x > 1 ? ' groen' : ''}`, x > 1 ? `Geef alles (${x}x)` : 'Geef alles');
      alles.disabled = x < 2;
      alles.setAttribute('aria-label', `Geef je ${r.dierNaam} alles, dan ${r.doen} ${hoeveel(x, wat)}`);
      alles.addEventListener('click', () => voerDier(wat, x, li));
      knoppen.append(een, alles);
      li.append(knoppen);
      if (!x && !gevoerd[wat]) li.append(el('p', 'klein voer-tip', `Nog geen ${voerNamen} genoeg. Oogst ${voerNamen} in Tuinieren!`));
      if (gevoerd[wat]) li.append(el('p', 'klein gevoerd', gevoerd[wat]));
    }
    lijst.append(li);
  }
}

let voeren = false;

/** Voert het dier: voer valt naar beneden, het dier eet, er komt een ei of fles melk uit. */
async function voerDier(wat, aantal, li) {
  if (voeren) return;
  const r = RUILEN[wat];
  const d = DIER[r.dier];
  const voer = Object.entries(r.voor);
  const x = ruil(wat, aantal);
  if (!x) return teken();
  voeren = true;
  const nieuw = telRuil(wat, x);
  geluid.wakker();
  geluid.tik();
  li.querySelectorAll('button').forEach((b) => { b.disabled = true; });
  li.classList.add('aan-het-eten');

  const plek = li.querySelector('.dier-plek');
  const beest = plek.querySelector('.dier');
  // het voer valt in een paar korrels/appeltjes naar het dier toe
  const vallers = el('div', 'vallers');
  vallers.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 4; i++) {
    const korrel = img(voer[i % voer.length][0], 'valler');
    korrel.style.setProperty('--i', i);
    korrel.style.setProperty('--x', `${(i % 2 ? 1 : -1) * (6 + i * 4)}px`);
    vallers.append(korrel);
  }
  plek.append(vallers);
  await wacht(450);

  // het dier eet: wisselt een paar keer tussen staan en pikken/springen
  geluid.tok();
  const ballon = el('span', 'ballon', d.geluid);
  ballon.setAttribute('aria-hidden', 'true');
  plek.append(ballon);
  for (let i = 0; i < 4; i++) {
    beest.src = dierUrl(i % 2 ? d.plaatje : d.bezig);
    await wacht(130);
  }
  beest.src = dierUrl(d.plaatje);

  // en daar is het ei (of de melk)
  const uit = el('span', 'uit');
  uit.append(img(wat), el('span', '', `+${x}`));
  uit.setAttribute('aria-hidden', 'true');
  plek.append(uit);
  geluid.level?.();
  const gegeten = lijstje(voer.map(([g, n]) => hoeveel(n * x, g)));
  gevoerd[wat] = `${d.geluid} Je ${r.dierNaam} ${d.eet} ${gegeten} en ${d.geeft} ${hoeveel(x, wat)}.`;
  await wacht(800);
  voeren = false;
  teken();
  if (nieuw.length) vierAchievements(nieuw, teken);
}

/** Een geheim recept: geen naam, plaatje of ingrediënten, alleen een hint. */
function tekenGeheim(recept) {
  const kat = RECEPTEN[recept].geheim;
  const li = el('li', 'kader recept geheim');
  const kop = el('div', 'recept-kop');
  const plaatje = el('div', 'recept-plaatje');
  plaatje.append(img('geheim'), el('span', 'slotje', '🔒'));
  const naam = el('div', 'recept-naam');
  naam.append(el('strong', '', '???'), el('small', '', 'Geheim recept'), el('small', 'winst', `${KATTEN[kat].naam} weet het...`));
  kop.append(plaatje, naam);
  const tekst = el('p', 'status mist', `Haal ${KAT_PUNTEN[kat]} punten in één potje. Dan komt ${KATTEN[kat].naam} wonen en verklapt hij het geheim.`);
  li.append(kop, tekst);
  li.setAttribute('aria-label', `Geheim recept. ${tekst.textContent}`);
  return li;
}

/** Een recept waar je keuken nog te klein voor is: naam en plaatje wel, met hoe je hem vrijspeelt. */
function tekenOpSlot(recept) {
  const r = RECEPTEN[recept];
  const li = el('li', 'kader recept op-slot');
  const kop = el('div', 'recept-kop');
  const plaatje = el('div', 'recept-plaatje');
  plaatje.append(img(recept), el('span', 'slotje', '🔒'));
  const naam = el('div', 'recept-naam');
  naam.append(el('strong', '', r.naam), el('small', '', `markt: ${prijsVan(recept)} munten`));
  kop.append(plaatje, naam);
  const tekst = el('p', 'status mist', `Upgrade je keuken op de markt (upgrade ${r.keuken}), dan kun je dit ook maken.`);
  li.append(kop, tekst);
  li.setAttribute('aria-label', `${r.naam}, nog op slot. ${tekst.textContent}`);
  return li;
}

function tekenRecept(recept, v) {
  if (!receptBekend(recept)) return tekenGeheim(recept);
  if (receptOpSlot(recept)) return tekenOpSlot(recept);
  const r = RECEPTEN[recept];
  const kan = kanBakken(recept, v);
  const li = el('li', `kader recept${kan ? ' kan' : ''}`);

  const kop = el('div', 'recept-kop');
  const plaatje = el('div', 'recept-plaatje');
  plaatje.append(img(recept));
  const klaar = v[recept] ?? 0;
  if (klaar) plaatje.append(el('span', 'stapel', `${klaar}`));
  const naam = el('div', 'recept-naam');
  naam.append(el('strong', '', r.naam), el('small', '', `markt: ${prijsVan(recept)} munten`));
  // vlierbesjam: de losse bessen verkoop je niet (die geef je weg), dus geen "los maar"
  if (losWaard(recept) > 0) naam.append(el('small', 'winst', `los maar ${losWaard(recept)}`));
  if (r.geheim) naam.prepend(el('small', 'verklapt', `Geheim van ${KATTEN[r.geheim].naam}`));
  kop.append(plaatje, naam);

  // Per ingrediënt: wat je nodig hebt en wat je hebt, met een vinkje of in het rood.
  const nodig = el('ul', 'nodig');
  const tekort = [];
  for (const [g, n] of Object.entries(r.nodig)) {
    const heb = v[g] ?? 0;
    const genoeg = heb >= n;
    if (!genoeg) tekort.push(hoeveel(n - heb, g));
    const rij = el('li', genoeg ? 'genoeg' : 'mist');
    rij.append(img(g), el('span', 'wat', hoeveel(n, g)), el('span', 'heb', `${Math.min(heb, 99)}/${n} ${genoeg ? '✓' : '✗'}`));
    nodig.append(rij);
  }

  const status = el('p', `status${kan ? '' : ' mist'}`);
  if (kan) {
    const x = aantalTeBakken(recept, v);
    const doen = werkwoord(r);
    status.textContent = x > 1 ? `Je kunt er ${x} ${doen}!` : `Je kunt er 1 ${doen}!`;
  } else {
    status.textContent = `Nog nodig: ${tekort.length > 1 ? `${tekort.slice(0, -1).join(', ')} en ${tekort.at(-1)}` : tekort[0]}.`;
    // eieren of melk missen en het dier is er nog niet: zeg waar je ze vandaan haalt
    const dieren = [...new Set(Object.keys(r.nodig).filter((g) => RUILEN[g] && (v[g] ?? 0) < r.nodig[g] && !heeftDier(RUILEN[g].dier)).map((g) => RUILEN[g].dierNaam))];
    if (dieren.length) status.textContent += ` Koop eerst ${dieren.join(' en ')} op de markt.`;
    // komkommers groeien pas in je tuin als je kippen én geitjes hebt
    else if ((v.komkommer ?? 0) < (r.nodig.komkommer ?? 0) && !(heeftDier('kippen') && heeftDier('geitjes'))) {
      status.textContent += ' Komkommers groeien pas in je tuin als je kippen én geitjes hebt.';
    }
  }

  const wat = r.klein ?? r.naam.toLowerCase();
  const knop = el('button', `knop breed${kan ? ' groen' : ''}`);
  knop.append(kan ? 'Maak' : 'Nog niet genoeg');
  knop.disabled = !kan;
  knop.setAttribute('aria-label', kan ? `Maak een ${wat}` : `${r.naam}: ${status.textContent}`);
  knop.addEventListener('click', () => bakMet(recept));

  // Genoeg voor 5? Dan komt er een knop bij om er in één keer 5 te maken.
  if (kan && aantalTeBakken(recept, v) >= VIJF) {
    const knoppen = el('div', 'maak-knoppen');
    const vijf = el('button', 'knop breed groen vijf', `Maak ${VIJF} keer`);
    vijf.setAttribute('aria-label', `Maak ${hoeveel(VIJF, recept)} in één keer`);
    vijf.addEventListener('click', () => bakMet(recept, VIJF));
    knoppen.append(knop, vijf);
    li.append(kop, nodig, status, knoppen);
  } else {
    li.append(kop, nodig, status, knop);
  }
  return li;
}

function tekenPlank(v) {
  const lijst = $('taarten');
  lijst.replaceChildren();
  let stuks = 0;
  let waard = 0;
  for (const recept of Object.keys(RECEPTEN)) {
    const n = v[recept] ?? 0;
    if (!n) continue;
    stuks += n;
    waard += n * prijsVan(recept);
    const li = el('li');
    li.append(img(recept), el('span', '', `${n}x`));
    li.title = hoeveel(n, recept);
    lijst.append(li);
  }
  $('plank').hidden = !stuks;
  $('plankTekst').textContent = `Samen ${waard} munten waard. Verkoop ${stuks === 1 ? 'hem' : 'ze'} op de markt!`;
}

function teken() {
  const v = voorraad();
  $('beurs').replaceChildren(beurs());
  const open = heeftBakkerij();
  $('open').hidden = !open;
  $('dicht').hidden = open;
  if (!open) return tekenDicht();
  tekenOogst(v);
  tekenRuilen(v);
  $('recepten').replaceChildren(...Object.keys(RECEPTEN).map((r) => tekenRecept(r, v)));
  tekenPlank(v);
}

// ---------- Bakken, met een oventje ----------

let bezig = false;
let huidig = null;
let terugFocus = null;

async function bakMet(recept, aantal = 1) {
  if (bezig) return;
  if (!bak(recept, aantal)) return teken();
  // tellen meteen, het feestje komt pas als het klaar is
  const nieuw = telBak(recept, aantal);
  bezig = true;
  huidig = recept;
  const r = RECEPTEN[recept];
  const veel = aantal > 1;
  geluid.wakker();

  terugFocus = document.activeElement;
  const scherm = $('bakken');
  scherm.hidden = false;
  document.body.classList.add('vast');
  $('bakTitel').textContent = veel ? `${hoeveel(aantal, recept)} ${werkwoord(r)}` : `${r.naam} ${werkwoord(r)}`;
  $('bakKeer').hidden = !veel;
  $('bakKeer').textContent = `${aantal}x`;
  $('bakKader').classList.toggle('veel', veel);
  $('bakStapel').replaceChildren();
  $('bakTekst').textContent = 'Erin met de oogst...';
  $('bakKnoppen').hidden = true;
  $('bakTaart').hidden = true;
  $('bakTaart').src = plaatjeUrl(recept);
  // Jam en yoghurt gaan in een pannetje op het fornuis, de rest gaat de oven in
  const pan = !!r.kook;
  const uit = pan ? 'pan' : 'oven';
  $('bakOven').src = plaatjeUrl(uit);
  $('bakOven').classList.toggle('pan', pan);
  $('bakOven').classList.remove('gloei');
  $('glinsters').replaceChildren();
  $('pruttel').replaceChildren();
  const balk = $('bakBalk');
  balk.style.transition = 'none';
  balk.style.width = '0%';

  // De ingrediënten vliegen één voor één de oven in
  const vliegers = $('vliegers');
  vliegers.replaceChildren();
  let i = 0;
  for (const [g, n] of Object.entries(r.nodig)) {
    // hooguit 8 per soort de oven in, anders duurt 100 vlierbessen veel te lang
    for (let k = 0; k < Math.min(n, 8); k++, i++) {
      const v = img(g, 'vlieger');
      // bij 5 keer vliegt alles er dubbel zo hard in, met een x5 erbij
      if (veel) v.classList.add('snel');
      v.style.setProperty('--i', veel ? i / 2 : i);
      v.style.setProperty('--x', `${(i % 2 ? 1 : -1) * (30 + (i % 3) * 18)}px`);
      vliegers.append(v);
      setTimeout(() => geluid.tik(), rustig ? 0 : 120 + i * (veel ? 80 : 160));
    }
  }
  await wacht(260 + i * (veel ? 80 : 160));

  // Oven aan: gloeien en het balkje vult. Of: het vuur onder het pannetje aan, de jam borrelt en dampt.
  let stop = () => {};
  if (pan) {
    vliegers.replaceChildren();
    stop = kook(veel, r.kook === 'melk');
  } else {
    $('bakOven').src = plaatjeUrl('ovenAan');
    $('bakOven').classList.add('gloei');
  }
  const melk = r.kook === 'melk';
  const bezigTekst = r.maken ? 'Roeren' : melk ? 'Opwarmen' : pan ? 'Pruttelen' : 'In de oven';
  $('bakTekst').textContent = r.maken ? 'Even goed roeren...' : melk ? 'De geitenmelk wordt warm en gaat op stijf...' : pan ? 'De jam pruttelt in het pannetje...' : 'In de oven...';
  void balk.offsetWidth;
  if (veel) {
    // het balkje vult in 5 stapjes, en bij elk stapje telt de teller op
    for (let k = 1; k <= aantal; k++) {
      balk.style.transition = `width ${rustig ? 30 : 380}ms steps(3)`;
      balk.style.width = `${(k / aantal) * 100}%`;
      $('bakTekst').textContent = `${bezigTekst}... ${k} van de ${aantal}`;
      $('bakKeer').textContent = `${k}x`;
      $('bakKeer').classList.remove('tel');
      void $('bakKeer').offsetWidth;
      $('bakKeer').classList.add('tel');
      geluid.tik();
      await wacht(400);
    }
  } else {
    balk.style.transition = `width ${rustig ? 150 : 1400}ms steps(10)`;
    balk.style.width = '100%';
    await wacht(1450);
  }

  // Ping! De taart komt eruit (of de jam gaat in een potje)
  stop();
  $('bakOven').src = plaatjeUrl(uit);
  $('bakOven').classList.remove('gloei');
  vliegers.replaceChildren();
  if (veel) {
    // een hele rij taarten springt er een voor een uit
    for (let k = 0; k < aantal; k++) {
      const t = img(recept, 'stapel-taart');
      t.style.setProperty('--k', k);
      t.style.setProperty('--plek', k - (aantal - 1) / 2);
      $('bakStapel').append(t);
      setTimeout(() => geluid.tik(), rustig ? 0 : k * 120);
    }
  } else {
    $('bakTaart').hidden = false;
  }
  for (let g = 0; g < (veel ? 12 : 6); g++) {
    const s = img(g % 2 ? 'glinster' : 'glinsterKlein', 'glinster');
    s.style.setProperty('--hoek', `${g * (veel ? 30 : 60)}deg`);
    $('glinsters').append(s);
  }
  geluid.level();
  $('bakTekst').textContent = veel
    ? `${hoeveel(aantal, recept)[0].toUpperCase()}${hoeveel(aantal, recept).slice(1)} zijn klaar! Op de markt krijg je er samen ${aantal * prijsVan(recept)} munten voor.`
    : `${r.naam} is klaar! Op de markt krijg je er ${prijsVan(recept)} munten voor.`;
  teken();
  toonKnoppen();
  bezig = false;
  if (nieuw.length) setTimeout(() => vierAchievements(nieuw, teken), rustig ? 0 : 600);
}

/**
 * Het pannetje kookt: de vlammetjes flakkeren, er borrelen belletjes op in de jam (of de melk)
 * en er stijgen wolkjes stoom op. Geeft een functie terug die het vuur weer uitzet.
 */
function kook(veel, melk = false) {
  const pot = $('bakOven');
  const plek = $('pruttel');
  const plaatjes = melk ? [plaatjeUrl('panMelkAan'), plaatjeUrl('panMelkAan2')] : [plaatjeUrl('panAan'), plaatjeUrl('panAan2')];
  let stand = 0;
  pot.src = plaatjes[0];
  pot.classList.add('kookt');
  const vlam = setInterval(() => { pot.src = plaatjes[++stand % 2]; }, veel ? 110 : 180);
  if (!rustig) {
    // belletjes op het jamoppervlak, steeds op een andere plek
    const bellen = veel ? 9 : 6;
    for (let b = 0; b < bellen; b++) {
      const bel = img(melk ? 'bubbelMelk' : 'bubbel', 'bel');
      bel.style.setProperty('--x', `${((b * 37) % 100) - 50}px`);
      bel.style.setProperty('--y', `${(b % 2) * 10}px`);
      bel.style.setProperty('--d', `${b * (veel ? 90 : 140)}ms`);
      plek.append(bel);
    }
    // wolkjes stoom die opstijgen en wegwaaien
    for (let w = 0; w < 4; w++) {
      const wolk = img('stoom', 'wolk');
      wolk.style.setProperty('--x', `${(w % 2 ? 1 : -1) * (14 + w * 9)}px`);
      wolk.style.setProperty('--d', `${w * 330}ms`);
      plek.append(wolk);
    }
  }
  // af en toe hoor je een blubje
  const blub = setInterval(() => geluid.tik(), veel ? 300 : 450);
  return () => {
    clearInterval(vlam);
    clearInterval(blub);
    pot.classList.remove('kookt');
    plek.replaceChildren();
  };
}

function toonKnoppen() {
  const v = voorraad();
  const nog = $('nogEen');
  const kan = kanBakken(huidig, v);
  nog.hidden = !kan;
  nog.textContent = kan ? `Maak nog een ${RECEPTEN[huidig].klein ?? RECEPTEN[huidig].naam.toLowerCase()}` : '';
  const vijf = $('nogVijf');
  vijf.hidden = !kan || aantalTeBakken(huidig, v) < VIJF;
  vijf.textContent = `Maak nog ${VIJF} keer`;
  $('bakKnoppen').hidden = false;
  (kan ? nog : $('klaar')).focus();
}

function sluitOven() {
  if (bezig) return;
  $('bakken').hidden = true;
  document.body.classList.remove('vast');
  terugFocus?.isConnected && terugFocus.focus();
}

$('nogEen').addEventListener('click', () => bakMet(huidig));
$('nogVijf').addEventListener('click', () => bakMet(huidig, VIJF));
$('klaar').addEventListener('click', sluitOven);
$('bakken').addEventListener('click', (e) => { if (e.target === $('bakken')) sluitOven(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('bakken').hidden) sluitOven(); });

$('koopBakkerij').addEventListener('click', () => {
  if (!koopBakkerij()) return;
  geluid.wakker();
  geluid.level();
  teken();
  scrollTo({ top: 0, behavior: rustig ? 'auto' : 'smooth' });
});

for (const plaatje of document.querySelectorAll('img[data-sprite]')) plaatje.src = plaatjeUrl(plaatje.dataset.sprite);
teken();
// Achievements die je al verdiend hebt (bijv. 1000 munten gespaard) krijg je hier ook meteen
const alGehaald = controleer();
if (alGehaald.length) vierAchievements(alGehaald, teken);
// Terug van de markt (of uit een ander tabblad): voorraad opnieuw lezen
addEventListener('pageshow', () => bezig || teken());
addEventListener('storage', () => bezig || teken());
