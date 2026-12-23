// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// ============================================================
// COMPTEUR ANONYME D'USAGERS (1.8.282, co-auteur : Claude)
// ============================================================
// À la 1re séance validée du mois, l'app envoie un « +1 » vide (tools/compteur/worker.js) : aucun identifiant, aucun
// contenu. Le téléphone retient seulement le mois déjà compté. Réglages › « Compteur d'usagers » permet de refuser.
// - sans réseau ou compteur en panne : rien ne s'affiche, nouvel essai aux ouvertures suivantes du même mois ;
// - la version de test n'envoie jamais rien, et un téléphone qui l'a ouverte n'est pas compté non plus en production
//   (même adresse, donc même mémoire).

// Adresse du compteur ; vide = rien n'est envoyé. À changer avec connect-src (index.html).
const COMPTEUR_URL = 'https://compteur.jeepalex.workers.dev/';
// Seules les vraies adresses de l'app comptent : ni les tests, ni un essai en local, ni une copie publiée ailleurs.
const COMPTEUR_HOTES = ['jeepalexander.github.io', 'app.moncarnetdesalle.fr'];
const COMPTEUR_KEY = 'h49_compteur';              // 'off' : refusé ; sinon participe
const COMPTEUR_MOIS_KEY = 'h49_compteur_mois';    // '2026-12' : compté ; '2026-12?' : à envoyer
const COMPTEUR_TEST_KEY = 'h49_compteur_test';    // '1' : ce téléphone a ouvert la version de test
let compteurEnvoi = false;

function compteurLire(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
function compteurEcrire(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
function compteurAccepte() { return compteurLire(COMPTEUR_KEY) !== 'off'; }
function compteurMois() { return localDateKey(new Date()).slice(0, 7); }
function compteurActif() {
  return !!COMPTEUR_URL && COMPTEUR_HOTES.includes(location.hostname) && compteurAccepte() && !isTestVersion() && compteurLire(COMPTEUR_TEST_KEY) !== '1';
}

// Une nouvelle séance vient d'être validée (js/seance.js)
function compteurSeanceValidee() {
  if (!compteurActif() || compteurLire(COMPTEUR_MOIS_KEY) === compteurMois()) return;
  // Sans mémoire du mois, chaque séance serait comptée : on n'envoie rien
  if (compteurEcrire(COMPTEUR_MOIS_KEY, compteurMois() + '?')) compteurEnvoyer();
}

async function compteurEnvoyer() {
  const mois = compteurMois();
  if (compteurEnvoi || !compteurActif() || compteurLire(COMPTEUR_MOIS_KEY) !== mois + '?' || navigator.onLine === false) return;
  compteurEnvoi = true;
  const arret = new AbortController();
  const limite = setTimeout(() => arret.abort(), 10000);
  try {
    const r = await fetch(COMPTEUR_URL, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: arret.signal });
    if (r.ok) compteurEcrire(COMPTEUR_MOIS_KEY, mois);
  } catch (e) { /* hors ligne ou compteur en panne : nouvel essai à une prochaine ouverture */ }
  clearTimeout(limite);
  compteurEnvoi = false;
}

function syncCompteurChoice() {
  const on = compteurAccepte();
  document.querySelectorAll('#compteur-choice [data-cpt-choice]').forEach(btn => {
    const sel = (btn.dataset.cptChoice === 'on') === on;
    btn.classList.toggle('active', sel);
    btn.setAttribute('aria-checked', sel ? 'true' : 'false');
  });
}
function setCompteurPreference(v) {
  compteurEcrire(COMPTEUR_KEY, v === 'off' ? 'off' : 'on');
  // Refus : un « +1 » pas encore parti est oublié
  if (v === 'off' && compteurLire(COMPTEUR_MOIS_KEY).endsWith('?')) { try { localStorage.removeItem(COMPTEUR_MOIS_KEY); } catch (e) { /* ignoré */ } }
  syncCompteurChoice();
}

if (isTestVersion()) compteurEcrire(COMPTEUR_TEST_KEY, '1');
syncCompteurChoice();
setTimeout(compteurEnvoyer, 4000);   // après l'affichage : « +1 » resté en attente
window.addEventListener('online', compteurEnvoyer);
