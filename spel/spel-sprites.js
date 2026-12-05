// Plaatjes en tekenhulpjes die alleen het spel gebruikt.
// De groente zelf komt uit shared/sprites.js, zodat het spel en de rest van de site
// dezelfde tomaat, wortel enzovoort tonen.
import { SPRITES } from '../shared/sprites.js';

// Zelfde kleuren als shared/sprites.js, plus een paar voor rotte groente.
export const KLEUR = {
  k: '#2b1d14', // inkt
  r: '#e43b44',
  R: '#a22633',
  o: '#f77622',
  y: '#fee761',
  g: '#63c74d',
  G: '#3e8948',
  b: '#8f563b',
  B: '#5d3a28',
  w: '#ffffff',
  p: '#f6a0c0',
  s: '#c0cbdc',
  u: '#0099db',
  l: '#8fd3ff', // lucht
  O: '#b84a12', // donkeroranje
  h: '#f5c542', // tarwegeel
  z: '#3a3436', // zwarte vacht
  T: '#8a6a48', // cyperse vacht
  t: '#4d3a28', // cyperse strepen
  c: '#e3cfa8', // lichte buik
  a: '#d19a4a', // lichtbruin blad (te veel water)
  x: '#8a7650', // rot
  X: '#5c4a30', // donker rot
  v: '#8b8b3a', // verwelkt blad
  V: '#5c5c26',
  P: '#5e2f80', // vlierbes
  q: '#b787dc', // lichtpaars glimmertje
  n: '#5a6988', // stormwolk
  m: '#d9417f', // radijsroze
  M: '#8f2457', // donker radijsroze
  e: '#b8e05a', // appelgroen
  d: '#124e89', // donkerblauw (blauwe luis)
};

// Hoe een rijpe groente verkleurt als hij rot.
// Hoe een plantje kleurt na te veel water: bruin blad.
const BRUIN = { g: 'a', G: 'X', y: 'a' };

const ROT = { r: 'x', R: 'X', o: 'x', O: 'X', y: 'X', a: 'x', h: 'x', g: 'v', G: 'V', w: 's', p: 'x', m: 'x', M: 'X', e: 'v' };

const EIGEN = {
  jong: [
    '..........',
    '....g.....',
    '...gGg....',
    '.g.gGg.g..',
    'gGg.G.gGg.',
    '.gGgGgGg..',
    '..gGGGg...',
    '....G.....',
    '...bGGb...',
    '..bBBBBb..',
  ],
  lieveheersbeestje: [
    '..k....k..',
    '...k..k...',
    '...kkkk...',
    '..kkkkkk..',
    '.krrkkrrk.',
    'krkrkkrrrk',
    'krrrkkrkrk',
    'krkrkkrrrk',
    '.krrkkrrk.',
    '..kkkkkk..',
  ],
  // gereedschap van de markt (spel-upgrades.js)
  gieterGroot: [
    '............',
    '....kkkk....',
    '...k....k...',
    '..k......k..',
    'k.kggggggk..',
    'kkkgGggggkkk',
    '.kkggguggk.k',
    '..kgggggGk.k',
    '..kggGgggkk.',
    '..kggggggk..',
    '...kkkkkk...',
  ],
  compost: [
    '....g.....',
    '...gGg....',
    '..g.G.g...',
    '....G.....',
    '...kbk....',
    '..kbBbbk..',
    '.kbBbxbBk.',
    'kbbxbBbbBk',
    'kBbbBbbxbk',
    'kkkkkkkkkk',
  ],
  // klavertje vier: geluk, kans op dubbele oogst
  klaver: [
    '.kkk...kkk..',
    'kgggk.kgggk.',
    'kggggkggggk.',
    'kgggGkGgggk.',
    '.kkkkGkkkk..',
    'kgggGkGgggk.',
    'kggggkggggk.',
    'kgggkGkgggk.',
    '.kkk.kGkkk..',
    '......kGk...',
    '.......kGk..',
    '........kk..',
  ],
  // klein klavertje dat in het spel omhoog zweeft bij Geluk x2
  klaverKlein: ['.kk.kk.', 'kggkggk', 'kgggggk', '.kgGgk.', 'kgggggk', 'kggkggk', '.kk.kk.'],
  // vogelverschrikker per niveau: 1 gewoon, 2 grote hoed met lapjes, 3 met een kraai op zijn arm
  vogelverschrikker: [
    '...kkk...',
    '..kbbbk..',
    '.kkkkkkk.',
    '..kccck..',
    '..kkckk..',
    '..kccck..',
    'h.kkrkk.h',
    'hbbrrrbbh',
    '..krRrk..',
    '..krrrk..',
    '..kkhkk..',
    '....b....',
    '....b....',
    '...kbk...',
  ],
  vogelverschrikker2: [
    '...kkk...',
    '..kbbbk..',
    '..kbbbk..',
    '.krrrrrk.',
    'kkkkkkkkk',
    '..kccck..',
    '..kkckk..',
    '..kcRck..',
    'h.kkrkk.h',
    'hbbrurbbh',
    '..krrRk..',
    '..kurrk..',
    '..kkhkk..',
    '....b....',
    '...kbk...',
  ],
  vogelverschrikker3: [
    '...kkk.......',
    '..kbbbk......',
    '..kbbbk......',
    '.krrrrrk.....',
    'kkkkkkkkk....',
    '..kccck....ko',
    '..kkckk..kkk.',
    '..kcRck..kk..',
    'h.kkrkk.h.o..',
    'hbbrurbbhbbh.',
    '..krrRk......',
    '..kurrk......',
    '..kkhkk......',
    '....b........',
    '...kbk.......',
  ],
  muntje: ['.kkk.', 'kyyyk', 'kywyk', 'kyyyk', '.kkk.'],
  // hartje op de weggeef-knop (vlierbessen geef je weg, die verkoop je niet)
  hartje: ['.kk.kk.', 'krrkrrk', 'krwrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'],
  // bekertje voor de achievements
  // het ruimteschipje van de aliens (spel-aliens.js), voor de geheime achievement
  ufo: [
    '......kkkkk......',
    '.....klgggwk.....',
    '....klgkgkglk....',
    '..kkkkkkkkkkkkk..',
    '.ksssssssssssssk.',
    'knyrnynrnynrnyrnk',
    '.knnnnnnnnnnnnnk.',
    '..kkkkkkkkkkkkk..',
    '......kgggk......',
  ],
  beker: [
    '..kkkkkkkkk..',
    'kkkyywyyyykkk',
    'k.kyywyyyok.k',
    'k.kyywyyyok.k',
    '.kkyyyyyyokk.',
    '...kyyyyok...',
    '....kyyok....',
    '.....kok.....',
    '.....kyk.....',
    '....kyyyk....',
    '...kkkkkkk...',
    '...kOOOOOk...',
    '...kkkkkkk...',
  ],
  slot: ['..kkk..', '.ks.sk.', '.k...k.', 'kkkkkkk', 'kyyyyyk', 'kyykyyk', 'kyykyyk', 'kyyyyyk', 'kkkkkkk'],
  botje: ['ww...ww', 'wswwwsw', 'ww...ww'],
  druppel: ['..k..', '.kuk.', 'kuulk', 'kuuuk', '.kkk.'],
  glinster: ['..y..', '.yyy.', 'yywyy', '.yyy.', '..y..'],
  glinsterKlein: ['.....', '..y..', '.ywy.', '..y..', '.....'],
  // Willems aureooltje, boven je laatste hartje als hij je redt
  halo: ['.yywyy.', 'y.....y', '.yyyyy.'],
  // het weer, voor het icoontje bovenin en de meldingen
  weerZon: ['....y....', '.y.....y.', '...ooo...', '..oyyyo..', 'yyoywyoyy', '..oyyyo..', '...ooo...', '.y.....y.', '....y....'],
  weerRegen: ['...kkk...', '..kwwsk..', '.kkwsssk.', 'kwwsssssk', 'ksssssssk', '.kkkkkkk.', '..u..u..u', '.u..u..u.', 'u..u..u..'],
  weerStorm: ['...kkk...', '..knsnk..', '.kknnnnk.', 'knnnnnnnk', 'knnnnnnnk', '.kkkyykk.', '...yy....', '..yyyy...', '....y....', '...y.....'],
};

// Taarten uit de bakkerij: elk een eigen plaatje (10x10, net als de groente).
Object.assign(EIGEN, {
  wortelcake: [
    '....gg....',
    '...kook...',
    '...kok....',
    'kkkkkkkkkk',
    'kwwwwwwwwk',
    'kbwbbwbwbk',
    'kbbobbbobk',
    'kbBbbbBbbk',
    'kkkkkkkkkk',
    '..........',
  ],
  tomatenquiche: [
    '..........',
    '..kkkkkk..',
    '.kaaaaaak.',
    'kayrryygak',
    'kayrwyyyak',
    'kagyyrryak',
    'kayyyrwyak',
    '.kaaaaaak.',
    '..kkkkkk..',
    '..........',
  ],
  aardbeientaart: [
    '..........',
    '..gg..gg..',
    '.krrkkrrk.',
    '.krwkkrwk.',
    'kwwwwwwwwk',
    'kpwpwpwpwk',
    'kaaaaaaaak',
    'kaBaBaBaBk',
    '.kkkkkkkk.',
    '..........',
  ],
  pompoentaart: [
    '..........',
    '....ww....',
    '...wwsw...',
    '.kkkkkkkk.',
    'kooooooook',
    'kOoOoOoOok',
    'kaaaaaaaak',
    'kaBaBaBaBk',
    '.kkkkkkkk.',
    '..........',
  ],
  brood: [
    '..........',
    '..........',
    '...kkkk...',
    '.kkbbbbkk.',
    'kbbabbabbk',
    'kbabbabbak',
    'kbbbbbbbbk',
    'kBbbbbbbBk',
    '.kkkkkkkk.',
    '..........',
  ],
  vlaai: [
    '..........',
    '..kkkkkk..',
    '.kaaaaaak.',
    'karrwrrrak',
    'karrrrwrak',
    'karwrrrrak',
    'karrrwrrak',
    '.kaaaaaak.',
    '..kkkkkk..',
    '..........',
  ],
    // Vlierbes: alleen te plukken tijdens de vlierbes frenzy
  vlierbes: [
    '....G.....',
    '...G.G....',
    '..G..G.G..',
    '.G.G..G.G.',
    '.kk.kk.kk.',
    'kqPkqPkqPk',
    'kPPkPPkPPk',
    '.kkqkkqkk.',
    '..kPPkPPk.',
    '...kk.kk..',
  ],
  // Een wijzend handje dat tijdens de frenzy voordoet hoe je veegt (vingertop linksboven op 2,0)
  hand: [
    '..kk.....',
    '.kwwk....',
    '.kwwk....',
    '.kwwkkkk.',
    'kkwwwwwwk',
    'kwkwwwwwk',
    'kwwwwwwwk',
    '.kwwwwwk.',
    '..kwwwk..',
    '..kkkkk..',
  ],
  // Vlierbesjam: een potje met een geruit dekseltje
  vlierbesjam: [
    '..kkkkkk..',
    '.krwrwrwk.',
    '.kkkkkkkk.',
    '..kwwwwk..',
    '.kPPPPPPk.',
    'kPqPPPPPPk',
    'kPqwwwwPPk',
    'kPPwwwwPPk',
    'kPPPPPPPPk',
    '.kkkkkkkk.',
  ],
  // Van de kippen: een bruin eitje
  ei: [
    '..........',
    '....kk....',
    '...kcck...',
    '..kwccck..',
    '..kwccck..',
    '.kwccccak.',
    '.kcccccak.',
    '.kcccccak.',
    '..kccaak..',
    '...kkkk...',
  ],
  // Van de geitjes: een flesje geitenmelk met een blauw dopje en etiket
  geitenmelk: [
    '...kkkk...',
    '...kuuk...',
    '...kkkk...',
    '...kwwk...',
    '..kwwwsk..',
    '.kwwwwwsk.',
    '.kuuuuuuk.',
    '.kuwuuwuk.',
    '.kwwwwwsk.',
    '..kkkkkk..',
  ],
  // Van de koe: een melkfles met een rood dopje en een zwart-wit gevlekt etiket
  koemelk: [
    '...kkkk...',
    '...krrk...',
    '...kkkk...',
    '...kwwk...',
    '..kwwwsk..',
    '.kwwwwwsk.',
    '.kwzwwzwk.',
    '.kzzwwwzk.',
    '.kwwwwwsk.',
    '..kkkkkk..',
  ],
  // Griekse tsatsiki: witte yoghurt met groene stipjes in een blauw Grieks schaaltje
  tsatsiki: [
    '..........',
    '...kkkk...',
    '..kwwgwk..',
    '.kwgwwwwk.',
    'kwwwwgwwgk',
    'kkkkkkkkkk',
    'kuuuuuuuuk',
    '.kuwuuwuk.',
    '..kuuuuk..',
    '...kkkk...',
  ],
  // Yoghurt van geitenmelk: een wit potje met een blauw bandje en een houten lepeltje erin
  yoghurt: [
    '......a...',
    '.....a....',
    '.kkkakkkk.',
    'kwwwawwwsk',
    'kkkkkkkkkk',
    '.kwwwwwsk.',
    '.kuuuuuuk.',
    '.kuwwwwuk.',
    '.kwwwwwsk.',
    '..kkkkkk..',
  ],
  // Een geheim recept: een donker kaartje met een vraagteken
  geheim: [
    '.kkkkkkkk.',
    'kzzzzzzzzk',
    'kzzyyyyzzk',
    'kzyyzzyyzk',
    'kzzzzzyyzk',
    'kzzzzyyzzk',
    'kzzzzyyzzk',
    'kzzzzzzzzk',
    'kzzzzyyzzk',
    '.kkkkkkkk.',
  ],
  // Het pannetje voor de vlierbesjam, op een fornuisje. I is wat erin zit, F de vlammetjes.
  // pan = leeg en uit; panAan en panAan2 = koken (twee vlammen-plaatjes).
  pan: [
    '...kkkkkkkkkkkk...',
    '..kwwwwwwwwwwwwk..',
    '..kIIIIIIIIIIIIk..',
    '..kIIIIIIIIIIIIk..',
    '..kkkkkkkkkkkkkk..',
    'kkkrwrrrrrrrrrRkkk',
    'k.krwrrrrrrrrrRk.k',
    'kkkrrrrrrrrrrrRkkk',
    '..krrrrrrrrrrrRk..',
    '...kkkkkkkkkkkk...',
    '....FfFFfFFfFFf...',
    '...FFFFFFFFFFFF...',
    '.kkkkkkkkkkkkkkkk.',
    '.ksrssssssssssygk.',
    '.kkkkkkkkkkkkkkkk.',
  ],
  // Een belletje dat in de jam opborrelt en knapt
  bubbel: [
    '.q.',
    'qwq',
    '.q.',
  ],
  // Een belletje in de warme melk (voor de yoghurt)
  bubbelMelk: [
    '.s.',
    'sws',
    '.s.',
  ],
  // Een wolkje stoom boven het pannetje
  stoom: [
    '.ww..',
    'wwwws',
    '.wwss',
    '..s..',
  ],
  // De oven van de bakkerij; ovenAan gloeit tijdens het bakken.
  oven: [
    '..kkkkkkkkkkkk..',
    '.kssssssssssssk.',
    'kssrssyssgsssssk',
    'kssssssssssssssk',
    'kkkkkkkkkkkkkkkk',
    'kskkkkkkkkkkkksk',
    'kskzzzzzzzzzzksk',
    'kskzzzzzzzzzzksk',
    'kskzzzzzzzzzzksk',
    'kskzzzzzzzzzzksk',
    'kskkkkkkkkkkkksk',
    'ksssssskkssssssk',
    'kssssssssssssssk',
    'kkkkkkkkkkkkkkkk',
    '.kk..........kk.',
  ],
});
EIGEN.ovenAan = EIGEN.oven.map((rij, y) => (y >= 6 && y <= 9 ? rij.replace(/z/g, y === 6 || y === 9 ? 'o' : 'y') : rij));
// Het pannetje: wat erin zit (I) en de vlammetjes (F en f) per stand invullen.
{
  // vuur uit: geen vlammetjes, alleen de grijze brander onder het pannetje
  const pan = (binnen, vlam, tip) => EIGEN.pan.map((rij, y) => rij
    .replace(/I/g, (_, x) => binnen(x, y))
    .replace(/F/g, vlam || (y === 11 ? 's' : '.'))
    .replace(/f/g, tip || '.'));
  const leeg = () => 'z';
  const jam = (x, y) => ((x * 3 + y * 5) % 7 === 0 ? 'q' : 'P');
  const pit = (x, y) => ((x * 5 + y * 3) % 7 === 0 ? 'q' : 'P');
  EIGEN.panAan = pan(jam, 'o', 'y');
  EIGEN.panAan2 = pan(pit, 'y', 'o');
  // warme geitenmelk voor de yoghurt
  const melk = (x, y) => ((x * 3 + y * 5) % 7 === 0 ? 's' : 'w');
  const melk2 = (x, y) => ((x * 5 + y * 3) % 7 === 0 ? 's' : 'w');
  EIGEN.panMelkAan = pan(melk, 'o', 'y');
  EIGEN.panMelkAan2 = pan(melk2, 'y', 'o');
  EIGEN.pan = pan(leeg);
}

// Luizen zijn er in een paar kleuren, zodat ze opvallen tussen het groene gras en de plantjes.
// Elke kleur: [lijf, donkere vlekjes]. Geen rood, dat is van het lieveheersbeestje (de vriend).
export const LUIS_KLEUREN = {
  oranje: ['o', 'O'],
  roze: ['p', 'm'],
  paars: ['q', 'P'],
  blauw: ['u', 'd'],
  geel: ['y', 'a'],
};
for (const [kleur, [lijf, vlek]] of Object.entries(LUIS_KLEUREN)) {
  EIGEN[`luis-${kleur}`] = SPRITES.luis.map((rij) => rij.replace(/g/g, lijf).replace(/G/g, vlek));
}
EIGEN.luis = EIGEN['luis-oranje']; // voor de uitleg en het eindscherm

function maak(raster, omzet) {
  const breedte = Math.max(...raster.map((r) => r.length));
  const c = document.createElement('canvas');
  c.width = breedte;
  c.height = raster.length;
  const ctx = c.getContext('2d');
  raster.forEach((rij, y) => {
    [...rij].forEach((teken, x) => {
      const kleur = KLEUR[omzet?.[teken] ?? teken];
      if (!kleur || teken === '.') return;
      ctx.fillStyle = kleur;
      ctx.fillRect(x, y, 1, 1);
    });
  });
  return c;
}

const cache = new Map();

/** Een sprite als canvas, klaar voor drawImage. `rot` geeft de verrotte versie. */
export function plaatje(naam, { rot = false, bruin = false } = {}) {
  const sleutel = `${naam}${rot ? ':rot' : ''}${bruin ? ':bruin' : ''}`;
  if (!cache.has(sleutel)) {
    const raster = EIGEN[naam] ?? SPRITES[naam];
    if (!raster) throw new Error(`Onbekende sprite: ${naam}`);
    cache.set(sleutel, maak(raster, rot ? ROT : bruin ? BRUIN : null));
  }
  return cache.get(sleutel);
}

export function plaatjeUrl(naam) {
  return plaatje(naam).toDataURL();
}

// Een stukje omgespitte grond (16x16) met voren.
export function maakGrond(grootte) {
  const c = document.createElement('canvas');
  c.width = c.height = grootte;
  const ctx = c.getContext('2d');
  ctx.fillStyle = KLEUR.B;
  ctx.fillRect(1, 0, grootte - 2, grootte);
  ctx.fillRect(0, 1, grootte, grootte - 2);
  ctx.fillStyle = KLEUR.b;
  ctx.fillRect(1, 1, grootte - 2, grootte - 3);
  ctx.fillStyle = KLEUR.B;
  for (let y = 4; y < grootte - 2; y += 4) ctx.fillRect(2, y, grootte - 4, 1);
  // vaste 'willekeurige' korreltjes, zodat elk vakje er hetzelfde uitziet
  let zaad = 7;
  const rnd = () => ((zaad = (zaad * 16807) % 2147483647) / 2147483647);
  ctx.fillStyle = '#a86a48';
  for (let i = 0; i < 10; i++) ctx.fillRect(1 + Math.floor(rnd() * (grootte - 2)), 1 + Math.floor(rnd() * (grootte - 4)), 1, 1);
  return c;
}

// Het grasveld als achtergrond, met wat bloemetjes.
export function maakGras(breedte, hoogte) {
  const c = document.createElement('canvas');
  c.width = breedte;
  c.height = hoogte;
  const ctx = c.getContext('2d');
  ctx.fillStyle = KLEUR.g;
  ctx.fillRect(0, 0, breedte, hoogte);
  let zaad = 42;
  const rnd = () => ((zaad = (zaad * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rnd() * breedte);
    const y = Math.floor(rnd() * hoogte);
    ctx.fillStyle = KLEUR.G;
    ctx.fillRect(x, y, 1, 1);
    if (rnd() < 0.5) ctx.fillRect(x + 1, y - 1, 1, 1);
  }
  const bloem = [KLEUR.w, KLEUR.y, KLEUR.p];
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = bloem[i % 3];
    ctx.fillRect(Math.floor(rnd() * breedte), Math.floor(rnd() * hoogte), 1, 1);
  }
  return c;
}

// Mini pixelletters (3x5) voor zwevende punten in het veld.
const LETTERS = {
  0: ['111', '101', '101', '101', '111'],
  1: ['010', '110', '010', '010', '111'],
  2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'],
  4: ['101', '101', '111', '001', '001'],
  5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'],
  7: ['111', '001', '010', '010', '010'],
  8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'],
  '+': ['000', '010', '111', '010', '000'],
  '-': ['000', '000', '111', '000', '000'],
  x: ['000', '101', '010', '101', '000'],
  '!': ['010', '010', '010', '000', '010'],
  '?': ['110', '001', '010', '000', '010'],
};

/** Tekent tekst gecentreerd rond x, met een donkere rand zodat hij overal leesbaar is. */
export function tekenTekst(ctx, tekst, x, y, kleur) {
  const tekens = [...String(tekst)];
  const breedte = tekens.length * 4 - 1;
  const start = Math.round(x - breedte / 2);
  const top = Math.round(y);
  const zet = (dx, dy, k) => {
    ctx.fillStyle = k;
    tekens.forEach((t, i) => {
      const l = LETTERS[t];
      if (!l) return;
      l.forEach((rij, ry) => {
        [...rij].forEach((bit, rx) => {
          if (bit === '1') ctx.fillRect(start + i * 4 + rx + dx, top + ry + dy, 1, 1);
        });
      });
    });
  };
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) zet(dx, dy, KLEUR.k);
  zet(0, 0, kleur);
}

// ---------- Katten ----------
// Eén vorm voor beide katten (12x8, kijkt naar rechts); de letters worden per kat ingekleurd:
// A = vacht, Z = rug, D = strepen, H = kop, E = oog, M = snuit, W = poten en borst, N = neusje.
const KAT_VORM = {
  loop1: [
    'Z........k.k',
    'Z.......kHHk',
    '.kkkkkkkHEHk',
    '.kAZZZZZHMMN',
    '.kDAZZDAWMWk',
    '.kAAAAAAWWk.',
    '.kW.kW..kW..',
    '.kk.kk..kk..',
  ],
  loop2: [
    'Z........k.k',
    'Z.......kHHk',
    '.kkkkkkkHEHk',
    '.kAZZZZZHMMN',
    '.kDAZZDAWMWk',
    '.kAAAAAAWWk.',
    '..kW..kW.kW.',
    '..kk..kk.kk.',
  ],
  zit: [
    '.........k.k',
    '........kHHk',
    'Z.kkkkkkHEHk',
    'ZkAZZZZZHMMN',
    'ZkDAZZDAWMWk',
    '.kAAAAAAWWk.',
    '.kW......kW.',
    '.kk......kk.',
  ],
  // even door de knieën, staart omhoog
  plas: [
    'Z........k.k',
    'Z.......kHHk',
    'Z.......HEHk',
    '.kkkkkkkHMMN',
    '.kAZZZZZWMWk',
    '.kDAZZAAWWk.',
    '.kAAAAAAAWk.',
    'kWk.....kW..',
  ],
  // zit tevreden te spinnen na een aai: oogjes dicht
  spin: [
    '.........k.k',
    '........kHHk',
    'Z.kkkkkkHkHk',
    'ZkAZZZZZHMMN',
    'ZkDAZZDAWMWk',
    '.kAAAAAAWWk.',
    '.kW......kW.',
    '.kk......kk.',
  ],
  // kop omlaag, voorpootjes graven
  graaf1: [
    'Z...........',
    'Z...........',
    '.kkkkkkkk.k.',
    '.kAZZZZZAkHk',
    '.kDAZZDAHEHk',
    '.kAAAAAAHMMN',
    '.kW.kW..WMWk',
    '.kk.kk.kW.k.',
  ],
  graaf2: [
    'Z...........',
    'Z...........',
    '.kkkkkkkk.k.',
    '.kAZZZZZAkHk',
    '.kDAZZDAHEHk',
    '.kAAAAAAHMMN',
    '.kW.kW..WMWk',
    '.kk.kk...kWk',
  ],
  // opgerold in zijn mandje aan het slapen, oogjes dicht; de staart wiebelt
  slaap1: [
    '............',
    '............',
    '.........k.k',
    '........kHHk',
    '..kkkkkkHkHk',
    '.kAZZZZAHMMN',
    'kAAZZAAAWMWk',
    'kAAAAAAAWWWk',
  ],
  slaap2: [
    '............',
    '............',
    '.........k.k',
    '........kHHk',
    'Z.kkkkkkHkHk',
    'ZkAZZZZAHMMN',
    'kAAZZAAAWMWk',
    'kAAAAAAAWWWk',
  ],
};

// zwart-wit: witte vacht met zwarte vlekken, zwart masker met witte snuit;
// cyperse: bruin met donkere strepen en een lichte buik
const KAT_KLEUR = {
  zwartwit: { A: 'w', Z: 'z', D: 'w', H: 'z', E: 'g', M: 'w', W: 'w', N: 'p' },
  cyperse: { A: 'T', Z: 't', D: 't', H: 'T', E: 'k', M: 'c', W: 'c', N: 'p' },
};

// Willem (de zwart-witte kat) heeft een aureooltje boven zijn kop.
const HALO = ['..yy', '.y..y'];

/**
 * Een kat in een bepaalde houding, als canvas van 12x10: twee lege rijen bovenaan
 * (waar bij Willem de halo zweeft) en daaronder de kat van 12x8.
 */
export function katPlaatje(soort, houding) {
  const sleutel = `kat:${soort}:${houding}`;
  if (!cache.has(sleutel)) {
    const lijf = maak(KAT_VORM[houding], KAT_KLEUR[soort]);
    const c = document.createElement('canvas');
    c.width = 12;
    c.height = 10;
    const ctx = c.getContext('2d');
    ctx.drawImage(lijf, 0, 2);
    if (soort === 'zwartwit') {
      // de halo volgt de kop: bij graven zit die twee rijen lager, bij slapen ook
      const y = houding.startsWith('graaf') ? 2 : houding.startsWith('slaap') ? 2 : 0;
      ctx.fillStyle = KLEUR.y;
      HALO.forEach((rij, dy) => [...rij].forEach((t, dx) => t === 'y' && ctx.fillRect(7 + dx, y + dy, 1, 1)));
    }
    cache.set(sleutel, c);
  }
  return cache.get(sleutel);
}
