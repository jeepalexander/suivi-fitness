// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// 1.8.264 (co-auteur : Claude) : changer d'onglet en glissant le doigt de côté, dans l'ordre du menu
// (Programmes · Progression · Trophées · Réglages). Vers la gauche = onglet suivant, vers la droite = précédent.
// La page suit le doigt, puis part de côté pendant que la nouvelle arrive de l'autre côté ; au premier et au dernier
// onglet, elle résiste et revient en place. Seulement sur les quatre pages du menu (pas dans la séance, l'historique,
// le choix du fond, ni hors de l'accueil de Programmes), jamais quand une fenêtre est ouverte, et jamais en partant
// d'un champ ou d'une rangée qui défile déjà de côté. Les graphiques prennent presque tout l'écran de Progression :
// on peut glisser depuis eux (un toucher sur un point montre toujours sa bulle).
const SWIPE_TABS = ['programme', 'progression', 'trophees', 'reglages'];
const SWIPE_LOCK = 12;        // px avant de choisir entre défilement vertical et glissement de côté
const SWIPE_RATIO = 1.4;      // le geste doit être nettement plus horizontal que vertical
const SWIPE_MIN = 64;         // px de glissement pour changer d'onglet (ou un geste rapide)
const SWIPE_FAST = 0.45;      // px/ms : un geste rapide suffit à partir de 32 px
const SWIPE_OUT_MS = 150, SWIPE_IN_MS = 220;
let swipe = null;
let swipeBusy = false;

function swipeTabIndex() {
  const b = document.body;
  const tab = b.dataset.tab || 'programme';
  if (tab === 'programme' && b.dataset.pview && b.dataset.pview !== 'home') return -1;
  return SWIPE_TABS.indexOf(tab);
}
function swipeBlocked(target) {
  if (swipeBusy || swipeTabIndex() < 0) return true;
  if (window.visualViewport && visualViewport.scale > 1.01) return true;   // écran zoomé à deux doigts : le geste déplace la vue
  if (document.querySelector('.sheet-overlay.open, #ask-overlay.open, #fiche-overlay.open, .finish-overlay:not([hidden]):not([style*="none"]), .carte-overlay:not([hidden]):not([style*="none"]), .annee-overlay')) return true;
  if (!target || !target.closest) return true;
  if (target.closest('input, select, textarea, [contenteditable], .wallpaper-grid, .add-chips')) return true;
  // une zone qui défile déjà de côté garde son geste
  for (let el = target; el && el.id !== 'app-scroll'; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1) {
      const ox = getComputedStyle(el).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
    }
  }
  return false;
}
function swipePage() { return document.querySelector('#app-scroll > .container.active') || document.querySelector('.container.active'); }
function swipeReduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

function swipeStart(ev) {
  swipe = null;
  if (ev.touches.length !== 1 || swipeBlocked(ev.target)) return;
  const t = ev.touches[0];
  swipe = { x0: t.clientX, y0: t.clientY, dx: 0, t0: ev.timeStamp, lastX: t.clientX, lastT: ev.timeStamp, v: 0, mode: null, page: swipePage(), idx: swipeTabIndex() };
}
function swipeMove(ev) {
  if (!swipe) return;
  if (ev.touches.length !== 1) { swipeCancel(); return; }
  const t = ev.touches[0];
  const dx = t.clientX - swipe.x0, dy = t.clientY - swipe.y0;
  if (!swipe.mode) {
    if (Math.abs(dx) < SWIPE_LOCK && Math.abs(dy) < SWIPE_LOCK) return;
    if (Math.abs(dx) > Math.abs(dy) * SWIPE_RATIO) { swipe.mode = 'x'; swipe.x0 = t.clientX; }
    else { swipe = null; return; }   // défilement vertical : on laisse faire
  }
  ev.preventDefault();
  const dt = ev.timeStamp - swipe.lastT;
  if (dt > 0) swipe.v = (t.clientX - swipe.lastX) / dt;
  swipe.lastX = t.clientX; swipe.lastT = ev.timeStamp;
  let d = t.clientX - swipe.x0;
  const atEdge = (d > 0 && swipe.idx === 0) || (d < 0 && swipe.idx === SWIPE_TABS.length - 1);
  if (atEdge) d = d / 3.5;           // bout du menu : la page résiste
  swipe.dx = d;
  if (swipe.page && !swipeReduced()) {
    swipe.page.style.transition = 'none';
    swipe.page.style.transform = `translateX(${d}px)`;
    swipe.page.style.opacity = String(1 - Math.min(Math.abs(d) / innerWidth, 1) * 0.35);
  }
}
function swipeReset(page, animate) {
  if (!page) return;
  if (animate && !swipeReduced()) {
    page.style.transition = `transform ${SWIPE_IN_MS}ms cubic-bezier(.2,.8,.2,1), opacity ${SWIPE_IN_MS}ms ease`;
    page.style.transform = 'translateX(0)'; page.style.opacity = '1';
    setTimeout(() => { page.style.transition = page.style.transform = page.style.opacity = ''; }, SWIPE_IN_MS + 20);
  } else { page.style.transition = page.style.transform = page.style.opacity = ''; }
}
function swipeCancel() { if (swipe && swipe.mode) swipeReset(swipe.page, true); swipe = null; }
function swipeEnd() {
  const s = swipe; swipe = null;
  if (!s || s.mode !== 'x') return;
  const dir = s.dx < 0 ? 1 : -1;     // vers la gauche = onglet suivant
  const next = s.idx + dir;
  const far = Math.abs(s.dx) >= SWIPE_MIN || (Math.abs(s.dx) >= 32 && Math.abs(s.v) >= SWIPE_FAST && Math.sign(s.v) === Math.sign(s.dx));
  if (!far || next < 0 || next >= SWIPE_TABS.length) { swipeReset(s.page, true); return; }
  swipeGo(SWIPE_TABS[next], dir, s.page);
}
// Change d'onglet comme le menu : Programmes ramène dans la séance en cours, comme son bouton.
function swipeGo(tab, dir, page) {
  const go = () => {
    if (page) { page.style.transition = page.style.transform = page.style.opacity = ''; }
    if (tab === 'programme' && typeof navProgramme === 'function') navProgramme(); else switchTab(tab);
    const np = swipePage();
    if (np && !swipeReduced()) {
      np.style.transition = 'none';
      np.style.transform = `translateX(${dir * 0.3 * innerWidth}px)`; np.style.opacity = '0';
      void np.offsetWidth;
      swipeReset(np, true);
    }
    setTimeout(() => { swipeBusy = false; }, swipeReduced() ? 0 : SWIPE_IN_MS);
  };
  swipeBusy = true;
  if (!page || swipeReduced()) { go(); return; }
  page.style.transition = `transform ${SWIPE_OUT_MS}ms ease-in, opacity ${SWIPE_OUT_MS}ms ease-in`;
  page.style.transform = `translateX(${-dir * innerWidth * 0.6}px)`; page.style.opacity = '0';
  setTimeout(go, SWIPE_OUT_MS);
}

(function initSwipeTabs() {
  const zone = document.getElementById('app-scroll');
  if (!zone) return;
  zone.addEventListener('touchstart', swipeStart, { passive: true });
  zone.addEventListener('touchmove', swipeMove, { passive: false });
  zone.addEventListener('touchend', swipeEnd, { passive: true });
  zone.addEventListener('touchcancel', swipeCancel, { passive: true });
})();
