// Het menu onderaan, voor alle pagina's op één plek.
// Elke pagina heeft <nav class="menu" data-actief="..." data-root="./ of ../"></nav>
// en laadt dit bestand.
// Klein en zwevend linksonder: een huisje naar het hoofdscherm (altijd te zien) en een knop
// met drie streepjes die de andere onderdelen (Tuinieren, Markt, ...) uitklapt.
// Op het hoofdscherm zelf geen menu: daar staan Tuinieren en Markt al als grote kaarten.
// Moestuin staat er alleen in als de planner aan staat (shared/functies.js).

import { PLANNER_AAN } from './functies.js';

const ITEMS = [
  { id: 'spel', tekst: 'Tuinieren', pad: 'spel/' },
  { id: 'markt', tekst: 'Markt', pad: 'markt/' },
  { id: 'planner', tekst: 'Moestuin', pad: 'planner/' },
].filter((item) => item.id !== 'planner' || PLANNER_AAN);

// Pixelhuisje (12x12), zelfde stijl als de rest
const HUISJE = `<svg class="sprite" viewBox="0 0 12 12" width="24" height="24" aria-hidden="true" shape-rendering="crispEdges">
  <path fill="#2b1d14" d="M5 0h2v1h1v1h1v1h1v1h1v1h1v2h-1v5H1V7H0V5h1V4h1V3h1V2h1V1h1z"/>
  <path fill="#e43b44" d="M5 1h2v1h1v1h1v1h1v1h1v1h-1V5H9V4H8V3H7V2H5v1H4v1H3v1H2v1H1V5h1V4h1V3h1V2h1z"/>
  <path fill="#fff6d9" d="M5 2h2v1h1v1h1v1h1v6H2V5h1V4h1V3h1z"/>
  <path fill="#8f563b" d="M5 7h2v4H5z"/>
</svg>`;

const nav = document.querySelector('nav.menu');
if (nav) {
  const root = nav.dataset.root || './';
  const actief = nav.dataset.actief;
  if (actief === 'thuis') {
    nav.remove();
  } else {
    const thuis = document.createElement('a');
    thuis.className = 'menu-thuis';
    thuis.href = root;
    thuis.innerHTML = `${HUISJE}<span>Thuis</span>`;

    const lijst = document.createElement('div');
    lijst.className = 'menu-lijst';
    lijst.id = 'menu-lijst';
    lijst.hidden = true;
    for (const item of ITEMS) {
      if (item.id === actief) continue; // waar je al bent hoeft er niet in
      const a = document.createElement('a');
      a.href = root + item.pad;
      a.textContent = item.tekst;
      lijst.append(a);
    }

    const meer = document.createElement('button');
    meer.type = 'button';
    meer.className = 'menu-meer';
    meer.setAttribute('aria-label', 'Meer');
    meer.setAttribute('aria-controls', lijst.id);
    meer.setAttribute('aria-expanded', 'false');
    meer.innerHTML = '<i></i><i></i><i></i>';

    const zet = (open) => {
      lijst.hidden = !open;
      meer.setAttribute('aria-expanded', String(open));
      meer.classList.toggle('open', open);
    };
    meer.addEventListener('click', () => zet(lijst.hidden));
    // ergens anders tikken of Escape klapt hem weer in
    document.addEventListener('click', (e) => { if (!nav.contains(e.target)) zet(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') zet(false); });

    nav.replaceChildren(thuis, ...(lijst.children.length ? [meer, lijst] : []));
  }
}
