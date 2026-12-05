// Gedeelde logica van het spel, de markt (markt/) en de bakkerij (bakkerij/):
// je oogst gaat in de voorraad, op de markt verkoop je hem voor munten en bouw je je boerderij uit,
// in de bakkerij bak je er taarten van.
// Alles wordt op het apparaat bewaard (los van de online highscore, die alleen over de score gaat).
import { lees, bewaar } from '../shared/opslag.js';
import { plaatjeUrl } from './spel-sprites.js';
import { keukenWaarde, kamerUpgrades } from './spel-kamers.js';

/** Namen per gewas voor de tekstjes: één radijs, twee radijsjes. */
export const GEWAS_NAMEN = {
  graan: { naam: 'Graan', meer: 'graan' },
  radijs: { naam: 'Radijs', meer: 'radijsjes' },
  wortel: { naam: 'Wortel', meer: 'wortels' },
  tomaat: { naam: 'Tomaat', meer: 'tomaten' },
  aardbei: { naam: 'Aardbei', meer: 'aardbeien' },
  pompoen: { naam: 'Pompoen', meer: 'pompoenen' },
  appel: { naam: 'Appel', meer: 'appels' },
  // groeit pas als je zowel kippen als geitjes hebt (zie spel/spel.js)
  komkommer: { naam: 'Komkommer', meer: 'komkommers' },
  // alleen te plukken tijdens de vlierbes frenzy
  vlierbes: { naam: 'Vlierbes', meer: 'vlierbessen' },
};

// Muntjes per stuk groente of fruit. Graan is goedkoop: er groeit veel van.
const GROENTE_PRIJZEN = { graan: 1, radijs: 2, wortel: 2, tomaat: 3, appel: 3, aardbei: 4, komkommer: 5, pompoen: 8 };

// Van de koe op je boerderij (elke minuut een fles, tikken om te pakken; zie spel-boerderij.js).
// Koemelk is iets anders dan de geitenmelk voor de bakkerij: die verkoop je gewoon op de markt.
export const KOEMELK = { koemelk: { naam: 'Fles koemelk', klein: 'fles koemelk', meer: 'flessen koemelk' } };
const KOEMELK_PRIJS = 3;

// Vlierbessen verkoop je niet: die geef je weg (op de markt, met een eigen knop), of je kookt er jam van.
export const WEGGEVEN = ['vlierbes'];

// Van je dieren: voer je kippen graan, dan leggen ze eieren; voer je geitjes appels, dan geven ze melk.
// Eieren en melk verkoop je niet op de markt; ze zijn voor de bakkerij.
export const RUILEN = {
  ei: { naam: 'Ei', meer: 'eieren', dier: 'kippen', dierNaam: 'kippen', doen: 'leggen ze', voor: { graan: 2 } },
  geitenmelk: { naam: 'Fles geitenmelk', meer: 'flessen geitenmelk', kort: 'Melk', dier: 'geitjes', dierNaam: 'geitjes', doen: 'geven ze', voor: { appel: 2 } },
};

// De bakkerij: graan is de basis van alles; met wat oogst erbij bak je iets dat meer oplevert dan de losse producten.
// Brood is alleen graan. Wortelcake en quiche vragen ook een ei, de taarten (vlaai, aardbeientaart,
// pompoentaart) een ei en geitenmelk. Daarom zijn die meer waard: cake en quiche +25%, taarten +50%.
export const RECEPTEN = {
  brood: { naam: 'Brood', meer: 'broden', nodig: { graan: 4 }, prijs: 12 },
  vlaai: { naam: 'Vlaai', meer: 'vlaaien', nodig: { graan: 2, aardbei: 5, ei: 1, geitenmelk: 1 }, prijs: 72, keuken: 3 },
  wortelcake: { naam: 'Wortelcake', meer: 'wortelcakes', nodig: { graan: 2, wortel: 3, ei: 1 }, prijs: 26 },
  tomatenquiche: { naam: 'Tomatenquiche', meer: 'tomatenquiches', nodig: { graan: 2, tomaat: 2, radijs: 2, ei: 1 }, prijs: 34, keuken: 1 },
  aardbeientaart: { naam: 'Aardbeientaart', meer: 'aardbeientaarten', nodig: { graan: 2, aardbei: 3, ei: 1, geitenmelk: 1 }, prijs: 50, keuken: 1 },
  pompoentaart: { naam: 'Pompoentaart', meer: 'pompoentaarten', nodig: { graan: 2, pompoen: 1, wortel: 2, ei: 1, geitenmelk: 1 }, prijs: 54, keuken: 2 },
  // Yoghurt: de geitenmelk wordt warm in het pannetje en gaat dan op stijf. Iets meer waard dan de losse melk.
  // `kook: 'melk'` = het pannetje met witte melk in plaats van jam.
  yoghurt: { naam: 'Yoghurt', klein: 'potje yoghurt', meer: 'potjes yoghurt', nodig: { geitenmelk: 2 }, prijs: 16, kook: 'melk' },
  // Geheim recept: pas te zien en te maken als Willem op je boerderij woont (record van 5000 punten).
  // Yoghurt van de geitjes en komkommer uit de tuin (groeit met kippen én geitjes), zonder graan.
  // Waard zoveel als de duurdere taarten.
  tsatsiki: { naam: 'Griekse tsatsiki', klein: 'bakje Griekse tsatsiki', meer: 'bakjes Griekse tsatsiki', nodig: { komkommer: 2, yoghurt: 1 }, prijs: 60, geheim: 'zwartwit', maken: true },
  // Jam van de frenzy-vlierbessen, zonder graan. Heel weinig waard, maar net iets meer dan de losse bessen.
  // `kook` = hij kookt in een pannetje in plaats van de oven.
  vlierbesjam: { naam: 'Vlierbesjam', meer: 'potjes vlierbesjam', nodig: { vlierbes: 100 }, prijs: 3, kook: true },
};

// `keuken: n` = dit recept kun je pas maken als je keuken n keer geüpgraded is (zie spel-kamers.js en receptOpSlot).

export const PRIJZEN = {
  ...GROENTE_PRIJZEN,
  koemelk: KOEMELK_PRIJS,
  ...Object.fromEntries(Object.entries(RECEPTEN).map(([k, r]) => [k, r.prijs])),
};

export const KATTEN = {
  cyperse: { naam: 'Dexter', tekst: 'Brengt je goud en vangt muizen.' },
  zwartwit: { naam: 'Willem', tekst: 'Zwart-witte kat met een aureooltje. Een echte engel.' },
};

// De katten koop je niet: ze komen op je boerderij wonen zodra je record (beste potje) hoog genoeg is.
// Wie een kat vroeger al op de markt gekocht heeft (sleutel spel.katten), houdt hem gewoon.
export const KAT_PUNTEN = { cyperse: 3000, zwartwit: 5000 };

// De bakkerij zit in de nieuwe keuken: bouw je de keuken (op de markt of in de bakkerij), dan is de bakkerij open.
// Opgeslagen onder de oude sleutel spel.bakkerij, zodat een al gekochte bakkerij meteen een keuken is.
export const BAKKERIJ_PRIJS = 50;

export const voorraad = () => lees('spel.voorraad', {}) ?? {};
export const munten = () => lees('spel.munten', 0) ?? 0;
export const record = () => lees('spel.highscore', 0) ?? 0;
export const eigenKatten = () => {
  const gekocht = (lees('spel.katten', []) ?? []).filter((k) => KATTEN[k]);
  return Object.keys(KATTEN).filter((k) => gekocht.includes(k) || record() >= KAT_PUNTEN[k]);
};
export const heeftBakkerij = () => lees('spel.bakkerij', false) === true;
/** Staan de kippen of geitjes al op je boerderij? (zelfde sleutel als spel-boerderij.js) */
export const heeftDier = (id) => (lees('spel.boerderij', []) ?? []).includes(id);

/** Hoeveel je nu kunt ruilen (0 zonder het dier). */
export function kanRuilen(wat, v = voorraad()) {
  const r = RUILEN[wat];
  if (!r || !heeftDier(r.dier)) return 0;
  return Math.min(...Object.entries(r.voor).map(([g, n]) => Math.floor((v[g] ?? 0) / n)));
}

/** Voert de kippen graan (eieren) of de geitjes appels (geitenmelk). Geeft het aantal geruilde terug. */
export function ruil(wat, aantal = 1) {
  const v = voorraad();
  const x = Math.min(aantal, kanRuilen(wat, v));
  if (x <= 0) return 0;
  for (const [g, n] of Object.entries(RUILEN[wat].voor)) {
    v[g] -= n * x;
    if (!v[g]) delete v[g];
  }
  v[wat] = (v[wat] ?? 0) + x;
  bewaar('spel.voorraad', v);
  return x;
}

/** Wat iets los waard is: de marktprijs, of voor eieren en melk wat je ervoor ruilt. Weggeef-spullen: niks. */
export function losseWaarde(g) {
  if (WEGGEVEN.includes(g)) return 0;
  if (PRIJZEN[g] != null) return PRIJZEN[g];
  const r = RUILEN[g];
  return r ? Object.entries(r.voor).reduce((s, [h, n]) => s + n * losseWaarde(h), 0) : 1;
}

/** Na elke oogst: één stuk (of bij de vlierbessen meteen een heel trosje) erbij in de voorraad. */
export function bewaarOogst(gewas, aantal = 1) {
  const v = voorraad();
  v[gewas] = (v[gewas] ?? 0) + aantal;
  bewaar('spel.voorraad', v);
}

/**
 * Wat één stuk nu op de markt oplevert. Bakkerijspullen worden meer waard als de keuken geüpgraded is
 * (zie spel-kamers.js), afgerond op hele munten.
 */
export function prijsVan(g) {
  const prijs = PRIJZEN[g] ?? 1;
  return RECEPTEN[g] ? Math.round(prijs * keukenWaarde()) : prijs;
}

/** Hoeveel je in totaal al hebt weggegeven (per soort, bijv. { vlierbes: 1200 }). */
export const weggegeven = () => lees('spel.weggegeven', {}) ?? {};

/**
 * Geeft alles van deze soort weg: uit de voorraad, geen munten ervoor.
 * Geeft { aantal, totaal } terug, of null als er niks weg te geven is.
 */
export function geefWeg(gewas) {
  if (!WEGGEVEN.includes(gewas)) return null;
  const v = voorraad();
  const aantal = v[gewas] ?? 0;
  if (aantal <= 0) return null;
  delete v[gewas];
  bewaar('spel.voorraad', v);
  const w = weggegeven();
  w[gewas] = (w[gewas] ?? 0) + aantal;
  bewaar('spel.weggegeven', w);
  return { aantal, totaal: w[gewas] };
}

/** Wat je nu voor een soort krijgt. Bij goedkope dingen (minder dan 1 munt per stuk) alleen hele munten. */
export function opbrengstVan(gewas, aantal) {
  return Math.floor(aantal * prijsVan(gewas) + 1e-9);
}

/** "8 per stuk" of "5 voor 1 munt" */
export function prijsTekst(gewas) {
  const prijs = prijsVan(gewas);
  return prijs >= 1 ? `${prijs} per stuk` : `${Math.round(1 / prijs)} voor 1 munt`;
}

export function verkoop(gewas) {
  if (WEGGEVEN.includes(gewas)) return 0; // vlierbessen: alleen weggeven
  const v = voorraad();
  const aantal = v[gewas] ?? 0;
  const opbrengst = opbrengstVan(gewas, aantal);
  if (!opbrengst) return 0;
  // wat niet een hele munt oplevert blijft in de voorraad
  const prijs = prijsVan(gewas);
  const over = prijs >= 1 ? 0 : aantal - Math.round(opbrengst / prijs);
  if (over > 0) v[gewas] = over;
  else delete v[gewas];
  bewaar('spel.voorraad', v);
  bewaar('spel.munten', munten() + opbrengst);
  return opbrengst;
}

/**
 * Is een recept al bekend? Een geheim recept pas als de kat die erbij hoort er is.
 * Testen in de bakkerij: ?tsatsiki=1 (bekend) of ?tsatsiki=geheim (nog geheim, ook met Willem).
 */
export function receptBekend(recept) {
  const r = RECEPTEN[recept];
  if (!r?.geheim) return true;
  const test = new URLSearchParams(globalThis.location?.search ?? '').get(recept);
  if (test === '1') return true;
  if (test === 'geheim') return false;
  return eigenKatten().includes(r.geheim);
}

/** Hoeveel keukenupgrades dit recept nog mist (0 = je kunt hem maken). */
export const receptOpSlot = (recept) => Math.max(0, (RECEPTEN[recept]?.keuken ?? 0) - kamerUpgrades('keuken'));

export function kanBakken(recept, v = voorraad()) {
  if (!receptBekend(recept) || receptOpSlot(recept)) return false;
  return Object.entries(RECEPTEN[recept].nodig).every(([g, n]) => (v[g] ?? 0) >= n);
}

/** Bakt `aantal` keer hetzelfde recept, alleen als er genoeg voor allemaal is. */
export function bak(recept, aantal = 1) {
  const v = voorraad();
  if (!heeftBakkerij() || !kanBakken(recept, v)) return false;
  const nodig = Object.entries(RECEPTEN[recept].nodig);
  if (nodig.some(([g, n]) => (v[g] ?? 0) < n * aantal)) return false;
  for (const [g, n] of nodig) {
    v[g] -= n * aantal;
    if (!v[g]) delete v[g];
  }
  v[recept] = (v[recept] ?? 0) + aantal;
  bewaar('spel.voorraad', v);
  return true;
}

/** Bouwt de keuken (en opent zo de bakkerij) voor BAKKERIJ_PRIJS munten. Geeft true als het gelukt is. */
export function koopBakkerij() {
  if (heeftBakkerij() || munten() < BAKKERIJ_PRIJS) return false;
  bewaar('spel.munten', munten() - BAKKERIJ_PRIJS);
  bewaar('spel.bakkerij', true);
  return true;
}

/** Het regeltje met je munten bovenaan de markt en de bakkerij. */
export function beurs() {
  const p = document.createElement('p');
  p.className = 'beurs';
  const muntje = Object.assign(document.createElement('img'), { src: plaatjeUrl('muntje'), className: 'sprite', alt: '' });
  const tekst = document.createElement('span');
  tekst.textContent = `${munten()} munten`;
  p.append(muntje, tekst);
  return p;
}
