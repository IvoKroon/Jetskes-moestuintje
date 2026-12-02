// Het menu onderaan, voor alle pagina's op één plek.
// Elke pagina heeft <nav class="menu" data-actief="..." data-root="./ of ../"></nav>
// en laadt dit bestand.
// Alleen een knop met een huisje naar het hoofdscherm, zwevend linksonder. Tuinieren, Markt enz.
// zitten op het hoofdscherm als grote kaarten; daar staat zelf dus geen menu.
// Pixelhuisje (12x12), zelfde stijl als de rest
const HUISJE = `<svg class="sprite" viewBox="0 0 12 12" width="24" height="24" aria-hidden="true" shape-rendering="crispEdges">
  <path fill="#2b1d14" d="M5 0h2v1h1v1h1v1h1v1h1v1h1v2h-1v5H1V7H0V5h1V4h1V3h1V2h1V1h1z"/>
  <path fill="#e43b44" d="M5 1h2v1h1v1h1v1h1v1h1v1h-1V5H9V4H8V3H7V2H5v1H4v1H3v1H2v1H1V5h1V4h1V3h1V2h1z"/>
  <path fill="#fff6d9" d="M5 2h2v1h1v1h1v1h1v6H2V5h1V4h1V3h1z"/>
  <path fill="#8f563b" d="M5 7h2v4H5z"/>
</svg>`;

const nav = document.querySelector('nav.menu');
if (nav) {
  if (nav.dataset.actief === 'thuis') {
    nav.remove();
  } else {
    const thuis = document.createElement('a');
    thuis.className = 'menu-thuis';
    thuis.href = nav.dataset.root || './';
    thuis.innerHTML = `${HUISJE}<span>Thuis</span>`;
    nav.replaceChildren(thuis);
  }
}
