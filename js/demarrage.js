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
    if (/^(bienvenue|barre|halteres|kettlebell|ratelier|squat|poigne|disques|geometrie|salle|cordes|fente|rack|frontsquat|suspension|wod|slamball)$/.test(w || '')) document.documentElement.setAttribute('data-wallpaper', w);
  } catch (e) {}
})();

// 1.8.212 (co-auteur : Claude) : animation d'ouverture de l'écran Programmes (fond, haut, menu, programmes en fondu).
// Les éléments restent masqués jusqu'au départ de l'animation (playOpeningAnimation, js/programmes.js) ;
// filet de sécurité : tout réapparaît au bout de 3 s si le démarrage n'est pas allé jusque-là.
(function () {
  try {
    if (navigator.webdriver && !window.__ouvertureTest) return; // tests automatiques : pas d'animation
    if (document.documentElement.hasAttribute('data-drive-return')) return;
    document.documentElement.classList.add('ouverture');
    setTimeout(function () { document.documentElement.classList.remove('ouverture'); }, 3000);
  } catch (e) {}
})();

// 1.8.217 (co-auteur : Claude) : vrai plein écran sur Android. Au lancement de l'app installée par Chrome, Android
// garde parfois vide mais visible la bande de la barre d'état (heure, notifications) : la fenêtre a été mise en page
// avant que Chrome sache que la page s'étend sous la caméra (viewport-fit=cover). Un appui long sur le bouton des apps
// récentes la refaisait. Ici, au premier toucher (et après un retour d'une autre app ou une sortie du plein écran),
// la page redemande le plein écran à Chrome, ce qui refait la mise en page. Chrome exige un geste : rien au lancement.
(function () {
  try {
    if (!/Android/i.test(navigator.userAgent)) return;
    if (!window.matchMedia || !window.matchMedia('(display-mode: fullscreen)').matches) return;
    var el = document.documentElement;
    if (!el.requestFullscreen) return;
    var enCours = false;
    function pleinEcran() {
      if (enCours || document.fullscreenElement) return;
      enCours = true;
      var fin = function () { enCours = false; };
      try { el.requestFullscreen({ navigationUI: 'hide' }).then(fin, fin); } catch (e) { fin(); }
    }
    document.addEventListener('pointerup', pleinEcran, { capture: true, passive: true });
    document.addEventListener('click', pleinEcran, { capture: true, passive: true });
  } catch (e) {}
})();
