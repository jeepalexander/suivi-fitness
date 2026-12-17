// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Bouton « Dézoomer » (1.8.262, co-auteur : Claude, sa demande) : depuis la 1.8.249, le zoom à deux doigts est permis
// partout (accessibilité). Dès que la page est agrandie, un bouton anthracite apparaît en haut (1.8.270 ; en bas en 1.8.262) de la partie visible de
// l'écran ; un toucher ramène l'écran à sa taille normale. Il suit le zoom et le défilement (visualViewport) et garde
// sa taille réelle quel que soit l'agrandissement. Pour revenir à 100 %, la page change un instant « initial-scale »
// dans la balise viewport (le navigateur réapplique alors l'échelle de départ), puis remet la balise d'origine.

const ZOOM_SEUIL = 1.04; // au-dessous, on considère que l'écran n'est pas zoomé (petits écarts d'arrondi)
let zoomBtn = null;

function zoomCreerBouton() {
  if (zoomBtn) return zoomBtn;
  zoomBtn = document.createElement('button');
  zoomBtn.type = 'button';
  zoomBtn.id = 'zoom-reset';
  zoomBtn.hidden = true;
  zoomBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M7.5 10.5h6"/><path d="M15.5 15.5 20 20"/></svg><span>Dézoomer</span>';
  zoomBtn.addEventListener('click', zoomRevenir);
  document.body.appendChild(zoomBtn);
  return zoomBtn;
}

// Hauteur de la marge de sécurité du haut (encoche, caméra), en px de l'interface : mesurée une fois
let zoomSafeTop = null;
function zoomHautSur() {
  if (zoomSafeTop === null) {
    const m = document.createElement('div');
    m.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;height:var(--safe-top)';
    document.body.appendChild(m); zoomSafeTop = m.offsetHeight || 0; m.remove();
  }
  return zoomSafeTop;
}

function zoomPlacer() {
  const vv = window.visualViewport;
  if (!vv || !document.body) return;
  const zoome = vv.scale > ZOOM_SEUIL;
  if (!zoome) { if (zoomBtn) zoomBtn.hidden = true; return; }
  const b = zoomCreerBouton();
  b.hidden = false;
  // Le zoom de l'interface (--ui-zoom, html { zoom }) agrandit aussi les positions : on les divise par lui.
  const z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui-zoom')) || 1;
  const s = 1 / vv.scale; // le bouton garde sa taille réelle à l'écran
  const w = b.offsetWidth, h = b.offsetHeight; // en px de l'interface (avant le zoom de l'interface)
  const x = vv.offsetLeft / z + vv.width / z / 2 - (w * s) / 2;
  // 1.8.270 (sa demande) : en haut de la partie visible, sous la caméra (marge de sécurité du haut + 13 px)
  const y = vv.offsetTop / z + (zoomHautSur() + 13) * s;
  b.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + s.toFixed(4) + ')';
}

function zoomRevenir() {
  const meta = document.querySelector('meta[name="viewport"]');
  if (!meta) return;
  const origine = meta.getAttribute('content');
  // Le navigateur réapplique « initial-scale » quand sa valeur change : on la décale d'un millième, puis on remet
  // la balise d'origine à l'image suivante (retour exact à 100 %). Le zoom à deux doigts reste permis.
  meta.setAttribute('content', origine.replace(/initial-scale=[^,]*/, 'initial-scale=1.001'));
  if (zoomBtn) zoomBtn.hidden = true;
  requestAnimationFrame(function () { requestAnimationFrame(function () { meta.setAttribute('content', origine); }); });
}

// 1.8.265 (sa remarque « le bouton bouge ») : sur Android, le navigateur déplace l'écran avant de prévenir la page,
// le bouton suivait donc avec un temps de retard et semblait glisser. Il disparaît d'un coup dès que l'écran bouge
// (zoom ou défilement) et réapparaît, déjà à sa place, quand l'écran est immobile depuis 250 ms.
let zoomAttente = null;
function zoomBouge() {
  if (zoomBtn) zoomBtn.classList.add('zr-cache');
  clearTimeout(zoomAttente);
  zoomAttente = setTimeout(function () {
    zoomPlacer();
    if (zoomBtn) requestAnimationFrame(function () { zoomBtn.classList.remove('zr-cache'); });
  }, 250);
}

if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', zoomBouge);
  window.visualViewport.addEventListener('scroll', zoomBouge);
}
