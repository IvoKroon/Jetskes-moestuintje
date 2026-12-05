// De boerderij als achtergrond van de homepage: een vast canvas achter alles, schermvullend,
// met hele pixels (zie schaal()). Het huis staat onderin, net boven het menu;
// erboven komt zoveel lucht als het scherm hoog is. Een paar keer per seconde opnieuw getekend zodat de dieren bewegen.
// De lucht ligt op een eigen laag erachter. De wolkjes daarin zijn losse plaatjes die de browser zelf
// vloeiend laat drijven (Web Animations, op de grafische kaart), zodat ze niet per hele pixel verspringen.
// Testen met alles erop: open de homepage met ?boerderij=alles
import { tekenBoerderij, tekenLucht, wolkjes, bezit, UNLOCKS, tikDier, dierBeweegt, HAAN_KRAAI_MS, SPIN_MS, BOK_MS, ROOK_MS, MOLEN_MS, GYM_MS, JOB_IN, JOB_MS, zetOmlaag, huisX, startMuisjacht, startMol, startAliens } from '../spel/spel-boerderij.js';
import { lees } from '../shared/opslag.js';
import { telSpin, telAliens, telJob, telMaarten } from '../spel/spel-achievements.js';
import { vierAchievements } from '../spel/spel-unlock.js';

// Hoe groot een spritepixel op het scherm is: groot, zodat het huis het scherm vult; de menukaarten
// vallen eroverheen. Het huis met dak is zo'n 66 pixels breed: dat moet altijd passen.
function schaal() {
  return Math.max(3, Math.min(Math.floor(innerWidth / 66), Math.floor((innerHeight * 0.7) / 100)));
}
// Zo breed wordt de tekening minstens opgezet: een lange tuin. Op een smal scherm (telefoon) staat het huis
// links in beeld en valt de rest rechts weg; bij "Bekijk je boerderij" kan ze naar rechts vegen (zie .boerderij-veld).
const ERF = 250;
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;

function welkeUnlocks() {
  const test = new URLSearchParams(location.search).get('boerderij');
  if (test === 'alles') return new Set(UNLOCKS.map((u) => u.id));
  if (test) return new Set(test.split(','));
  return bezit();
}

let klok = null;
let muisKlok = null;
let molKlok = null;
let alienKlok = null;
let opMaat = null;
let veld = null; // vaste laag over het hele scherm; scrollt opzij als de boerderij breder is dan het scherm
let binnen = null; // daarin lucht + doek, onderaan vastgezet
let doek = null;

/** Schuif de boerderij terug naar links, met het huis in beeld (na "Terug"). */
export function naarHuis() {
  veld?.scrollTo(0, 0);
}
/** Of ze al een stukje naar rechts geveegd heeft. */
export const opzijGeveegd = () => !!veld && veld.scrollLeft > 8;
let luchtLaag = null;
let tekenNu = null; // tekent het doek meteen opnieuw (gezet door startBoerderij)
let ballon = null;
let ballonKlok = null;

// Tikken op de dieren: een kip fladdert een stukje opzij, de haan kraait, een kat spint, een geitje valt je vinger aan,
// een vogeltje op het dak vliegt weg, in de sportschool gaan de gewichten bewegen. Alleen als de tik niet op een
// menukaart, knop of link valt: die blijven gewoon werken.
const NIET_OP = 'a, button, input, select, textarea, label, nav, .kader, .kijk-terug, .dexter-bezoek';
// Met pointer-events, want iOS stuurt geen click voor een tik op een gewone achtergrond.
// Een veeg om te scrollen telt niet als tik.
let neer = null;
function opNeer(e) {
  neer = e.isPrimary ? { x: e.clientX, y: e.clientY, tijd: e.timeStamp } : null;
}
function opTik(e) {
  const was = neer;
  neer = null;
  if (!was || Math.hypot(e.clientX - was.x, e.clientY - was.y) > 12 || e.timeStamp - was.tijd > 600) return;
  if (!doek || !tekenNu || e.target.closest?.(NIET_OP)) return;
  const r = doek.getBoundingClientRect();
  const S = r.width / doek.width;
  const zicht = Math.floor((innerWidth - r.left) / S);
  const d = tikDier((e.clientX - r.left) / S, (e.clientY - r.top) / S, zicht);
  if (!d) return;
  tekenNu();
  const bx = r.left + (d.x + d.b / 2) * S;
  if (d.soort === 'boom') {
    const tekst = d.appels ? `+${d.appels} ${d.appels === 1 ? 'appel' : 'appels'}!` : `Nog geen appel. Over ${d.wacht} min!`;
    zeg(tekst, bx, r.top + (d.y - 4) * S, 1800);
  }
  if (d.soort === 'koe' && d.job) {
    // zieke koe: Job komt eraan, en als hij bij haar is zegt hij "Ik zorg!"
    if (d.job === 'komt') {
      setTimeout(() => {
        const r2 = doek.getBoundingClientRect();
        zeg('Ik zorg!', r2.left + (d.jx + 6) * S, r2.top + (d.jy - 3) * S, JOB_MS - JOB_IN - 1400);
      }, JOB_IN);
      // achievement "Ik zorg!": pas als Job klaar is en weer wegloopt
      setTimeout(() => {
        const nieuw = telJob();
        if (nieuw.length) vierAchievements(nieuw, () => dispatchEvent(new Event('achievement')));
      }, JOB_MS - 1400);
    }
  } else if (d.soort === 'koe') {
    const tekst = d.melk ? `Boe! +${d.melk} ${d.melk === 1 ? 'fles' : 'flessen'} melk` : `Boe! Nog geen melk. Over ${d.wacht} sec!`;
    zeg(tekst, bx, r.top + (d.y - 4) * S, 1800);
  }
  if (d.soort === 'ufo') {
    zeg('Kip gered!', bx, r.top + (d.y - 2) * S, 1800);
    // de geheime achievement, even wachten zodat je het schip nog ziet wegvliegen
    const nieuw = telAliens();
    if (nieuw.length) setTimeout(() => vierAchievements(nieuw, () => dispatchEvent(new Event('achievement'))), 1600);
  }
  if (d.soort === 'boer') {
    zeg('Hoi Jetske!', bx, r.top + (d.y - 4) * S, 1600);
    // Achievement Hoi Maarten!: de eerste keer dat je hem begroet. Even wachten, dan zie je hem nog zwaaien.
    const nieuw = telMaarten();
    if (nieuw.length) setTimeout(() => vierAchievements(nieuw, () => dispatchEvent(new Event('achievement'))), 900);
  }
  if (d.soort === 'vogel') zeg('Tjiep!', bx, r.top + (d.y - 3) * S, 900);
  if (d.soort === 'gym') zeg('Hup, hup!', bx, r.top + (d.y - 2) * S, GYM_MS);
  if (d.soort === 'molen') zeg('Zoef zoef!', bx, r.top + (d.y - 2) * S, MOLEN_MS);
  if (d.soort === 'trekker') zeg('Tuf tuf tuf!', bx, r.top + (d.y - 18) * S, ROOK_MS);
  if (d.soort === 'haan') zeg('Kukeleku!', bx, r.top + d.y * S, HAAN_KRAAI_MS);
  if (d.soort === 'geit') {
    zeg('Mèèèh!', bx, r.top + (d.y - 4) * S, BOK_MS);
    bokTrilling();
  }
  if (d.soort === 'kat') {
    // hoog genoeg dat de hartjes eronder te zien zijn
    zeg('Prrr...', bx, r.top + (d.y - 14) * S, SPIN_MS);
    spinTrilling();
    // Achievement Kattenfluisteraar: Dexter én Willem een keer laten spinnen. Even wachten, dan zie je het spinnen nog.
    const nieuw = telSpin(d.kat);
    if (nieuw.length) setTimeout(() => vierAchievements(nieuw, () => dispatchEvent(new Event('achievement'))), 900);
  }
}

// Op een telefoon die het kan (Android) voel je hem zachtjes spinnen; niet als het geluid in het spel uit staat.
function spinTrilling() {
  if (lees('spel.geluidUit', false) === true) return;
  try {
    navigator.vibrate?.([12, 60, 12, 60, 12, 60, 12]);
  } catch {
    // geen trilling, ook goed
  }
}

// Bij elke bok een klein tikje in je vinger (Android); niet als het geluid in het spel uit staat.
function bokTrilling() {
  if (lees('spel.geluidUit', false) === true) return;
  try {
    navigator.vibrate?.([0, 260, 25, 535, 25, 535, 25]); // precies op de 3 bokken
  } catch {
    // geen trilling, ook goed
  }
}

// Tekstballonnetje boven een dier (de haan of een kat).
function zeg(tekst, x, y, ms) {
  if (!ballon) {
    ballon = document.createElement('div');
    ballon.className = 'boerderij-ballon';
    ballon.setAttribute('aria-hidden', 'true');
    document.body.append(ballon);
  }
  ballon.textContent = tekst;
  ballon.hidden = false;
  const half = ballon.offsetWidth / 2 + 8; // niet buiten beeld, ook niet als de haan aan de rand staat
  ballon.style.left = `${Math.max(half, Math.min(innerWidth - half, x))}px`;
  ballon.style.top = `${y}px`;
  clearTimeout(ballonKlok);
  ballonKlok = setTimeout(() => { ballon.hidden = true; }, ms);
}

// Achterste laag: de lucht (een stil doek) met daarin de drijvende wolkjes.
function zetLucht(W, H, S, onder) {
  if (!luchtLaag) {
    luchtLaag = document.createElement('div');
    luchtLaag.className = 'boerderij-lucht';
    luchtLaag.setAttribute('aria-hidden', 'true');
    binnen.prepend(luchtLaag);
  }
  luchtLaag.style.width = `${W * S}px`;
  luchtLaag.style.height = `${H * S}px`;
  const achter = document.createElement('canvas');
  achter.className = 'sprite';
  achter.width = W;
  achter.height = H;
  achter.style.width = `${W * S}px`;
  achter.style.height = `${H * S}px`;
  tekenLucht(achter.getContext('2d'), W, H, onder);
  const lagen = [achter];
  for (const w of wolkjes(W, H, onder)) {
    const el = w.plaatje;
    el.className = 'sprite wolkje';
    el.style.width = `${el.width * S}px`;
    el.style.height = `${el.height * S}px`;
    el.style.top = `${w.y * S}px`;
    // in schermpixels: van x = -20 tot x = periode - 20, en dan weer opnieuw (net buiten beeld)
    const van = -20 * S;
    const tot = (w.periode - 20) * S;
    const duur = (w.periode / w.snel) * 1000;
    if (rustig) {
      el.style.transform = `translateX(${van + w.x0 * S}px)`;
    } else {
      el.animate([{ transform: `translateX(${van}px)` }, { transform: `translateX(${tot}px)` }], {
        duration: duur,
        iterations: Infinity,
        easing: 'linear',
        delay: -(w.x0 / w.snel) * 1000, // begin halverwege, zodat de wolkjes verspreid staan
      });
    }
    lagen.push(el);
  }
  luchtLaag.replaceChildren(...lagen);
}

// Achtergrond van het veld zelf: een smal reepje lucht met gras eronder, herhaald naar links en rechts.
// Veeg je voorbij het einde (de telefoon veert dan even door), dan loopt de wereld gewoon door.
const REEP = 16;
function zetRand(H, S, onder) {
  const reep = document.createElement('canvas');
  reep.width = REEP;
  reep.height = H;
  const c = reep.getContext('2d');
  tekenLucht(c, REEP, H, onder);
  // Het gras van de linkerrand van het doek: van onderen omhoog tot waar het doorzichtig wordt.
  const kolom = doek.getContext('2d').getImageData(0, 0, 1, H).data;
  let boven = H;
  while (boven > 0 && kolom[(boven - 1) * 4 + 3] > 0) boven--;
  if (boven < H) c.drawImage(doek, 0, boven, REEP, H - boven, 0, boven, REEP, H - boven);
  veld.style.backgroundImage = `url(${reep.toDataURL()})`;
  veld.style.backgroundSize = `${REEP * S}px ${H * S}px`;
  veld.style.backgroundPosition = 'left bottom';
  veld.style.backgroundRepeat = 'repeat-x';
}

/** Zet de boerderij achter de pagina (of tekent hem opnieuw, bijv. na terugkomen van de markt). */
export function startBoerderij() {
  clearInterval(klok);
  clearTimeout(muisKlok);
  clearTimeout(molKlok);
  clearTimeout(alienKlok);
  if (!doek) {
    veld = document.createElement('div');
    veld.className = 'boerderij-veld';
    binnen = document.createElement('div');
    binnen.className = 'boerderij-binnen';
    doek = document.createElement('canvas');
    doek.className = 'boerderij-doek sprite';
    doek.setAttribute('aria-hidden', 'true');
    binnen.append(doek);
    veld.append(binnen);
    document.body.prepend(veld);
    // Na opzij vegen staat de haan ergens anders: het ballonnetje dan weghalen.
    veld.addEventListener('scroll', () => { if (ballon) ballon.hidden = true; }, { passive: true });
  }
  const ctx = doek.getContext('2d');
  const b = welkeUnlocks();

  let t = 0;
  let W = 0;
  let H = 0;
  let onder = 0;
  let S = 3;
  let breedte = 0;
  const maat = () => {
    // Op de telefoon verandert de hoogte steeds als de adresbalk in- of uitschuift. Dan niets opnieuw
    // indelen, anders springt de boerderij op en neer: alleen bij een andere breedte (draaien).
    if (innerWidth === breedte) return;
    breedte = innerWidth;
    S = schaal();
    // Minstens ERF breed, ook op een smal scherm: wat niet past valt rechts buiten beeld en kan
    // bij "Bekijk je boerderij" opzij gescrold worden (kippen, hok en haan staan daar).
    W = Math.max(ERF, Math.ceil(innerWidth / S));
    // Het doek staat vast aan de onderkant en is zo hoog als het scherm maximaal kan worden;
    // wat er bovenaan buiten beeld valt is alleen lucht. Onderin staat het menu over het gras.
    H = Math.ceil(Math.max(innerHeight, screen.height || 0) / S);
    const menu = document.querySelector('nav.menu');
    onder = Math.ceil((menu?.offsetHeight ?? 0) / S);
    zetOmlaag((innerHeight * 0.1) / S); // huis 10% van het scherm lager dan helemaal omhoog
    doek.width = W;
    doek.height = H;
    doek.style.width = `${W * S}px`;
    doek.style.height = `${H * S}px`;
    binnen.style.width = `${W * S}px`;
    binnen.style.height = `${H * S}px`;
    // Breder dan het scherm (telefoon): links beginnen, met het huis in beeld; dan kan ze opzij vegen.
    // Anders in het midden (dat scheelt hooguit een paar pixels).
    const breed = W > Math.ceil(innerWidth / S);
    binnen.style.left = breed ? '0px' : `${Math.floor((innerWidth - W * S) / 2)}px`;
    document.body.classList.toggle('boerderij-breed', breed);
    zetLucht(W, H, S, onder);
    tekenBoerderij(ctx, W, t, b, H, onder);
    zetRand(H, S, onder);
    naarHuis();
  };
  maat();
  // Na een tik: meteen tekenen, en zolang er een kip vliegt of de haan kraait zo'n 25 keer per seconde.
  let snel = null;
  tekenNu = () => {
    tekenBoerderij(ctx, W, t, b, H, onder);
    if (rustig) {
      // geen beweging: alleen de eindstand laten zien
      setTimeout(tekenNu, 700);
      setTimeout(() => tekenBoerderij(ctx, W, t, b, H, onder), HAAN_KRAAI_MS + 50);
      setTimeout(() => tekenBoerderij(ctx, W, t, b, H, onder), SPIN_MS + 50);
      return;
    }
    if (snel) return;
    snel = setInterval(() => {
      tekenBoerderij(ctx, W, t, b, H, onder);
      if (!dierBeweegt()) {
        clearInterval(snel);
        snel = null;
      }
    }, 40);
  };
  removeEventListener('pointerdown', opNeer);
  removeEventListener('pointerup', opTik);
  addEventListener('pointerdown', opNeer);
  addEventListener('pointerup', opTik);
  removeEventListener('resize', opMaat);
  opMaat = maat;
  addEventListener('resize', maat);
  // Af en toe rent er een muisje langs Dexter, die probeert hem te vangen (zie startMuisjacht).
  // Alleen als Dexter er is en in beeld zit, en niet terwijl hij met zijn zakje onderin het scherm zit.
  // Testen: /?muis=1 (snel achter elkaar, meestal mis) of /?muis=vang (elke keer hebbes); samen met ?boerderij=alles.
  const muisTest = new URLSearchParams(location.search).get('muis');
  const planMuis = (s) => { muisKlok = setTimeout(muisKomt, s * 1000); };
  const muisKomt = () => {
    if (document.hidden || document.querySelector('.dexter-bezoek:not([hidden])')) return planMuis(5);
    const r = doek.getBoundingClientRect();
    const S = r.width / doek.width;
    const dx = r.left + (huisX(W) + 38) * S; // midden van Dexter op het scherm
    if (dx < 0 || dx > innerWidth) return planMuis(8); // weggeveegd: hij ziet het toch niet
    const vang = muisTest === 'vang' ? true : muisTest === '1' ? false : undefined;
    if (startMuisjacht((innerWidth - r.left) / S, W, vang)) tekenNu();
    planMuis(muisTest ? 9 : 40 + Math.random() * 50);
  };
  if (!rustig && (b.has('dexter') || muisTest)) planMuis(muisTest ? 2 : 15 + Math.random() * 30);

  // Af en toe komt er een mol even boven de grond in het gras vooraan (zie startMol).
  // Altijd, ook op een lege boerderij. Testen: /?mol=1 (om de paar seconden).
  const molTest = new URLSearchParams(location.search).get('mol') === '1';
  const planMol = (s) => { molKlok = setTimeout(molKomt, s * 1000); };
  const molKomt = () => {
    if (document.hidden) return planMol(5);
    const r = doek.getBoundingClientRect();
    const S = r.width / doek.width;
    const links = Math.max(0, -r.left / S);
    const rechts = Math.min(W, (innerWidth - r.left) / S);
    if (startMol(links, rechts)) tekenNu();
    planMol(molTest ? 4 : 30 + Math.random() * 40);
  };
  if (!rustig) planMol(molTest ? 2 : 10 + Math.random() * 15);

  // Heel soms komen er aliens een kip halen (zie startAliens), alleen als er kippen zijn en er een in beeld staat.
  // Testen: /?aliens=1&boerderij=alles (na 2 seconden, en dan om de 30 seconden).
  const alienTest = new URLSearchParams(location.search).get('aliens') === '1';
  const planAliens = (s) => { alienKlok = setTimeout(aliensKomen, s * 1000); };
  const aliensKomen = () => {
    if (document.hidden) return planAliens(5);
    const r = doek.getBoundingClientRect();
    const S = r.width / doek.width;
    // de kip en het schip moeten te zien zijn, niet onder een menukaart
    const vrij = (x, y) => {
      const px = r.left + x * S;
      const py = r.top + y * S;
      if (px < 0 || py < 0 || px > innerWidth || py > innerHeight) return false;
      return !document.elementFromPoint(px, py)?.closest(NIET_OP);
    };
    if (!startAliens(Math.max(0, -r.left / S), Math.min(W, (innerWidth - r.left) / S), vrij)) return planAliens(10); // geen kip te zien
    tekenNu();
    planAliens(alienTest ? 30 : 240 + Math.random() * 180);
  };
  if (!rustig && b.has('kippen')) planAliens(alienTest ? 2 : 60 + Math.random() * 60);

  if (!rustig) {
    klok = setInterval(() => {
      if (document.hidden) return;
      t++;
      tekenBoerderij(ctx, W, t, b, H, onder);
      // komt er net een vogeltje aanvliegen (of gaat er een weg), dan even vloeiend tekenen
      if (dierBeweegt()) tekenNu();
    }, 250);
  }
}
