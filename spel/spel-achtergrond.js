// De achtergrond achter het spel: lucht, schutting en gras lopen door tot de randen van het scherm,
// zodat de tuin niet als los vlak in een groene leegte staat. Op desktop naast het spel, op de telefoon
// lopen de lucht omhoog achter de balk (tot onder de notch) en het gras omlaag tot onderin door.
// De pixels zijn even groot als die van het kattenpad, en de schutting ligt precies in lijn met die erboven.
import { KLEUR } from './spel-sprites.js';
import { WEER_SOORTEN } from './spel-weer.js';
import { tekenAlienLucht } from './spel-aliens.js';

const rnd = (a, b) => a + Math.random() * (b - a);

// hash zodat elk graspixel steeds hetzelfde plukje of bloemetje krijgt, hoe het scherm ook verschuift
const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * Maakt de achtergrond. `kattenpad` is het canvas met de schutting; W, KAT_H en SCHUTTING_Y zijn zijn maten.
 * Geeft een functie terug die je elke beeldje aanroept met het weer (of null), of de frenzy bezig is
 * en hoe paars de lucht is omdat de aliens er zijn (0 tot 1, spel-aliens.js).
 */
export function maakAchtergrond(kattenpad, W, KAT_H, SCHUTTING_Y) {
  const c = document.createElement('canvas');
  c.className = 'achtergrond';
  c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  const ctx = c.getContext('2d');

  let maat = null; // schaal en waar het kattenpad in de achtergrond ligt (in pixels van het spel)
  let stil = null; // gras en schutting, alleen opnieuw getekend als het scherm verandert
  const wolken = [];
  let druppels = [];
  let teller = 0;

  function meet() {
    const r = kattenpad.getBoundingClientRect();
    if (r.width === 0) return null;
    const sx = r.width / W;
    const sy = r.height / KAT_H;
    const links = Math.ceil(r.left / sx) + 1; // zoveel pixels van de achtergrond liggen links van het kattenpad
    const boven = Math.ceil(r.top / sy) + 1;
    const kolommen = links + Math.ceil((innerWidth - r.left) / sx) + 1;
    const rijen = boven + Math.ceil((innerHeight - r.top) / sy) + 1;
    return { sx, sy, links, boven, kolommen, rijen, x: r.left - links * sx, y: r.top - boven * sy };
  }

  function bouw(m) {
    c.width = m.kolommen;
    c.height = m.rijen;
    Object.assign(c.style, { left: `${m.x}px`, top: `${m.y}px`, width: `${m.kolommen * m.sx}px`, height: `${m.rijen * m.sy}px` });
    stil = document.createElement('canvas');
    stil.width = m.kolommen;
    stil.height = m.rijen;
    const k = stil.getContext('2d');
    const schutting = m.boven + SCHUTTING_Y;
    const gras = m.boven + KAT_H;
    // de schutting, met dezelfde planken als boven de tuin
    k.fillStyle = KLEUR.b;
    k.fillRect(0, schutting, m.kolommen, gras - schutting);
    k.fillStyle = KLEUR.B;
    k.fillRect(0, schutting, m.kolommen, 1);
    k.fillRect(0, schutting + 3, m.kolommen, 1);
    for (let x = 0; x < m.kolommen; x++) if ((((x - m.links - 3) % 5) + 5) % 5 === 0) k.fillRect(x, schutting + 1, 1, gras - schutting - 1);
    // het gras: zelfde groen met plukjes en bloemetjes als de rand van de tuin
    k.fillStyle = KLEUR.g;
    k.fillRect(0, gras, m.kolommen, m.rijen - gras);
    const bloem = [KLEUR.w, KLEUR.y, KLEUR.p];
    for (let y = gras; y < m.rijen; y++) {
      for (let x = 0; x < m.kolommen; x++) {
        const h = hash(x - m.links, y - m.boven);
        if (h < 0.02) {
          k.fillStyle = KLEUR.G;
          k.fillRect(x, y, 1, 1);
          if (h < 0.01) k.fillRect(x + 1, y - 1, 1, 1);
        } else if (h > 0.9965) {
          k.fillStyle = bloem[Math.floor(hash(y, x) * 3)];
          k.fillRect(x, y, 1, 1);
        }
      }
    }
    // wolken over de hele lucht verspreid
    wolken.length = 0;
    for (let x = rnd(-10, 10); x < m.kolommen; x += rnd(22, 36)) {
      wolken.push({ x, y: Math.round(rnd(1, Math.max(2, schutting - 8))), breed: Math.round(rnd(12, 20)) });
    }
    druppels = [];
  }

  // het kattenpad kan verschuiven zonder van grootte te veranderen (bijv. als het menu verdwijnt), dus elk beeldje even kijken
  const zelfde = (a, b) => a && b && ['sx', 'sy', 'x', 'y', 'kolommen', 'rijen'].every((k) => Math.abs(a[k] - b[k]) < 0.01);
  function pasAan() {
    const m = meet();
    if (zelfde(m, maat) || (!m && !maat)) return;
    c.hidden = !m;
    document.body.classList.toggle('doorlopend', !!m);
    maat = m;
    if (m) bouw(m);
  }

  const meng = (w, eig) => (w ? WEER_SOORTEN[w.vorige][eig] + (WEER_SOORTEN[w.nu][eig] - WEER_SOORTEN[w.vorige][eig]) * w.mix : 0);

  let vorige = 0;
  return function tekenAchtergrond(weer, frenzy, aliens = 0) {
    const nu = performance.now();
    const dt = Math.min(0.05, (nu - vorige) / 1000 || 0);
    vorige = nu;
    pasAan();
    if (!maat) return;
    const m = maat;
    const schutting = m.boven + SCHUTTING_Y;
    const w = frenzy ? null : weer; // tijdens de frenzy staat het weer stil, net als boven de tuin
    const wind = meng(w, 'wind');
    const donker = meng(w, 'donker');
    const wolkig = meng(w, 'wolken');

    ctx.fillStyle = KLEUR.l;
    ctx.fillRect(0, 0, m.kolommen, schutting);
    if (donker > 0) {
      ctx.fillStyle = `rgb(40 50 90 / ${donker * 1.8})`;
      ctx.fillRect(0, 0, m.kolommen, schutting);
    }
    // wolken: altijd een paar witte, bij regen en storm worden het grijze regenwolken
    const storm = donker > 0.22;
    for (const wolk of wolken) {
      if (!frenzy) wolk.x -= (2 + Math.abs(wind) * 0.35) * dt;
      if (wolk.x + wolk.breed < -2) Object.assign(wolk, { x: m.kolommen + rnd(0, 10), breed: Math.round(rnd(12, 20)) });
      const x = Math.round(wolk.x);
      ctx.globalAlpha = 0.55 + 0.45 * wolkig;
      ctx.fillStyle = wolkig < 0.5 ? KLEUR.w : storm ? KLEUR.n : KLEUR.s;
      ctx.fillRect(x + 3, wolk.y, wolk.breed - 7, 2);
      ctx.fillRect(x, wolk.y + 2, wolk.breed, 3);
      ctx.fillStyle = wolkig < 0.5 ? KLEUR.s : storm ? '#3e4a66' : '#97a3b8';
      ctx.fillRect(x + 1, wolk.y + 5, wolk.breed - 2, 1);
    }
    ctx.globalAlpha = 1;
    tekenAlienLucht(ctx, aliens, m.links, m.boven, m.kolommen, schutting, nu / 1000);

    ctx.drawImage(stil, 0, 0);
    if (donker > 0) {
      // alleen het gras, net als in de tuin; de schutting blijft zoals hij boven de tuin is
      ctx.fillStyle = `rgb(20 28 70 / ${donker})`;
      ctx.fillRect(0, m.boven + KAT_H, m.kolommen, m.rijen - m.boven - KAT_H);
    }

    // regen over het hele scherm, even dicht als boven de tuin
    teller += ((meng(w, 'regen') * m.kolommen) / W) * dt;
    while (teller >= 1) {
      teller--;
      druppels.push({ x: rnd(0, m.kolommen - wind), y: rnd(-6, 0), vy: rnd(85, 105), eind: rnd(schutting, m.rijen) });
    }
    ctx.fillStyle = KLEUR.u;
    for (const d of druppels) {
      if (!frenzy) {
        d.y += d.vy * dt;
        d.x += wind * dt;
      }
      const x = Math.round(d.x);
      const y = Math.round(d.y);
      ctx.fillStyle = d.y < schutting ? KLEUR.u : KLEUR.l;
      if (storm) {
        ctx.fillRect(x, y, 1, 1);
        ctx.fillRect(x + 1, y - 1, 1, 1);
        ctx.fillRect(x + 2, y - 2, 1, 1);
      } else ctx.fillRect(x, y - 1, 1, 2);
    }
    druppels = druppels.filter((d) => d.y < d.eind);

    // bij de bliksem flitst het hele scherm mee
    if (w?.flits > 0) {
      ctx.fillStyle = `rgb(255 255 255 / ${Math.min(0.7, w.flits * 3)})`;
      ctx.fillRect(0, 0, m.kolommen, m.rijen);
    }
  };
}
