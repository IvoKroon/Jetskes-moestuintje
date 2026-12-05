// Beestjes komen van buiten het scherm aanlopen en rennen er ook weer naartoe.
// Buiten de tuin lopen ze over het gras eromheen. Dat tekent dit canvas: het ligt achter het spel
// (net boven de achtergrond), met precies dezelfde pixels als het veld. Wat in de tuin zelf loopt,
// tekent het veld er gewoon overheen, dus een beestje dat de rand over loopt, loopt naadloos door.

/**
 * `veld` is het canvas van de tuin, W en H zijn zijn maten in pixels van het spel.
 * Met `voor` ligt het canvas juist bovenop het spel (voor de aliens, die van de lucht tot in de tuin komen).
 */
export function maakBuiten(veld, W, H, voor = false) {
  const c = document.createElement('canvas');
  c.className = voor ? 'buiten voor' : 'buiten';
  c.setAttribute('aria-hidden', 'true');
  const achtergrond = document.querySelector('.achtergrond');
  if (voor) document.body.append(c);
  else if (achtergrond) achtergrond.after(c);
  else document.body.prepend(c);
  const ctx = c.getContext('2d');
  let maat = null;

  function meet() {
    const r = veld.getBoundingClientRect();
    if (r.width === 0) return null;
    const s = r.width / W;
    const links = Math.ceil(r.left / s) + 1; // zoveel pixels van dit canvas liggen links van het veld
    const boven = Math.ceil(r.top / s) + 1;
    return {
      s, links, boven,
      kolommen: links + Math.ceil((innerWidth - r.left) / s) + 1,
      rijen: boven + Math.ceil((innerHeight - r.top) / s) + 1,
      x: r.left - links * s,
      y: r.top - boven * s,
    };
  }
  const zelfde = (a, b) => a && b && ['s', 'x', 'y', 'kolommen', 'rijen'].every((k) => Math.abs(a[k] - b[k]) < 0.01);

  return {
    /** De randen van het scherm in pixels van het spel, met nog een stukje erbij zodat een beestje er helemaal buiten staat. */
    rand() {
      const r = veld.getBoundingClientRect();
      if (r.width === 0) return { links: -6, rechts: W + 6, onder: H + 6 };
      const s = r.width / W;
      return {
        links: Math.min(-6, -r.left / s - 6),
        rechts: Math.max(W + 6, (innerWidth - r.left) / s + 6),
        onder: Math.max(H + 6, (innerHeight - r.top) / s + 6),
      };
    },
    /** Het gras vanaf de bovenkant van het veld tot de schermranden, in pixels van het spel: links, boven, rechts, onder. */
    gras() {
      const r = veld.getBoundingClientRect();
      if (r.width === 0) return { links: 0, boven: 0, rechts: W, onder: H };
      const s = r.width / W;
      return {
        links: Math.min(0, Math.floor(-r.left / s)),
        boven: 0,
        rechts: Math.max(W, Math.ceil((innerWidth - r.left) / s)),
        onder: Math.max(H, Math.ceil((innerHeight - r.top) / s)),
      };
    },
    /** Tekent elk beeldje opnieuw: `tekenFn(ctx)` tekent in dezelfde pixels als het veld. */
    teken(tekenFn) {
      const m = meet();
      if (!zelfde(m, maat)) {
        maat = m;
        c.hidden = !m;
        if (m) {
          c.width = m.kolommen;
          c.height = m.rijen;
          Object.assign(c.style, { left: `${m.x}px`, top: `${m.y}px`, width: `${m.kolommen * m.s}px`, height: `${m.rijen * m.s}px` });
        }
      }
      if (!maat) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.translate(maat.links, maat.boven);
      tekenFn(ctx);
    },
  };
}
