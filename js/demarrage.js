// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// 1.8.211 (co-auteur : Claude) : scripts de démarrage sortis de index.html tels quels (CSP sans 'unsafe-inline') :
// agrandissement de l'interface, langue du premier lancement, thème et fond d'écran avant le premier affichage.
// Chargé dans <head>, avant la feuille de style, comme les trois blocs d'avant.

(function () {
  function uiZoom() {
    try {
      if (!(window.CSS && CSS.supports && CSS.supports('zoom', '1.1'))) return;
      var z = typeof window.__uiZoom === 'number' ? window.__uiZoom : Math.min(1.1, Math.max(1, window.innerWidth / 374.5));
      z = Math.floor(z * 100) / 100;
      document.documentElement.style.setProperty('--ui-zoom', String(z));
    } catch (e) {}
  }
  uiZoom();
  window.addEventListener('resize', uiZoom);
})();

(function () {
  try {
    if (localStorage.getItem('h49_lang') || localStorage.getItem('h49_state')) return;
    var l = (navigator.languages && navigator.languages[0]) || navigator.language || 'fr';
    localStorage.setItem('h49_lang', /^fr/i.test(l) ? 'fr' : 'en');
  } catch (e) {}
})();

(function () {
  try {
    var p = localStorage.getItem('h49_theme');
    // 1.8.135 : sombre par défaut pour les nouveaux usagers seulement ; un usager déjà là qui n'avait jamais
    // choisi garde le clair qu'il voyait ; dans les deux cas, le thème est écrit une fois pour toutes
    if (!p) { p = localStorage.getItem('h49_state') ? 'light' : 'dark'; localStorage.setItem('h49_theme', p); }
    var dark = p === 'dark' || (p !== 'light' && p !== 'auto') || (p === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', dark ? '#0E0E11' : '#FFFFFF');
    var w = localStorage.getItem('h49_wallpaper');
    // 1.8.23 : retour de la connexion Google (« Reconnecter ») : la page reste masquée jusqu'au choix de l'onglet (sinon Programme s'affichait d'abord)
    if (/(^#|&)(access_token|error)=/.test(location.hash) && /state=/.test(location.hash)) document.documentElement.setAttribute('data-drive-return', '');
    // 1.8.229 : retour d'un changement de langue : la page reste masquée jusqu'à l'ouverture de Réglages (sinon Programmes apparaissait d'abord)
    try {
      if (sessionStorage.getItem('h49_lang_retour') !== null) {
        document.documentElement.setAttribute('data-lang-return', '');
        setTimeout(function () { document.documentElement.removeAttribute('data-lang-return'); }, 3000); // filet de sécurité
      }
    } catch (e) {}
    // 1.8.236 : Suspension et Carnet WOD retirés : qui les avait passe au fond par défaut « Bienvenue »
    if (w === 'suspension' || w === 'wod') { w = 'bienvenue'; localStorage.setItem('h49_wallpaper', w); }
    if (/^(bienvenue|barre|halteres|kettlebell|ratelier|squat|poigne|disques|geometrie|salle|cordes|fente|rack|frontsquat|slamball|minimal|saut|desert|kbrouge|doree|turquoise|encre|cercle|jaguar|louve|brasier|comete|curl|magnesie)$/.test(w || '')) document.documentElement.setAttribute('data-wallpaper', w);
  } catch (e) {}
})();

// 1.8.212 (co-auteur : Claude) : animation d'ouverture de l'écran Programmes (fond, haut, menu, programmes en fondu).
// Les éléments restent masqués jusqu'au départ de l'animation (playOpeningAnimation, js/programmes.js) ;
// filet de sécurité : tout réapparaît au bout de 3 s si le démarrage n'est pas allé jusque-là.
(function () {
  try {
    if (navigator.webdriver && !window.__ouvertureTest) return; // tests automatiques : pas d'animation
    if (document.documentElement.hasAttribute('data-drive-return')) return;
    if (document.documentElement.hasAttribute('data-lang-return')) return; // 1.8.226 : retour dans Réglages
    document.documentElement.classList.add('ouverture');
    setTimeout(function () { document.documentElement.classList.remove('ouverture'); }, 3000);
  } catch (e) {}
})();
