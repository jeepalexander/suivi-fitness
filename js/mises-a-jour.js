// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Mises à jour de l'application (ancienne section 16 de app.js) — sorti de app.js tel quel en 1.8.90 (co-auteur : Claude), aucun changement de fonctionnement.
// Chargé juste après app.js (index.html) ; fonctions et variables globales, comme dans app.js.

// ============================================================
// 16. MISES À JOUR DE L'APPLICATION
// ============================================================
// 1.8.125 : depuis cette version, sw.js continue de servir la version acceptée tant que l'usager n'a pas
// dit oui (fenêtre « Nouvelle version », plus bas) ; le texte qui suit décrit l'avis dans Réglages.
// Le service worker (sw.js) installe et active tout seul une nouvelle version, mais la page déjà
// ouverte continue d'exécuter l'ancien code jusqu'au prochain lancement : on ne la recharge JAMAIS
// automatiquement (la saisie en cours serait perdue). À la place, sw.js prévient la page
// (message SW_ACTIVATED) ; si sa version diffère de celle exécutée, la page Réglages affiche
// « nouvelle version prête » (+ un point sur son icône) et un bouton pour relancer quand on veut.
function isUpdateReady() {
  return !!(runningVersion && activeVersion && activeVersion !== runningVersion);
}

function renderUpdateStatus() {
  const ready = isUpdateReady();
  const versionEl = document.getElementById('update-version');
  if (versionEl) versionEl.textContent = runningVersion ? `Version ${runningVersion}` : 'Version …';
  const banner = document.getElementById('update-banner');
  if (banner) banner.hidden = true; // 1.8.19 : plus de bandeau « La version … est prête » ; le statut porte la version
  // 1.8.17 : quand une version est prête, « Vérifier » devient « Installer » (jaune) et relance l'app
  const checkBtn = document.querySelector('.update-check');
  if (checkBtn) {
    checkBtn.classList.toggle('install', ready);
    checkBtn.textContent = ready ? 'Installer' : 'Vérifier';
    checkBtn.onclick = ready ? openUpdateNews : checkForUpdate; // 1.8.125 : d'abord les nouveautés
  }
  const bannerText = document.getElementById('update-banner-text');
  if (bannerText && ready) bannerText.textContent = `La version ${activeVersion} est prête. Touche « Installer » pour l'utiliser.`;
  const statusEl = document.getElementById('update-status');
  if (statusEl && ready) statusEl.textContent = `Mise à jour téléchargée : version ${activeVersion}`; // 1.8.19
  // 1.8.95 : la pastille est sur l'onglet Réglages, là où se trouve l'avis
  const nav = document.getElementById('nav-reglages');
  if (nav) {
    nav.classList.toggle('has-update', ready);
    nav.setAttribute('aria-label', ready ? 'Réglages, mise à jour disponible' : 'Réglages');
  }
  scheduleUpdateNews();
}

function setUpdateStatusText(text) {
  const statusEl = document.getElementById('update-status');
  if (statusEl && !isUpdateReady()) statusEl.textContent = text;
}

function onServiceWorkerMessage(event) {
  const d = event.data;
  if (!d || d.type !== 'SW_ACTIVATED' || typeof d.version !== 'string') return;
  activeVersion = d.version;
  refreshUpdateState().then(renderUpdateStatus);
}

// ── 1.8.125 (co-auteur : Claude) : nouveautés et accord de l'usager ──────────
// sw.js garde la version acceptée tant que l'usager n'a pas touché « Installer maintenant ». La fenêtre
// « Nouvelle version » liste les nouveautés (nouveautes.json de la nouvelle version, phrases simples) ;
// elle s'ouvre d'elle-même une seule fois par version, jamais pendant une séance ni au premier lancement ;
// après « Plus tard », seuls la pastille de Réglages et son bouton « Installer » la rouvrent.
const UPDATE_SEEN_KEY = 'h49_maj_vue';
let updateState = null;        // réponse ETAT_MAJ du service worker
let updateNewsTimer = null;
let updateNewsOpen = false;

function swAsk(type, timeout = 2500) {
  const sw = typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.controller;
  if (!sw) return Promise.resolve(null);
  return new Promise(res => {
    const ch = new MessageChannel();
    const t = setTimeout(() => res(null), timeout);   // service worker d'avant la 1.8.125 : pas de réponse
    ch.port1.onmessage = e => { clearTimeout(t); res(e.data); };
    try { sw.postMessage({ type }, [ch.port2]); } catch (e) { clearTimeout(t); res(null); }
  });
}
async function refreshUpdateState() {
  const e = await swAsk('ETAT_MAJ');
  if (e && typeof e.version === 'string') { updateState = e; activeVersion = e.version; }
  return e;
}
function compareVersions(a, b) {
  const x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number);
  for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
  return 0;
}
// Phrases des versions après « de » jusqu'à « a » (comprise), dans l'ordre, sans doublon
// 1.8.138 : en anglais, les phrases viennent de la partie « en » de nouveautes.json (à partir de la version
// qui apporte l'anglais ; les anciennes ne sont pas traduites)
function newsBetween(all, de, a) {
  const map = getLang() === 'en' ? (all || {}).en : all;
  const out = [];
  Object.keys(map || {}).filter(v => compareVersions(v, de) > 0 && compareVersions(v, a) <= 0)
    .sort(compareVersions).forEach(v => (Array.isArray(map[v]) ? map[v] : []).forEach(t => { if (t && !out.includes(t)) out.push(t); }));
  return out.length ? out : ['Petites corrections et améliorations.'];
}
function updateNewsBlocked() {
  const b = document.body;
  return updateNewsOpen || demOuvert() || (typeof seanceInProgress === 'function' && seanceInProgress())
    || b.classList.contains('onboarding') || b.classList.contains('intro')
    || !!document.querySelector('.sheet-overlay.open, .fiche-overlay.open');
}
function scheduleUpdateNews() {
  clearTimeout(updateNewsTimer);
  updateNewsTimer = setTimeout(maybeShowUpdateNews, 1200);
}
function maybeShowUpdateNews() {
  // 1.8.203 (co-auteur : Claude) : jamais pendant une sauvegarde ; on revient voir un peu plus tard
  if (typeof saveInProgress === 'function' && saveInProgress()) return scheduleUpdateNews();
  if (!runningVersion || !updateState || updateNewsBlocked()) return;
  // Installée d'office (téléphone qui venait d'une version d'avant la 1.8.125) : on montre ce qui a changé, une fois
  if (updateState.depuis && updateState.version === runningVersion && compareVersions(updateState.depuis, runningVersion) < 0) {
    return showInstalledNews(updateState.depuis);
  }
  if (!isUpdateReady()) return;
  let seen = null;
  try { seen = localStorage.getItem(UPDATE_SEEN_KEY); } catch (e) {}
  if (seen === activeVersion) return;                  // déjà proposée : seulement depuis Réglages
  try { localStorage.setItem(UPDATE_SEEN_KEY, activeVersion); } catch (e) {}
  openUpdateNews();
}
async function openUpdateNews() {
  if (updateNewsOpen) return;
  updateNewsOpen = true;
  try {
    if (!updateState || updateState.version !== activeVersion) await refreshUpdateState();
    if (!updateState) return applyUpdate();             // service worker d'avant la 1.8.125 : installation directe
    const list = newsBetween(updateState && updateState.nouveautes, runningVersion, activeVersion);
    const ok = await askSheet({
      tone: 'info', title: 'Nouvelle version',
      text: `La version ${activeVersion} est prête. Voici ce qui change\u00a0:`,
      list, ok: 'Installer maintenant', cancel: 'Plus tard', note: 'Plus tard, tu la trouveras dans Réglages.',
    });
    if (ok) return applyUpdate();
  } finally { updateNewsOpen = false; }
}
async function showInstalledNews(depuis) {
  updateNewsOpen = true;
  try {
    await swAsk('DEPUIS_VU');                           // une seule fois, même si la fenêtre est fermée sans OK
    if (updateState) updateState.depuis = null;
    await askSheet({
      tone: 'info', title: 'Nouvelle version installée',
      text: `L'app est passée de la version ${depuis} à la ${runningVersion}. Voici ce qui change\u00a0:`,
      list: newsBetween(updateState && updateState.nouveautes, depuis, runningVersion), ok: 'OK',
    });
  } finally { updateNewsOpen = false; }
}

// Bouton « Vérifier » : cherche une nouvelle version maintenant
async function checkForUpdate() {
  if (!('serviceWorker' in navigator)) {
    setUpdateStatusText('Mises à jour automatiques indisponibles sur ce navigateur.');
    return;
  }
  setUpdateStatusText('Vérification…');
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) { setUpdateStatusText('Mode hors-ligne pas encore installé : relancez l\'application.'); return; }
    lastUpdateCheck = Date.now();
    await reg.update();
    if (reg.installing || reg.waiting) {
      setUpdateStatusText('Téléchargement de la mise à jour…'); // SW_ACTIVATED suivra
    } else {
      const t = new Date().toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit' });
      setUpdateStatusText(`À jour · vérifié à ${t}`);
    }
  } catch (e) {
    const errorMsg = e.message ? e.message : (e.name ? e.name : 'erreur inconnue');
    console.error('checkForUpdate error:', e);
    setUpdateStatusText('Vérification impossible : ' + errorMsg);
  }
}

// « Installer maintenant » : la saisie en cours est d'abord enregistrée dans le brouillon ; le service worker
// passe sur la nouvelle version (1.8.125 : ACCEPTER), puis la page se recharge
async function applyUpdate() {
  try { saveDraft(); saveWeightDraft(); } catch (e) {}
  if (updateState) await swAsk('ACCEPTER', 4000);
  location.reload();
}

// Vérification silencieuse quand l'application revient au premier plan (au plus toutes les 30 min)
function initUpdateIndicator() {
  renderUpdateStatus();
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.addEventListener('message', onServiceWorkerMessage);
  // 1.8.125 : la nouvelle version peut attendre depuis un lancement précédent ; on demande où on en est
  refreshUpdateState().then(e => { if (e) renderUpdateStatus(); });
  navigator.serviceWorker.addEventListener('controllerchange', () => refreshUpdateState().then(e => { if (e) renderUpdateStatus(); }));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) scheduleUpdateNews();
    if (document.hidden || Date.now() - lastUpdateCheck < UPDATE_CHECK_MIN_INTERVAL_MS) return;
    lastUpdateCheck = Date.now();
    navigator.serviceWorker.getRegistration().then(reg => reg && reg.update()).catch(() => {});
  });
}
