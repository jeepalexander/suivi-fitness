// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Sauvegarde, import et réinitialisation (ancienne section 15 de app.js) — sorti de app.js tel quel en 1.8.90 (co-auteur : Claude), aucun changement de fonctionnement.
// Chargé juste après app.js (index.html) ; fonctions et variables globales, comme dans app.js.

// ============================================================
// 15. SAUVEGARDE, IMPORT ET RÉINITIALISATION
// ============================================================
// 1.7.60 (co-auteur : Claude) : sur Chrome Android, le partage de fichiers n'accepte pas les .json
// (canShare répond non) : la sauvegarde part en téléchargement, sans aucun signe à l'écran. On le dit
// maintenant par un message ; un partage refusé ou impossible retombe aussi sur le téléchargement.
// 1.7.61 : même nom que les sauvegardes du Drive (fitness-backup-AAAA-MM-JJ-HH-MM-SS.json)
function backupFileName() { return driveBackupFileName(); }

// 1.7.61 (co-auteur : Claude) : « Sauvegarder » demande où enregistrer. Sur Google Drive : une nouvelle version
// tout de suite, même sans changement ; sur ce téléphone : le fichier, au même nom que sur le Drive.
let backupSave = null; // { sel: 'drive' | 'file' }
function backupSaveRow(key, title, sub, drive) {
  const on = backupSave.sel === key;
  const ico = drive ? CLOUD_SVG : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
  return `
    <button type="button" role="radio" aria-checked="${on}" class="restore-item backup-item${on ? ' on' : ''}${drive ? ' drive' : ' file'}" data-k="${key}" data-onclick="pickBackupSave('${key}')">
      <span class="mem-ico${drive ? '' : ' grid'}">${ico}</span>
      <span class="restore-text"><span class="restore-name"><b>${escapeHtml(title)}</b></span><span class="restore-when">${escapeHtml(sub)}</span></span>
      <span class="restore-box round">${on ? CHECK_SVG : ''}</span>
    </button>`;
}
function renderBackupSaveSheet() {
  if (!backupSave) return;
  const wanted = isDriveWanted(), token = !!getDriveToken();
  const rows = [];
  if (token || wanted) rows.push(backupSaveRow('drive', 'Sur Google Drive', driveHidden() ? 'Nouvelle version maintenant, dans l’espace réservé à l’application' : `Nouvelle version maintenant, dans « ${DRIVE_FOLDER_NAME} »`, true));
  rows.push(backupSaveRow('file', 'Sur ce téléphone', 'Fichier dans le dossier Téléchargements', false));
  const connect = (token || wanted) ? '' : `<p class="sheet-text small">Pour sauvegarder aussi sur ton Drive : <button type="button" class="link-btn" data-onclick="connectDriveFromSave()">Se connecter à Google Drive</button></p>`;
  const go = backupSave.sel === 'drive' ? 'Sauvegarder sur le Drive' : 'Sauvegarder le fichier';
  openSheet(`
    <h2 class="sheet-title">Sauvegarder</h2>
    <p class="sheet-text">Choisis où enregistrer toutes tes données : séances, programmes et pesées.</p>
    <div class="backup-scroll"><div class="restore-list" role="radiogroup" aria-label="Où sauvegarder">${rows.join('')}</div>${connect}</div>
    <div class="sheet-actions"><button type="button" class="btn" id="backup-save-go" data-onclick="confirmBackupSave()">${go}</button><button type="button" class="btn btn-secondary" data-onclick="closeSheet()">Annuler</button></div>`,
    { update: true, onClose: () => { backupSave = null; } });
}
function openBackupSave() {
  loadGoogleIdentity(); // 1.7.65 : préchargé pour une éventuelle reconnexion
  backupSave = { sel: (getDriveToken() || isDriveWanted()) ? 'drive' : 'file' };
  renderBackupSaveSheet();
}
function pickBackupSave(k) { if (!backupSave) return; backupSave.sel = k; renderBackupSaveSheet(); }
function confirmBackupSave() {
  if (!backupSave) return;
  const sel = backupSave.sel;
  backupSave = null;
  closeSheet();
  if (sel === 'drive') saveBackupToDriveNow(); else exportData();
}
// 1.7.62 : accès expiré dans l'application installée → reconnexion forcée, comme à l'enregistrement d'une séance ;
// la nouvelle version part au retour de Google (demande gardée 10 min dans DRIVE_FORCE_PENDING_KEY).
const DRIVE_FORCE_PENDING_KEY = 'h49_drive_force_pending';
function consumeDriveForcePending() {
  let t = 0;
  try { t = Number(localStorage.getItem(DRIVE_FORCE_PENDING_KEY) || 0); localStorage.removeItem(DRIVE_FORCE_PENDING_KEY); } catch (e) { return false; }
  return t > 0 && Date.now() - t < 600000;
}
// 1.8.23 : onglet où l'on revient après la connexion Google (lu sans consommer les demandes en attente)
function driveReturnTab(driveReturn) {
  try {
    if (getDriveToken()) {
      const t = Number(localStorage.getItem(DRIVE_FORCE_PENDING_KEY) || 0);
      if (t > 0 && Date.now() - t < 600000) return 'historique';
      if (peekHistorySaveMark()) return 'historique'; // 1.8.50 : reconnexion partie de la fin d'une séance
      if (driveReturn === 'ok' && typeof PROGRAM_RESTORE_PENDING_KEY !== 'undefined' && localStorage.getItem(PROGRAM_RESTORE_PENDING_KEY) === '1') return 'programme';
    }
  } catch (e) { /* ignoré */ }
  return 'reglages';
}
// Au démarrage ou au retour dans l'application : la sauvegarde demandée avant la reconnexion, sinon l'envoi habituel
function peekHistorySaveMark() {
  try {
    const m = JSON.parse(localStorage.getItem(HIST_SAVE_MARK_KEY) || 'null');
    return m && Date.now() - m.t < 600000 ? m : null;
  } catch (e) { return null; }
}
function driveSyncOnReturn() {
  if (getDriveToken() && consumeDriveForcePending()) { saveBackupToDriveNow(); return true; }
  const mark = getDriveToken() && peekHistorySaveMark(); // 1.8.50 : la séance finie avant la reconnexion part maintenant
  if (mark) {
    try { localStorage.removeItem(HIST_SAVE_MARK_KEY); } catch (e) { /* ignoré */ }
    trackHistorySave(mark.id, () => backupToDrive({ autoReconnect: false }));
    return true;
  }
  syncDriveBackup();
  return false;
}
async function saveBackupToDriveNow() {
  if (!getDriveToken()) {
    // Accès expiré : renouvellement silencieux quand Google le permet (navigateur)
    let renewed = false;
    try { renewed = await renewDriveToken(); } catch (e) { renewed = false; }
    if ((!renewed || !getDriveToken()) && isInstalledApp() && isDriveWanted()) {
      // Application installée : on se reconnecte tout de suite ; la sauvegarde part au retour
      try { localStorage.setItem(DRIVE_FORCE_PENDING_KEY, String(Date.now())); } catch (e) { /* ignoré */ }
      showToast('Connexion Google expirée : reconnexion en cours. La sauvegarde partira sur le Drive au retour dans l’application.', 6000);
      setTimeout(connectDriveByRedirect, DRIVE_CONNECT_DELAY_MS);
      return;
    }
    if (!renewed || !getDriveToken()) {
      showToast('Connexion Google expirée : rien n’a été envoyé. Touche «\u00a0Reconnecter maintenant\u00a0» dans Réglages, puis recommence.', 8000);
      updateDriveUI();
      return;
    }
  }
  showToast('Envoi de la sauvegarde sur Google Drive…', 4000);
  const r = await syncDriveBackup({ force: true });
  updateDriveUI();
  if (r && r.ok) showToast(`Sauvegarde envoyée sur Google Drive : «\u00a0${driveLastWrittenName || driveBackupFileName()}\u00a0»` + (driveHidden() ? '.' : `, dans le dossier «\u00a0${DRIVE_FOLDER_NAME}\u00a0».`), 8000);
  else if (r && r.reason === 'conflict') showToast('Rien n’a été envoyé : la sauvegarde du Drive contient des séances absentes de ce téléphone. Voir Réglages › Google Drive.', 9000);
  else if (r && r.reason === 'busy') showToast('Une sauvegarde est déjà en cours d’envoi : elle part dans un instant.', 6000);
  else if (r && (r.reason === 'token' || r.reason === 'no-token')) showToast('Connexion Google expirée : rien n’a été envoyé. Touche «\u00a0Reconnecter maintenant\u00a0» dans Réglages, puis recommence.', 8000);
  else showToast('Envoi sur Google Drive impossible pour le moment. Vérifie la connexion et recommence.', 8000);
}

function downloadBackupFile(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  showToast(`Sauvegarde téléchargée : «\u00a0${name}\u00a0», dans le dossier Téléchargements du téléphone.\nPour la remettre : Historique › Restaurer › Choisir un fichier…`, 8000);
}

async function exportData() {
  const dataStr = JSON.stringify(state, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const name = backupFileName();
  const file = new File([blob], name, { type: 'application/json' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: 'Sauvegarde Mon Carnet de Salle',
        text: 'Sauvegarde du ' + new Date().toLocaleDateString(uiLocale()) + '.',
        files: [file],
      });
      markBackup('file');
      return;
    } catch (error) {
      if (error && error.name === 'AbortError') return; // partage fermé par l'usager
      console.log('Partage impossible, téléchargement à la place', error);
    }
  }
  downloadBackupFile(blob, name);
  markBackup('file');
}

// 1.8.211 (co-auteur : Claude, à sa demande) : restauration sûre. Les données en place sont d'abord copiées dans la
// mémoire de l'appareil ; la sauvegarde est convertie et vérifiée, puis écrite et relue ; seulement si tout est bon
// elle remplace les anciennes et la copie temporaire est effacée. Au moindre échec, l'appareil reste tel quel.
const RESTORE_SPARE_KEY = 'h49_state_avant_restauration';

// Vérifie qu'un état converti est utilisable : renvoie '' si oui, sinon la raison (pour la console)
function restoredStateProblem(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return 'pas un objet';
  if (!Array.isArray(s.history)) return 'historique absent';
  if (!Array.isArray(s.programs)) return 'programmes absents';
  if (!Array.isArray(s.weights)) return 'pesées absentes';
  const bad = s.history.find(h => !h || typeof h !== 'object' || typeof h.date !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(h.date) || !Array.isArray(h.exercises));
  if (bad) return 'séance illisible';
  if (s.programs.some(p => !p || typeof p !== 'object' || !Array.isArray(p.sessions))) return 'programme illisible';
  return '';
}

// Renvoie une promesse : true si les données ont été remplacées (restoreDriveBackup en dépend)
function importData(event) {
  const file = event.target.files[0];
  if (!file) return Promise.resolve(false);
  if (typeof dataLockedBy !== 'undefined' && dataLockedBy) { event.target.value = ''; showDataLocked(); return Promise.resolve(false); }
  return new Promise(resolve => {
  let done = false;
  const reader = new FileReader();
  reader.onerror = () => { appAlert('Fichier illisible', 'Erreur lors de la lecture du fichier de sauvegarde.', 'warn'); resolve(false); };
  reader.onload = function(e) {
    const previous = state;
    let previousText = null;
    let replaced = false;
    try {
      const importedState = JSON.parse(e.target.result);
      if (!importedState || !Array.isArray(importedState.history)) {
        appAlert('Fichier invalide', 'Ce fichier de sauvegarde a une structure incorrecte.', 'warn');
        return;
      }
      // Sauvegarde faite par une version plus récente : cette version la lirait mal
      if (typeof isNewerDataVersion === 'function' && isNewerDataVersion(importedState.writtenBy)) {
        appAlert('Sauvegarde plus récente', "Cette sauvegarde vient d'une version plus récente de l'app : mets l'app à jour pour la restaurer. Rien n'a été modifié.", 'warn');
        return;
      }
      // 1. Copie des données en place dans la mémoire de l'appareil (en plus de la copie en mémoire vive)
      previousText = JSON.stringify(previous);
      try { localStorage.setItem(RESTORE_SPARE_KEY, previousText); } catch (err) { /* place pleine : la copie en mémoire vive suffit */ }
      // 2. Conversion (ancienne sauvegarde sans programmes : migration « Hypertrophie » comme au premier lancement)
      const mig = migrateState(importedState);
      if (mig.error) { appAlert('Import impossible', "La sauvegarde importée ne peut pas être convertie au format des programmes : rien n'a été modifié.", 'warn'); return; }
      // 3. Vérification avant de toucher aux données en place
      const problem = restoredStateProblem(mig.state);
      if (problem) {
        console.warn('Restauration refusée :', problem);
        appAlert('Fichier invalide', 'Ce fichier de sauvegarde a une structure incorrecte.', 'warn');
        return;
      }
      state = mig.state;
      replaced = true;
      normalizePrograms();
      // 4. Écriture puis relecture : la sauvegarde doit être bien gardée sur l'appareil
      state.history.sort((a, b) => new Date(a.date) - new Date(b.date));
      writeLocalState(state);
      const back = JSON.parse(localStorage.getItem('h49_state') || 'null');
      if (!back || !Array.isArray(back.history) || back.history.length !== state.history.length) throw new Error('relecture différente');
      // 5. Tout est bon : l'ancienne copie temporaire est effacée
      try { localStorage.removeItem(RESTORE_SPARE_KEY); } catch (err) { /* ignoré */ }
      programDraft = null; programView = 'home';
      clearEditState();
      clearDraft();
      discardWeightInput();
      scheduleDriveSync();
      populateExerciseSelect();
      initWorkoutForm();
      renderHistory();
      renderCharts();
      renderProgramOverview();
      done = true;
      appAlert('Sauvegarde importée', 'Tes données ont été restaurées.');
    } catch (err) {
      if (replaced) {
        // Échec après le remplacement : on remet les données d'avant, sur l'appareil et à l'écran
        state = previous;
        try { if (previousText != null) localStorage.setItem('h49_state', previousText); } catch (err2) { /* déjà en place si l'écriture a échoué */ }
        try { normalizePrograms(); } catch (err2) { /* ignoré */ }
        try { localStorage.removeItem(RESTORE_SPARE_KEY); } catch (err2) { /* ignoré */ }
        console.error('Restauration annulée', err);
        if (err && err.name === 'VersionPlusRecente') { showDataLocked(); return; }
        appAlert('Restauration impossible', "La sauvegarde n'a pas pu être gardée sur cet appareil (place pleine ou stockage bloqué) : tes données d'avant sont toujours là.", 'warn');
        return;
      }
      appAlert('Fichier illisible', 'Erreur lors de la lecture du fichier de sauvegarde.', 'warn');
    } finally {
      event.target.value = '';
      try { localStorage.removeItem(RESTORE_SPARE_KEY); } catch (err) { /* ignoré */ }
      resolve(done);
    }
  };
  reader.readAsText(file);
  });
}

async function resetData() {
  const confirm1 = await askSheet({ tone: 'danger', danger: true, title: 'Réinitialiser les données ?',
    text: "Tes séances, pesées et programmes seront remplacés par les données d'origine.", ok: 'Réinitialiser', cancel: 'Annuler' });
  if (confirm1) {
    fetch('data.json').then(res => res.json()).then(defaultData => {
      state = migrateState(defaultData).state;
      normalizePrograms();
      programDraft = null; programView = 'home';
      forceWelcomeWallpaper();   // 1.8.73
      clearEditState();
      clearDraft();
      discardWeightInput();
      saveState();
      populateExerciseSelect();
      initWorkoutForm();
      renderHistory();
      renderCharts();
      renderProgramOverview();
      appAlert('Données réinitialisées', "Les données d'origine ont été rechargées.");
    }).catch(() => {
      appAlert('Réinitialisation impossible', 'Erreur lors de la réinitialisation.', 'warn');
    });
  }
}

// ============================================================
// DERNIÈRE SAUVEGARDE, RAPPEL, MODIFICATIONS NON GARDÉES, DONNÉES MISES DE CÔTÉ (1.8.193, co-auteur : Claude)
// Écrans validés par elle le 9 déc. (prototypes « Proto 1 à 3 ») : ligne « Dernière sauvegarde » sous les boutons de
// l'Historique, message après 10 séances sans sauvegarde, volet « Dernières modifications non gardées », volet
// « Retrouver tes anciennes données ? ». Rien n'est envoyé nulle part : tout reste sur l'appareil.
// ============================================================
const LAST_BACKUP_KEY = 'h49_last_backup';          // { t: ms, n: nombre de séances alors, w: 'file' | 'drive' }
const REMINDER_SEEN_KEY = 'h49_rappel_sauvegarde';   // dernier affichage du rappel (ms), au plus un tous les 3 jours
const REMINDER_AFTER = 10;                           // séances sans sauvegarde avant le rappel
const REMINDER_EVERY_MS = 3 * 86400000;
const SPARE_STATE_KEY = 'h49_state_corrompu';        // état illisible mis de côté au démarrage (app.js)
const SPARE_ASKED_KEY = 'h49_corrompu_vu';           // jour du dernier volet « Retrouver tes anciennes données ? »

function getLastBackup() {
  try { const o = JSON.parse(localStorage.getItem(LAST_BACKUP_KEY) || 'null'); return o && typeof o.t === 'number' ? o : null; } catch (e) { return null; }
}
// where : 'file' (fichier sur le téléphone, partage compris) ou 'drive'
function markBackup(where) {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, JSON.stringify({ t: Date.now(), n: state && state.history ? state.history.length : 0, w: where === 'drive' ? 'drive' : 'file' }));
  } catch (e) { /* ignoré : la ligne « Dernière sauvegarde » sera seulement moins à jour */ }
  renderBackupLast();
}
function sessionsSinceBackup() {
  const n = state && state.history ? state.history.length : 0;
  const b = getLastBackup();
  return Math.max(0, n - (b ? b.n : 0));
}

// « aujourd'hui », « hier », « il y a 9 jours », « il y a 3 mois »
function backupAgoText(t, now) {
  const days = Math.max(0, Math.floor(((now || Date.now()) - t) / 86400000));
  if (days === 0) return "aujourd'hui";
  if (days === 1) return 'hier';
  if (days < 60) return 'il y a ' + days + ' jours';
  return 'il y a ' + Math.floor(days / 30) + ' mois';
}
function backupLastLine() {
  const b = getLastBackup();
  if (!b) return 'Aucune sauvegarde pour l’instant.';
  return 'Dernière sauvegarde : ' + backupAgoText(b.t) + ', sur ' + (b.w === 'drive' ? 'Google Drive' : 'ce téléphone') + '.';
}
function renderBackupLast() {
  const el = document.getElementById('backup-last');
  if (!el) return;
  const nb = state && state.history ? state.history.length : 0;
  el.hidden = nb === 0 && !getLastBackup(); // rien à sauvegarder : pas de ligne
  el.textContent = translateText(backupLastLine());
}

// Ouverture de l'Historique : la ligne, et le rappel s'il y a REMINDER_AFTER séances ou plus sans sauvegarde
function showBackupInfo() {
  renderBackupLast();
  const n = sessionsSinceBackup();
  if (n < REMINDER_AFTER) return;
  let seen = 0;
  try { seen = Number(localStorage.getItem(REMINDER_SEEN_KEY)) || 0; } catch (e) { /* ignoré */ }
  if (Date.now() - seen < REMINDER_EVERY_MS) return;
  try { localStorage.setItem(REMINDER_SEEN_KEY, String(Date.now())); } catch (e) { /* ignoré */ }
  showToast(translateText(n + ' séances sans sauvegarde. Touche « Sauvegarder » pour garder une copie.'), 8000);
}

// Un volet qui s'ouvre fait disparaître le rappel (il passerait devant les boutons du volet)
function dismissBackupReminder() {
  const t = document.getElementById('toast');
  if (t && t.classList.contains('show') && /sans sauvegarde\. Touche|without a backup\. Tap/.test(t.textContent)) t.classList.remove('show');
}

// Écriture refusée par le stockage de l'appareil (événement de saveState, app.js) : un seul volet par période d'échec
let writeFailAskedFor = null;
document.addEventListener('stockage-echec', () => {
  const since = typeof localWrite !== 'undefined' ? localWrite.failedSince : null;
  if (since && writeFailAskedFor === since) return;
  writeFailAskedFor = since;
  askSheet({ tone: 'warn', title: 'Dernières modifications non gardées',
    text: "Cet appareil n'a pas pu garder tes dernières modifications (place pleine ou stockage bloqué).\n\nFais une sauvegarde maintenant pour ne rien perdre.",
    ok: 'Sauvegarder', cancel: 'Plus tard' }).then(ok => { if (ok) openBackupSave(); });
});

// Réparation d'un JSON coupé (écriture interrompue) : on cherche le plus long début qui devient valide une fois
// refermé, ce qui garde toutes les séances entières et perd au plus la dernière, incomplète.
function salvageJson(text) {
  if (typeof text !== 'string' || !text) return null;
  const stack = []; const cuts = []; let inStr = false, esc = false;
  const closers = () => stack.map(c => (c === '{' ? '}' : ']')).reverse().join('');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{' || c === '[') stack.push(c);
    else if (c === '}' || c === ']') { stack.pop(); cuts.push([i + 1, closers()]); }
    else if (c === ',') cuts.push([i, closers()]);
    if (cuts.length > 2000) cuts.splice(0, 1000);
  }
  for (let k = cuts.length - 1, tries = 0; k >= 0 && tries < 400; k--, tries++) {
    try {
      const o = JSON.parse(text.slice(0, cuts[k][0]) + cuts[k][1]);
      if (o && typeof o === 'object' && Array.isArray(o.history)) return o;
    } catch (e) { /* coupure suivante */ }
  }
  return null;
}

// Au démarrage : un état illisible mis de côté et réparable est proposé, au plus une fois par jour
async function offerStateRecovery() {
  let raw = null;
  try { raw = localStorage.getItem(SPARE_STATE_KEY); } catch (e) { return; }
  if (!raw) return;
  const day = localDateKey(new Date());
  let asked = null;
  try { asked = localStorage.getItem(SPARE_ASKED_KEY); } catch (e) { /* ignoré */ }
  if (asked === day) return;
  if (document.querySelector('#ask-overlay.open, #sheet-overlay.open, #fiche-overlay.open')) return;
  const rec = salvageJson(raw);
  const here = state && state.history ? state.history.length : 0;
  if (!rec || rec.history.length === 0 || rec.history.length <= here) return; // rien de plus à retrouver : la copie reste en place
  try { localStorage.setItem(SPARE_ASKED_KEY, day); } catch (e) { /* ignoré */ }
  const ok = await askSheet({ tone: 'cloud', danger: true, title: 'Retrouver tes anciennes données ?',
    text: "Des données qui n'ont pas pu être lues au dernier lancement ont été mises de côté sur cet appareil.\n\nLes restaurer remplace les données actuelles.",
    ok: 'Restaurer', cancel: 'Plus tard' });
  if (!ok) return;
  const file = new File([JSON.stringify(rec)], 'donnees-retrouvees.json', { type: 'application/json' });
  if (await window.importData({ target: { files: [file], value: '' } }) !== true) return; // 1.8.211 : copie gardée si échec
  try { localStorage.removeItem(SPARE_STATE_KEY); } catch (e) { /* ignoré */ }
}

// 1.8.211 : appelé par le bouton du volet « Sauvegarder » (CSP stricte)
function connectDriveFromSave() { closeSheet(); backupSave = null; connectGoogleDrive(); }
