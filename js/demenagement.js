// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// ============================================================
// DÉMÉNAGEMENT VERS app.moncarnetdesalle.fr (1.8.280, co-auteur : Claude)
// ============================================================
// Le carnet est rangé dans le téléphone sous l'adresse de l'app : la nouvelle adresse ne peut pas le lire.
// Maquette validée par elle le 22 déc. 2026 (5 écrans) :
//   1 et 2. ancienne adresse, à chaque ouverture : « L'application change d'adresse » (jamais pendant une séance).
//      Android, ordinateur : « Déménager mon carnet » ouvre la nouvelle adresse avec le carnet compressé après le « # » du
//      lien (cette partie n'est jamais envoyée à un serveur). iPhone : par le fichier de sauvegarde, car l'app installée
//      ne partage pas sa mémoire avec Safari ;
//   3. nouvelle adresse : « Ton carnet est arrivé » ;
//   4. retour dans l'ancienne app : « Ton carnet est bien arrivé ? » ; tant que la réponse n'est pas oui, le message revient ;
//   5. ensuite : « Ton carnet est dans la nouvelle app ».
// Rien n'est jamais effacé à l'ancienne adresse. À la nouvelle, un carnet déjà présent n'est remplacé que si tout ce
// qu'il contient se trouve aussi, à l'identique, dans celui qui arrive.

// 'non' : message masqué ; 'test' : dans la version de test seulement ; 'oui' : partout (quand elle l'aura décidé)
const DEMENAGEMENT = 'oui';
// Date limite (maquette validée le 27 déc. 2026) : à partir de ce jour, l'ancienne adresse n'ouvre plus que les écrans de
// déménagement. Rien n'est effacé : on peut toujours déménager après.
const DEM_LIMITE = new Date(2027, 0, 9);
const DEM_ANCIEN_HOTE = 'jeepalexander.github.io';
const DEM_NOUVELLE = 'https://app.moncarnetdesalle.fr/';
const DEM_ETAT_KEY = 'h49_demenagement';          // ancienne adresse : 'parti' (à confirmer) ou 'fait'
const DEM_ARRIVE_KEY = 'h49_carnet_arrive';       // nouvelle adresse (session) : écran 3 à montrer
const DEM_DRIVE_KEY = 'h49_carnet_drive';        // nouvelle adresse : Google Drive était utilisé avant le départ
const DEM_VU_KEY = 'h49_dem_vu';                 // jour du dernier écran plein montré (une fois par jour au retour dans l'app)
const DEM_LIEN_MAX = 1500000;                     // au-delà, un lien n'est plus sûr : on passe par le fichier
const DEM_TEXTE_MAX = 20 * 1024 * 1024;
// Réglages du téléphone qui suivent le carnet, avec les seules valeurs acceptées à l'arrivée
const DEM_REGLAGES = {
  h49_user_name: /^[^<>\u0000-\u001f]{1,30}$/, h49_theme: /^(light|dark|auto)$/, h49_wallpaper: /^[a-z0-9]{1,20}$/, h49_lang: /^(fr|en)$/,
  h49_bonhomme: /^(on|off)$/, h49_silhouette: /^(homme|femme)$/, h49_wakelock: /^(on|off)$/, h49_montre: /^(on|off)$/, h49_hold_step: /^\d{1,3}$/, h49_plus_seen: /^1$/,
  h49_compteur: /^(on|off)$/, h49_compteur_mois: /^\d{4}-\d{2}\??$/, h49_compteur_test: /^1$/,   // 1.8.282 : pas compté deux fois
};
let demArriveeInstallee = false;                  // le carnet vient de l'app installée (vue intégrée, sans installation possible)

function demAncienneAdresse() { return location.hostname === DEM_ANCIEN_HOTE; }
function demActif() { return demAncienneAdresse() && (DEMENAGEMENT === 'oui' || (DEMENAGEMENT === 'test' && isTestVersion())); }
function demBloque() { return demActif() && Date.now() >= DEM_LIMITE.getTime(); }
// Après la date : remet l'écran de déménagement, sauf sur une séance ouverte ou la fenêtre de fin de séance
function demImposer() {
  if (!state || !demBloque() || dataLockedBy || demOuvert() || demEnSeance() || isOnboarding() || document.getElementById('finish-overlay')) return;
  if (demEtat() === 'fait') demEcranFait(); else if (demEtat() === 'parti') demEcranConfirmer(); else demEcranAnnonce();
}
function demAdresse() { return DEM_NOUVELLE + (isTestVersion() ? 'dev/' : ''); }
function demEtat() { try { return localStorage.getItem(DEM_ETAT_KEY) || ''; } catch (e) { return ''; } }
function demNoter(v) { try { localStorage.setItem(DEM_ETAT_KEY, v); } catch (e) { /* le message reviendra */ } demMaj(); }
// Jamais d'écran plein sur une séance, même ouverte sans chrono démarré
function demEnSeance() { return seanceInProgress() || editingOriginalId !== null || document.body.dataset.tab === 'seance'; }
function demAujourdhui() { return new Date().toDateString(); }
function demVuAujourdhui() { try { return localStorage.getItem(DEM_VU_KEY) === demAujourdhui(); } catch (e) { return true; } }

// --- Carnet dans le lien ---------------------------------------------------------------------------------------
function demParFichier() {
  return installIsIos() || typeof CompressionStream !== 'function';
}
async function demCompresser(texte) {
  const flux = new Blob([texte]).stream().pipeThrough(new CompressionStream('gzip'));
  const octets = new Uint8Array(await new Response(flux).arrayBuffer());
  let s = '';
  for (let i = 0; i < octets.length; i += 8192) s += String.fromCharCode(...octets.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function demDecompresser(code) {
  const octets = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const lecteur = new Blob([octets]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const morceaux = []; let total = 0;
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) break;
    total += value.length;
    if (total > DEM_TEXTE_MAX) { lecteur.cancel(); throw new Error('carnet trop gros'); }
    morceaux.push(value);
  }
  return new Blob(morceaux).text();
}
async function demLien() {
  const reglages = {};
  Object.keys(DEM_REGLAGES).forEach(k => { try { const v = localStorage.getItem(k); if (v !== null) reglages[k] = v; } catch (e) { /* facultatif */ } });
  const code = await demCompresser(JSON.stringify({ v: 1, installee: isInstalledApp(), drive: localStorage.getItem('h49_drive_wanted') === '1', reglages, carnet: state }));
  return demAdresse() + '#carnet=' + code;
}

// --- Arrivée à la nouvelle adresse -------------------------------------------------------------------------------
// Vrai si tout le contenu de « ici » se trouve, à l'identique, dans « arrive » (rien ne serait perdu en remplaçant)
function demContientTout(arrive, ici) {
  const seance = h => JSON.stringify([h.id, h.date, h.type, h.exercises]);
  const pesee = w => JSON.stringify([w.date, w.weight]);
  const programme = p => JSON.stringify(Object.assign({}, p, { nextKey: null }));
  const inclus = (cle, f) => {
    const la = new Set((arrive[cle] || []).map(f));
    return (ici[cle] || []).every(x => la.has(f(x)));
  };
  return inclus('history', seance) && inclus('weights', pesee) && inclus('programs', programme);
}

// Au tout début du démarrage. Renvoie true si la page se recharge avec le carnet arrivé (le démarrage s'arrête là).
async function demenagementArrivee() {
  if (demAncienneAdresse()) return false;
  const code = (location.hash.match(/^#carnet=([\w-]+)$/) || [])[1];
  if (!code) return false;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignoré */ }
  const refus = (titre, texte) => { setTimeout(() => appAlert(titre, texte, 'warn'), 900); return false; };
  try {
    const recu = JSON.parse(await demDecompresser(code));
    if (!recu || recu.v !== 1 || !recu.carnet) throw new Error('format inconnu');
    if (isNewerData(recu.carnet)) {
      return refus("Mets d'abord l'app à jour", "Ce carnet vient d'une version plus récente de l'app. Ferme cette page, rouvre-la, puis recommence depuis l'ancienne app. Rien n'a été modifié.");
    }
    const mig = migrateState(window.sanitizeImportedState(recu.carnet));
    const souci = mig.error ? 'conversion' : restoredStateProblem(mig.state);
    if (souci) throw new Error(souci);
    let ici = null;
    const avant = localStorage.getItem('h49_state');
    if (avant) { try { ici = JSON.parse(avant); } catch (e) { throw new Error('carnet illisible ici'); } }
    if (ici && !demContientTout(mig.state, ici)) {
      return refus('Un carnet existe déjà ici', "Il contient des données absentes de celui qui arrive : rien n'a été remplacé.\n\nSi tu veux quand même le remplacer, fais une sauvegarde dans l'ancienne app, puis restaure-la ici depuis l'Historique.");
    }
    const texte = JSON.stringify(mig.state);
    try {
      localStorage.setItem('h49_state', texte);
      if (localStorage.getItem('h49_state') !== texte) throw new Error('relecture différente');
    } catch (e) {
      if (avant) localStorage.setItem('h49_state', avant); else localStorage.removeItem('h49_state');
      throw e;
    }
    const reglages = recu.reglages || {};
    // un second passage ne change pas les réglages déjà choisis ici
    if (!ici || !(ici.history || []).length) {
      Object.keys(DEM_REGLAGES).forEach(k => {
        const v = reglages[k];
        if (typeof v === 'string' && DEM_REGLAGES[k].test(v)) { try { localStorage.setItem(k, v); } catch (e) { /* facultatif */ } }
      });
    }
    try { localStorage.setItem(INSTALL_SEEN_KEY, '1'); } catch (e) { /* facultatif */ }
    if (recu.drive === true) { try { localStorage.setItem(DEM_DRIVE_KEY, '1'); } catch (e) { /* facultatif */ } }
    sessionStorage.setItem(DEM_ARRIVE_KEY, recu.installee === true ? 'installee' : '1');
    location.reload();
    return true;
  } catch (e) {
    console.warn('Déménagement refusé :', e);
    return refus("Le carnet n'est pas arrivé", "Rien n'a été modifié, et ton carnet est toujours dans l'ancienne app. Recommence depuis l'ancienne app, ou passe par le fichier de sauvegarde.");
  }
}

// --- Écrans ------------------------------------------------------------------------------------------------------
function demL(fr, en) { return getLang() === 'en' ? en : fr; }
function demIcones(arrive) {
  const forme = installIsIos() ? 'iphone' : 'android';
  const coche = arrive ? '<i><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>' : '';
  return `<div class="dem-icones ${forme}${arrive ? ' arrive' : ''}" aria-hidden="true">
    <figure><span><img src="icons/demenagement-ancienne-${forme}.webp" alt=""></span><figcaption>${demL('Ancienne', 'Old')}</figcaption></figure>
    <svg viewBox="0 0 48 24"><path d="M3 12h40M34 4l9 8-9 8"/></svg>
    <figure><span><img src="icons/demenagement-nouvelle-${forme}.webp" alt="">${coche}</span><figcaption><b>${demL('Nouvelle', 'New')}</b></figcaption></figure>
  </div>`;
}
function demNombres() {
  const n = [[state.history.length, demL('séance', 'workout')], [getPrograms().length, demL('programme', 'program')], [state.weights.length, demL('pesée', 'weigh-in')]];
  return `<div class="dem-nombres">${n.map(([v, t]) => `<div><b>${v}</b>${t}${v > 1 ? 's' : ''}</div>`).join('')}</div>`;
}
function demEtapes(liste) { return `<ol>${liste.map(t => `<li><span>${t}</span></li>`).join('')}</ol>`; }
function demLienAdresse() { return `<a class="dem-adresse" href="${demAdresse()}" target="_blank" rel="noopener">${demAdresse().replace(/^https:\/\/|\/$/g, '')}</a>`; }

// Écran plein : { vert, sur, titre, corps, note, boutons: [[texte, action], …] } ; le premier bouton est le principal
function demOuvrir(o) {
  demFermer();
  if (demActif()) { try { localStorage.setItem(DEM_VU_KEY, demAujourdhui()); } catch (e) { /* facultatif */ } }
  const el = document.createElement('div');
  el.id = 'dem-ecran';
  el.lang = getLang();                            // textes déjà dans la bonne langue : pas de traduction automatique
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'dem-titre');
  el.innerHTML = `<div class="dem-haut${o.vert ? ' vert' : ''}">${demIcones(o.vert)}<p class="dem-sur">${o.sur}</p><h2 id="dem-titre" tabindex="-1">${o.titre}</h2></div>
    <div class="dem-corps">${o.corps}<p class="dem-note">${o.note}</p>
    ${o.boutons.map(([t], i) => `<button type="button" class="btn${i ? ' btn-secondary' : ''}">${t}</button>`).join('')}</div>`;
  el.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => o.boutons[i][1](b)));
  document.body.appendChild(el);
  el.querySelector('#dem-titre').focus({ preventScroll: true });
}
function demFermer() { const el = document.getElementById('dem-ecran'); if (el) el.remove(); }
function demOuvert() { return !!document.getElementById('dem-ecran'); }

// Écrans 1 (par le lien) et 2 (par le fichier)
function demEcranAnnonce(parFichier = demParFichier()) {
  const n = state.history.length;
  const verifier = demL(`Vérifie ton nombre de séances : <b>${n}</b>.`, `Check your number of workouts: <b>${n}</b>.`);
  const plusTard = [demL('Plus tard', 'Later'), demFermer];
  const ios = installIsIos();
  const bloque = demBloque();
  const intro = bloque
    ? demL('Depuis le 9 janvier, elle ne fonctionne plus à cette adresse. Emporte ton carnet pour continuer :', 'Since January 9, it no longer works at this address. Take your logbook with you to keep going:')
    : demL('Pour continuer à recevoir les mises à jour, emporte ton carnet à la nouvelle adresse :', 'To keep getting updates, take your logbook to the new address:');
  const limite = bloque ? '' : `<p class="dem-limite">${demL("À partir du 9 janvier, l'application ne fonctionnera plus à cette adresse.", 'From January 9, the app will no longer work at this address.')}</p>`;
  const sauver = async () => {
    const avant = JSON.stringify(getLastBackup());
    await exportData();
    if (JSON.stringify(getLastBackup()) !== avant) demNoter('parti');   // partage fermé sans rien garder : on ne note rien
  };
  demOuvrir({
    sur: demL('MESSAGE IMPORTANT', 'IMPORTANT MESSAGE'),
    titre: bloque ? demL("L'application a déménagé", 'The app has moved') : demL("L'application change d'adresse", 'The app is moving to a new address'),
    corps: `<p>${intro}</p>${demLienAdresse()}${limite}` + demEtapes(parFichier ? [
      ios ? demL('Touche <b>Sauvegarder mon carnet</b>, puis «&nbsp;Enregistrer dans Fichiers&nbsp;».', 'Tap <b>Back up my logbook</b>, then “Save to Files”.')
        : demL('Touche <b>Sauvegarder mon carnet</b> et garde le fichier sur ton téléphone.', 'Tap <b>Back up my logbook</b> and keep the file on your phone.'),
      ios ? demL("Ouvre la nouvelle adresse dans <b>Safari</b> et ajoute-la à ton écran d'accueil.", 'Open the new address in <b>Safari</b> and add it to your home screen.')
        : demL("Ouvre la nouvelle adresse et ajoute-la à ton écran d'accueil.", 'Open the new address and add it to your home screen.'),
      demL('Ouvre la nouvelle app par son icône, puis <b>Historique › Restaurer</b>.', 'Open the new app from its icon, then <b>History › Restore</b>.'), verifier,
    ] : [
      demL("Touche <b>Déménager mon carnet</b> : la nouvelle app s'ouvre avec tes séances.", 'Tap <b>Move my logbook</b>: the new app opens with your workouts.'), verifier,
      demL('Installe la nouvelle app, puis note tes séances seulement là-bas.', 'Install the new app, then log your workouts only there.'),
    ]),
    note: bloque ? demL("Rien n'est effacé : ton carnet est toujours sur ce téléphone.", 'Nothing is deleted: your logbook is still on this phone.')
      : demL("Rien n'est effacé ici : ton carnet actuel reste en place.", 'Nothing is deleted here: your current logbook stays in place.'),
    boutons: parFichier ? [[demL('Sauvegarder mon carnet', 'Back up my logbook'), sauver], ...(bloque ? [] : [plusTard])]
      : [[demL('Déménager mon carnet', 'Move my logbook'), demPartir], bloque ? [demL('Sauvegarder dans un fichier', 'Save to a file'), sauver] : plusTard],
  });
}
async function demPartir(bouton) {
  if (bouton) bouton.disabled = true;
  try {
    const lien = await demLien();
    if (lien.length > DEM_LIEN_MAX) throw new Error('lien trop long');
    demNoter('parti');
    navigateTo(lien);
    if (bouton) setTimeout(() => { bouton.disabled = false; }, 3000);
  } catch (e) {
    console.warn('Déménagement par le lien impossible, passage par le fichier', e);
    demEcranAnnonce(true);
  }
}
// Écran 4
function demEcranConfirmer() {
  demOuvrir({
    sur: demL('DÉMÉNAGEMENT', 'MOVING'), titre: demL('Ton carnet est bien arrivé&nbsp;?', 'Did your logbook arrive?'),
    corps: `<p>${demL('Regarde dans la nouvelle app. Tu dois y retrouver les mêmes nombres :', 'Look in the new app. You should find the same numbers there:')}</p>${demNombres()}
      <p>${demL("Tant que tu n'as pas répondu oui, ce message revient à chaque ouverture.", 'Until you answer yes, this message comes back every time you open the app.')}</p>`,
    note: demL("Rien n'est effacé ici : ton carnet actuel reste en place.", 'Nothing is deleted here: your current logbook stays in place.'),
    boutons: [[demL('Oui, tout y est', "Yes, it's all there"), () => { demNoter('fait'); demEcranFait(); }],
      [demL('Non, recommencer', 'No, start again'), () => demEcranAnnonce()], ...(demBloque() ? [] : [[demL('Plus tard', 'Later'), demFermer]])],
  });
}
// Écran 5
function demEcranFait() {
  demOuvrir({
    vert: true, sur: demL('CARNET DÉMÉNAGÉ', 'LOGBOOK MOVED'), titre: demL('Ton carnet est dans la nouvelle app', 'Your logbook is in the new app'),
    corps: `<p>${demL('Ne note plus tes séances ici : elles ne suivraient pas.', "Don't log your workouts here any more: they wouldn't follow.")}</p>${demLienAdresse()}
      <p>${demL("Ouvre la nouvelle app par son icône. Si tu ne l'as pas encore installée, le bouton ci-dessous t'y emmène.", "Open the new app from its icon. If you haven't installed it yet, the button below takes you there.")}</p>
      <p>${demL("Tu peux enlever l'ancienne icône de ton écran d'accueil, sans effacer les données du navigateur.", "You can remove the old icon from your home screen, without clearing your browser's data.")}</p>`,
    note: demL('Ton ancien carnet est toujours sur ce téléphone.', 'Your old logbook is still on this phone.'),
    boutons: [[demL('Ouvrir la nouvelle app', 'Open the new app'), () => navigateTo(demAdresse())], ...(demBloque() ? [] : [[demL("Consulter l'ancien carnet", 'View the old logbook'), demFermer]])],
  });
}
// Écran 3 (nouvelle adresse)
function demEcranArrive() {
  const fini = () => { try { sessionStorage.removeItem(DEM_ARRIVE_KEY); localStorage.removeItem(DEM_DRIVE_KEY); } catch (e) { /* ignoré */ } demFermer(); };
  let avaitDrive = false;
  try { avaitDrive = localStorage.getItem(DEM_DRIVE_KEY) === '1'; } catch (e) { /* ignoré */ }
  const dossier = !avaitDrive ? '' : `<p>${demL('Ton dossier «&nbsp;MON CARNET DE SALLE&nbsp;» reste dans ton Drive. Une fois Google Drive reconnecté ici et ton historique vérifié, tu peux le supprimer.',
    'Your “MON CARNET DE SALLE” folder stays in your Drive. Once Google Drive is reconnected here and your history checked, you can delete it.')}</p>`;
  demOuvrir({
    vert: true, sur: demL('NOUVELLE ADRESSE', 'NEW ADDRESS'), titre: demL('Ton carnet est arrivé', 'Your logbook has arrived'),
    corps: `<p>${demL("Compare avec l'ancienne app : tu dois retrouver les mêmes nombres.", 'Compare with the old app: you should find the same numbers.')}</p>${demNombres()}` + demEtapes([
      demL("Installe l'app : une nouvelle icône s'ajoute à ton écran d'accueil.", 'Install the app: a new icon is added to your home screen.'),
      demL("Reconnecte Google Drive dans les Réglages, si tu l'utilisais.", 'Reconnect Google Drive in Settings, if you used it.'),
      demL("Enlève l'ancienne icône quand tout est vérifié, sans effacer les données du navigateur.", "Remove the old icon once everything is checked, without clearing your browser's data."),
    ]) + dossier,
    note: demL("Ton prénom, ton thème et ton fond d'écran ont suivi aussi.", 'Your name, theme and wallpaper came along too.'),
    boutons: [[demL("Installer l'app", 'Install the app'), () => {
      // Venu de l'app installée : la page est dans une vue intégrée qui ne sait pas installer. Le carnet est déjà dans
      // la mémoire de Chrome : on rouvre la même page dans le vrai Chrome, qui propose l'installation.
      // Brave : jamais d'envoi vers Chrome, le carnet est dans Brave
      const brave = installIsBrave();
      if (!brave && demArriveeInstallee && !installPromptEvent && isChromeAndroid()) { navigateTo(chromeIntentUrl(installAppUrl() + '?carnet=arrive')); return; }
      fini();
      openInstallSheet('reglages', brave ? 'brave' : '');
    }], [demL('Ouvrir mon carnet', 'Open my logbook'), fini]],
  });
}

// --- Rappel tant que le carnet n'est pas déménagé ---------------------------------------------------------------
// Pour les apps jamais fermées (26 déc. 2026) : bandeau sur l'accueil hors séance, bouton dans Réglages et pastille rouge.
function demReprendre() { if (demEtat() === 'parti') demEcranConfirmer(); else demEcranAnnonce(); }
function demMaj() {
  const bandeau = document.getElementById('dem-bandeau'), bouton = document.getElementById('dem-bouton'), point = document.getElementById('dem-nav-point');
  if (!bandeau || !bouton || !point) return;
  const actif = !!state && demActif() && demEtat() !== 'fait' && !isOnboarding();
  const parti = demEtat() === 'parti';
  bandeau.hidden = !actif || demEnSeance();
  bouton.hidden = !actif;
  point.hidden = !actif;
  if (demBloque()) setTimeout(demImposer, 0);       // après la fin du geste en cours (fenêtre de fin de séance comprise)
  if (!actif) return;
  bandeau.lang = bouton.lang = getLang();
  bandeau.querySelector('b').textContent = parti ? demL('Ton carnet est bien arrivé\u00a0?', 'Did your logbook arrive?') : demL("L'application change d'adresse", 'The app is moving to a new address');
  bandeau.querySelector('.dem-bandeau-texte > span').textContent = parti ? demL('Réponds pour terminer.', 'Answer to finish.') : demL('Avant le 9 janvier.', 'Before January 9.');
  bouton.querySelector('.dem-bouton-texte').textContent = parti ? demL('Terminer le déménagement', 'Finish moving') : demL('Déménager mon carnet', 'Move my logbook');
}
// Retour dans l'app : « bien arrivé ? » à chaque fois après le départ ; l'annonce, au plus une fois par jour
function demAuRetour() {
  demMaj();
  if (!state || !demActif() || demEnSeance() || isOnboarding()) return;
  if (demBloque()) { demImposer(); return; }
  if (demEtat() === 'parti') demEcranConfirmer();
  else if (!demEtat() && !demOuvert() && !demVuAujourdhui() && !dataLockedBy) demEcranAnnonce();
}

// --- Quand les montrer --------------------------------------------------------------------------------------------
function demenagementMontrer() {
  if (demAncienneAdresse()) {
    demMaj();
    if (!demActif() || dataLockedBy || demEnSeance()) return;
    if (isOnboarding()) {
      // Nouvel usager arrivé par un ancien lien : rien à déménager, il commence directement à la nouvelle adresse
      if (!isInstalledApp() || demBloque()) location.replace(demAdresse() + location.hash);
      return;
    }
    const etat = demEtat();
    if (etat === 'fait') demEcranFait(); else if (etat === 'parti') demEcranConfirmer(); else demEcranAnnonce();
    return;
  }
  let arrive = '';
  try {
    arrive = sessionStorage.getItem(DEM_ARRIVE_KEY) || '';
    if (new URLSearchParams(location.search).get('carnet') === 'arrive') {
      history.replaceState(null, '', location.pathname);
      arrive = '1';
    }
  } catch (e) { /* ignoré */ }
  if (!arrive || isOnboarding()) return;
  demArriveeInstallee = arrive === 'installee';
  demEcranArrive();
}
// Retour dans l'ancienne app après le départ du carnet : on demande s'il est bien arrivé
document.addEventListener('visibilitychange', () => { if (!document.hidden) demAuRetour(); });
window.addEventListener('pageshow', ev => { if (ev.persisted) demAuRetour(); });
// Nouvelle adresse déjà ouverte dans cet onglet quand le carnet arrive
window.addEventListener('hashchange', () => { if (state) demenagementArrivee(); });
