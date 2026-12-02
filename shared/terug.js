// Knop "Terug" bovenin (markt, bakkerij): <a class="terug-knop" href="...">.
// Kwam je van een andere pagina van de site, dan ga je echt terug (net als de terugknop van je telefoon).
// Anders (bijv. de pagina direct geopend) gaat hij naar de href, zonder deze pagina in de geschiedenis
// te laten staan; zo kan Terug op de volgende pagina niet weer hierheen terugspringen.

const zelfdeSite = (() => {
  try { return new URL(document.referrer).origin === location.origin; } catch { return false; }
})();

for (const knop of document.querySelectorAll('a.terug-knop')) {
  knop.addEventListener('click', (e) => {
    e.preventDefault();
    if (zelfdeSite && history.length > 1) history.back();
    else location.replace(knop.href);
  });
}
