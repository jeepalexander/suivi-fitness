// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// ============================================================
// EXERCICES PERSONNALISÉS (co-auteur : Claude)
// Un exercice absent du catalogue se crée depuis la recherche d'« Ajouter un exercice ». Il est rangé dans
// state.customExercises (sauvegardes, Google Drive et partage de programme compris) et ajouté au CATALOGUE en
// mémoire : le reste de l'app le traite comme les autres. Identifiants à partir de 100000, tirés au hasard.
// Modifiables après coup (menu ⋮ de l'éditeur, fiche) : le nouveau nom suit partout où l'ancien était rangé, et la
// saisie (« Tu notes », musculation / cardio) est figée dès la première séance enregistrée.
// Menu ⋮ d'une ligne : « Réattribuer » (tout exercice déjà noté dans la séance ouverte : cette séance du programme et
// son historique passent à un autre, noté de la même façon ; les autres séances ne changent pas) et « Supprimer » (exercices créés : séries gardées, transférées ou effacées). Gardées, la
// fiche reste avec hidden:true (l'historique s'affiche toujours bien) et n'est plus proposée.
// Fiche (facultative) : « Bien faire » (how) et « À éviter » (avoid), une consigne par ligne ; elle reste dans le carnet
// et ne part pas avec un programme partagé (le lien et le QR code doivent rester courts).
// Muscles travaillés (hors cardio), comptés dans la carte de Progression : la catégorie allume tous ses muscles, on
// touche ceux à éteindre (exercice plus ciblé) ; les muscles des autres catégories sont pâlis et ne réagissent pas.
// Un exercice déjà enregistré avec d'autres muscles les garde tant qu'il n'est pas rouvert dans le formulaire.
// ============================================================
const CUSTOM_MIN_ID = 100000;
const CUSTOM_NAME_MAX = 32;
const CUSTOM_FICHE_MAX = 600; // caractères par champ de la fiche
const CUSTOM_GROUPS = ['Pectoraux', 'Dos', 'Épaules', 'Jambes', 'Bras', 'Abdos', 'Cardio'];
const CUSTOM_MODES = [['weight', 'Charge × reps'], ['bw', 'Poids du corps'], ['reps', 'Reps'], ['time', 'Durée']];
const CUSTOM_CARDIO_MODES = [['time', 'Durée'], ['dist', 'Durée + distance'], ['floors', 'Durée + étages']];
const CUSTOM_UNITS = [['kmh', 'km/h'], ['pacekm', 'Allure /km'], ['pace500', 'Allure /500 m']];
const CUSTOM_MUSCLES = { pectoraux: 'Pectoraux', deltoides_avant: 'Épaules (avant)', deltoides_arriere: 'Épaules (arrière)', biceps: 'Biceps', triceps: 'Triceps',
  avant_bras: 'Avant-bras', trapezes: 'Trapèzes', grand_dorsal: 'Grand dorsal', lombaires: 'Lombaires', abdominaux: 'Abdos', fessiers: 'Fessiers',
  quadriceps: 'Quadriceps', ischio: 'Ischio-jambiers', adducteurs: 'Adducteurs', mollets: 'Mollets' };
// Les muscles possibles de chaque catégorie
const CUSTOM_GROUP_MUSCLES = {
  'Pectoraux': ['pectoraux', 'deltoides_avant', 'triceps'],
  'Dos': ['grand_dorsal', 'trapezes', 'lombaires', 'deltoides_arriere', 'biceps', 'avant_bras'],
  'Épaules': ['deltoides_avant', 'deltoides_arriere', 'trapezes', 'triceps'],
  'Jambes': ['quadriceps', 'ischio', 'fessiers', 'adducteurs', 'mollets', 'lombaires'],
  'Bras': ['biceps', 'triceps', 'avant_bras'],
  'Abdos': ['abdominaux', 'lombaires'],
};
const groupMuscles = group => CUSTOM_GROUP_MUSCLES[group] || [];
const CUSTOM_REST_STEP = 15, CUSTOM_REST_MIN = 15, CUSTOM_REST_MAX = 300; // pause (s)
const CUSTOM_CARDIO_REST = 60; // 1.8.194 : pause proposée pour un nouveau cardio
const MINUS_PAUSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>';

// Le nom finit dans des attributs et des liens : pas de balise, de guillemet ni d'apostrophe droite
function cleanExerciseName(v) {
  return String(v == null ? '' : v).replace(/'/g, '’').replace(/[<>"`\\&]/g, '').replace(/\s+/g, ' ').trim().slice(0, CUSTOM_NAME_MAX).trim();
}

// Consignes de la fiche : une par ligne, sans ligne vide
function cleanFicheText(v) {
  return String(v == null ? '' : v).slice(0, CUSTOM_FICHE_MAX).split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}

// Fiche enregistrée { id, name, group, mode, poly, unit, how, avoid, rest (seulement si la pause a été réglée) } vérifiée champ par champ ; null si elle est inutilisable
function cleanCustomExercise(x) {
  if (!x || typeof x !== 'object') return null;
  const id = Number(x.id), name = cleanExerciseName(x.name);
  // « constructor », « toString »… : noms réservés par les tables d'exercices
  if (!Number.isSafeInteger(id) || id < CUSTOM_MIN_ID || !name || name in {} || !CUSTOM_GROUPS.includes(x.group)) return null;
  const cardio = x.group === 'Cardio';
  const modes = (cardio ? CUSTOM_CARDIO_MODES : CUSTOM_MODES).map(m => m[0]);
  const mode = modes.includes(x.mode) ? x.mode : (cardio ? 'time' : 'weight');
  const out = { id, name, group: x.group, mode };
  if (!cardio && x.poly) out.poly = true;
  const muscles = cardio ? [] : Object.keys(CUSTOM_MUSCLES).filter(m => Array.isArray(x.muscles) && x.muscles.includes(m));
  if (muscles.length) out.muscles = muscles;
  for (const k of ['how', 'avoid']) { const t = cleanFicheText(x[k]); if (t) out[k] = t; }
  if (x.hidden) out.hidden = true; // supprimé en gardant ses séries
  const rest = Math.round(Number(x.rest) / CUSTOM_REST_STEP) * CUSTOM_REST_STEP;
  if (rest >= CUSTOM_REST_MIN && rest <= CUSTOM_REST_MAX) out.rest = rest;
  if (mode === 'floors') out.unit = 'floorsmin';
  if (mode === 'dist') out.unit = CUSTOM_UNITS.some(u => u[0] === x.unit) ? x.unit : 'kmh';
  return out;
}

// La fiche complète, avec les réglages par défaut (séries, répétitions, repos). restChosen : la pause réglée à la
// main passe avant celle de l'objectif du programme (goalPrescription, app.js)
function customCatalogueEntry(c) {
  const base = { ...c, custom: true, gear: ['salle'] };
  // 1.8.194 : un cardio garde la pause réglée ; sans réglage (anciens cardios), repos 0 = pause par défaut de l'app
  if (c.group === 'Cardio') return { ...base, cardio: true, sets: 1, reps: '', rest: c.rest || 0, ...(c.rest ? { restChosen: true } : {}) };
  const e = c.mode === 'time' ? { ...base, sets: 3, reps: '20–45 s', rest: 60 }
    : { ...base, sets: 3, reps: c.poly ? '8–12' : '10–15', rest: c.poly ? 120 : 90 };
  return c.rest ? { ...e, rest: c.rest, restChosen: true } : e;
}

// Exercice qui porte déjà ce nom (français, anglais, ancien nom), sans tenir compte des accents ni de la casse
function findExerciseByName(name) {
  const q = searchWords(name);
  if (!q) return null;
  const alias = Object.keys(EXERCISE_ALIASES).find(k => searchWords(k) === q);
  if (alias) return CATALOGUE_BY_NAME[EXERCISE_ALIASES[alias]] || null;
  return CATALOGUE.find(e => [e.name, ...(EXERCISE_NAMES[e.id] || [])].some(n => searchWords(n) === q)) || null;
}

function registerCustomExercise(c) {
  const e = customCatalogueEntry(c);
  CATALOGUE.push(e);
  CATALOGUE_BY_ID[e.id] = e;
  CATALOGUE_BY_NAME[e.name] = e;
}

// Appelée par normalizePrograms (démarrage, import, restauration, réinitialisation, programme reçu)
function syncCustomExercises() {
  for (let i = CATALOGUE.length - 1; i >= 0; i--) {
    const e = CATALOGUE[i];
    if (!e.custom) continue;
    delete CATALOGUE_BY_ID[e.id];
    delete CATALOGUE_BY_NAME[e.name];
    CATALOGUE.splice(i, 1);
  }
  if (!state) return;
  const kept = [], twins = {};
  (Array.isArray(state.customExercises) ? state.customExercises : []).forEach(raw => {
    const c = cleanCustomExercise(raw);
    if (!c || CATALOGUE_BY_ID[c.id]) return;
    // Le catalogue a depuis reçu cet exercice : les programmes passent à celui du catalogue (historique : même nom)
    const twin = findExerciseByName(c.name);
    if (twin) { twins[c.id] = twin.id; return; }
    registerCustomExercise(c);
    kept.push(c);
  });
  if (kept.length) state.customExercises = kept; else delete state.customExercises;
  (state.programs || []).forEach(p => (p.sessions || []).forEach(s => (s.exercises || []).forEach(x => {
    if (twins[x.exId]) x.exId = twins[x.exId];
  })));
}

function newCustomId() {
  let id;
  do { id = CUSTOM_MIN_ID + Math.floor(Math.random() * 9e8); } while (CATALOGUE_BY_ID[id]);
  return id;
}

// --- Partage d'un programme (js/partage.js) : les exercices personnalisés partent avec lui ---
function sharedCustomExercises(program) {
  const ids = new Set((program.sessions || []).flatMap(s => (s.exercises || []).map(e => e.exId)));
  return (state.customExercises || []).filter(c => ids.has(c.id)).map(c => [c.id, c.name, c.group, c.mode, c.poly ? 1 : 0, c.unit || '', c.rest || 0, c.muscles || []]);
}
function readSharedCustomExercises(rows) {
  const map = new Map();
  (Array.isArray(rows) ? rows : []).slice(0, 60).forEach(r => {
    const c = Array.isArray(r) && cleanCustomExercise({ id: r[0], name: r[1], group: r[2], mode: r[3], poly: !!r[4], unit: r[5], rest: r[6], muscles: r[7] });
    if (c) map.set(c.id, c);
  });
  return map;
}
// À l'ajout d'un programme reçu : un exercice du même nom est repris, sinon il est créé ici
function adoptSharedCustomExercises(program) {
  const ids = {};
  (program.custom || []).forEach(c => {
    const same = findExerciseByName(c.name);
    if (same) {
      ids[c.id] = same.id;
      // un exercice supprimé que le programme reçu remet en service
      if (same.hidden) { state.customExercises = state.customExercises.map(x => (x.id === same.id ? { ...x, hidden: false } : x)); delete same.hidden; }
      return;
    }
    const copy = { ...c, id: CATALOGUE_BY_ID[c.id] ? newCustomId() : c.id };
    ids[c.id] = copy.id;
    state.customExercises = [...(state.customExercises || []), copy];
    registerCustomExercise(copy);
  });
  program.sessions.forEach(s => s.exercises.forEach(e => { if (ids[e.exId]) e.exId = ids[e.exId]; }));
}

// --- Écran « Nouvel exercice » (dans le volet « Ajouter à la séance ») ---
let persoForm = null; // { editId, name, group, poly, mode, unit, rest, muscles, locked }

// --- Silhouette à toucher : muscles travaillés par l'exercice ---
function customMusclesInner() {
  const dir = muscleImagesDir(), chosen = persoForm.muscles || [];
  const allowed = groupMuscles(persoForm.group);
  // Les muscles de la catégorie restent nets : la silhouette redessinée à travers leurs calques (SVG : la CSP refuse les styles écrits)
  const sharp = v => {
    const zones = MUSCLE_VUES[v].filter(m => allowed.includes(m));
    return zones.length ? `<svg viewBox="0 0 300 750" preserveAspectRatio="none" aria-hidden="true"><mask id="perso-mask-${v}" mask-type="alpha">${
      zones.map(m => `<image href="${dir}${v}/${m}_intense.webp" width="300" height="750" preserveAspectRatio="none"/>`).join('')
    }</mask><image href="${dir}${v}_base.webp" width="300" height="750" preserveAspectRatio="none" mask="url(#perso-mask-${v})"/></svg>` : '';
  };
  const fig = v => `<div class="muscle-fig" data-vue="${v}" role="img" aria-label="${v === 'avant' ? 'Silhouette de face' : 'Silhouette de dos'}" data-onclick="tapCustomMuscle(event, '${v}', this)">
    <img class="perso-pale" src="${dir}${v}_base.webp" alt="" width="300" height="750">${sharp(v)}${MUSCLE_VUES[v].filter(m => chosen.includes(m)).map(m => muscleLayer(dir, v, m, 'intense')).join('')}</div>`;
  return `<p class="perso-label">Muscles travaillés</p><p class="analysis-note">${allowed.length ? 'Touche les muscles' : 'Choisis d’abord la catégorie'}</p>
    <div class="muscle-figs">${fig('avant')}${fig('arriere')}</div>
    <p class="perso-muscle-names" aria-live="polite">${chosen.map(m => `<span>${CUSTOM_MUSCLES[m]}</span>`).join(' · ')}</p>`;
}
const muscleImageCache = {};
function muscleImage(src) {
  if (!muscleImageCache[src]) muscleImageCache[src] = new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
  return muscleImageCache[src];
}
// Le muscle sous le doigt (ou le plus proche, à quelques points près) : on lit la transparence de chaque calque
// 1.8.211 : la silhouette touchée arrive en 3e argument (événements délégués : event.currentTarget est la page)
async function tapCustomMuscle(event, vue, fig) {
  const form = persoForm, box = (fig || event.currentTarget).getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width, y = (event.clientY - box.top) / box.height;
  const R = 9, side = 2 * R + 1;
  const c = document.createElement('canvas'); c.width = c.height = side;
  const g = c.getContext('2d', { willReadFrequently: true });
  let best = null, bestD = R * R + 1;
  for (const m of MUSCLE_VUES[vue].filter(k => groupMuscles(form.group).includes(k))) {
    const img = await muscleImage(`${muscleImagesDir()}${vue}/${m}_intense.webp`);
    if (!img) continue;
    g.clearRect(0, 0, side, side);
    g.drawImage(img, R - x * img.naturalWidth, R - y * img.naturalHeight);
    const data = g.getImageData(0, 0, side, side).data;
    for (let p = 0; p < side * side; p++) {
      if (data[p * 4 + 3] < 60) continue;
      const d = ((p % side) - R) ** 2 + (Math.floor(p / side) - R) ** 2;
      if (d <= bestD) { bestD = d; best = m; } // à égalité, le calque du dessus
    }
  }
  if (!best || persoForm !== form) return;
  const list = form.muscles || [];
  form.muscles = list.includes(best) ? list.filter(m => m !== best) : [...list, best];
  const el = document.getElementById('perso-muscles');
  if (el) el.innerHTML = customMusclesInner();
}

function createButtonHtml(asked) {
  const name = cleanExerciseName(asked);
  const twin = name && findExerciseByName(name);
  if (!name || (twin && !twin.hidden)) return '';
  return `<button type="button" class="btn perso-create" data-onclick="openCustomForm()">Créer « ${escapeHtml(name)} »</button>`;
}

function openCustomForm() {
  if (!addSheet) return;
  const group = CUSTOM_GROUPS.includes(addSheet.filter) ? addSheet.filter : '';
  const name = cleanExerciseName(addSheet.query), old = findExerciseByName(name);
  persoForm = { name, group, poly: false, mode: group === 'Cardio' ? 'dist' : 'weight', unit: 'kmh', muscles: [...groupMuscles(group)] };
  // Un exercice supprimé en gardant ses séries revient avec elles (même fiche, saisie figée)
  const c = old && old.hidden && (state.customExercises || []).find(x => x.id === old.id);
  if (c) persoForm = { editId: c.id, revive: true, name: c.name, group: c.group, poly: !!c.poly, mode: c.mode, unit: c.unit || 'kmh', rest: c.rest, muscles: (c.muscles || []).filter(m => groupMuscles(c.group).includes(m)), how: c.how, avoid: c.avoid, locked: customHasHistory(c.name) };
  openSheet(customFormHtml(), { update: true });
}

// Modifier un exercice personnalisé (menu ⋮ de l'éditeur, bouton de la fiche). Pas pendant la modification d'une
// ancienne séance : l'écran Séance serait reconstruit
function canEditCustom(e) { return !!e && !!e.custom && editingOriginalId === null; }
// scope = une séance d'un programme { programId, key, libre } ; sans scope, tout l'historique
function inScope(h, scope) { return !scope || (h.programId === scope.programId && (scope.libre || (h.sessionKey || h.type) === scope.key)); }
function sessionsWith(name, scope) { return (state.history || []).filter(h => inScope(h, scope) && (h.exercises || []).some(e => canonicalExerciseName(e.name) === name)).length; }
// La séance ouverte dans l'éditeur ; null pour un programme ou une séance pas encore enregistrés (aucun historique).
// savedKey : la lettre enregistrée, même si une séance retirée dans l'éditeur a décalé les lettres
function menuScope() {
  const s = programDraft && draftSession();
  return s && programDraft.id && s.savedKey !== undefined ? { programId: programDraft.id, key: s.savedKey, libre: draftIsLibre() } : null;
}
function scopedSessions(scope) {
  const p = getProgram(scope.programId);
  const saved = p && (scope.libre ? p.sessions[0] : p.sessions.find(s => s.key === scope.key));
  return [saved, draftSession()].filter(Boolean);
}
function usedOutside(source, scope) {
  const mine = scopedSessions(scope);
  return (state.history || []).some(h => !inScope(h, scope) && (h.exercises || []).some(e => canonicalExerciseName(e.name) === source.name))
    || editedPrograms().some(p => (p.sessions || []).some(s => !mine.includes(s) && (s.exercises || []).some(e => e.exId === source.id)));
}
function customHasHistory(name) { return sessionsWith(name) > 0; }

function openCustomEditor(id) {
  const c = (state.customExercises || []).find(x => x.id === id);
  if (!c || !canEditCustom(CATALOGUE_BY_ID[id])) return;
  closeFiche();
  persoForm = { editId: id, name: c.name, group: c.group, poly: !!c.poly, mode: c.mode, unit: c.unit || 'kmh', rest: c.rest, muscles: (c.muscles || []).filter(m => groupMuscles(c.group).includes(m)), how: c.how, avoid: c.avoid, locked: customHasHistory(c.name) };
  if (addSheet) { openSheet(customFormHtml(), { update: true }); return; }
  closeSheet();
  openSheet(customFormHtml(), { tall: true, onClose: () => { persoForm = null; } });
}

// La pause affichée : celle réglée, sinon celle que l'app appliquerait (objectif du programme compris)
function customRestShown() {
  if (persoForm.rest) return persoForm.rest;
  // 1.8.194 : cardio sans pause réglée : 1:00 pour un nouvel exercice, pause par défaut de l'app pour un ancien
  if (persoForm.group === 'Cardio') return persoForm.editId ? REST_DURATION : CUSTOM_CARDIO_REST;
  const p = getActiveProgram();
  return goalPrescription(customCatalogueEntry({ group: persoForm.group, mode: persoForm.mode, poly: persoForm.poly }), p && p.goal).rest;
}
function stepCustomRest(dir) {
  if (!persoForm) return;
  persoForm.rest = Math.min(CUSTOM_REST_MAX, Math.max(CUSTOM_REST_MIN, customRestShown() + dir * CUSTOM_REST_STEP));
  redrawCustomForm();
}
function customRestHtml() {
  const btn = (dir, label, svg) => `<button type="button" class="btn-set-count" data-rest="${dir}" aria-label="${label}" data-onclick="stepCustomRest(${dir})">${svg}</button>`;
  return `<p class="perso-label">Pause</p>
    <div class="perso-pause">${btn(-1, 'Moins 15 secondes', MINUS_PAUSE_SVG)}<span class="perso-pause-v" aria-live="polite">${formatDurationMS(customRestShown())}</span>${btn(1, 'Plus 15 secondes', PLUS_SVG)}</div>`;
}

function customChipsHtml(field, options) {
  return `<div class="perso-chips" role="radiogroup">${options.map(([v, label]) =>
    `<button type="button" role="radio" aria-checked="${persoForm[field] === v}" class="filter-btn${persoForm[field] === v ? ' active' : ''}" data-v="${v}" data-onclick="setCustomField('${field}', this.dataset.v)">${label}</button>`).join('')}</div>`;
}

function customFormHtml() {
  const f = persoForm, cardio = f.group === 'Cardio', editing = !!f.editId && !f.revive;
  const modes = cardio ? CUSTOM_CARDIO_MODES : CUSTOM_MODES;
  // Saisie figée : on ne passe plus de la musculation au cardio ni l'inverse
  const groups = f.locked ? CUSTOM_GROUPS.filter(g => (g === 'Cardio') === cardio) : CUSTOM_GROUPS;
  return `
    <div class="sheet-head"><h2 class="sheet-title">${editing ? 'Modifier l’exercice' : 'Nouvel exercice'}</h2></div>
    <div class="add-list perso-form" id="perso-form">
      <p class="perso-label">Nom</p>
      <label class="add-search perso-name"><input id="perso-name" type="text" maxlength="${CUSTOM_NAME_MAX}" autocomplete="off" aria-label="Nom de l’exercice" value="${escapeHtml(f.name)}" data-oninput="setCustomName(this.value)"></label>
      <p class="perso-label">Catégorie</p>
      ${customChipsHtml('group', groups.map(g => [g, g]))}
      ${cardio ? '' : `<div class="perso-muscles" id="perso-muscles">${customMusclesInner()}</div>`}
      ${cardio ? '' : `<div class="perso-check">${aideOptHtml({ title: 'Polyarticulaire', sub: 'Au moins deux articulations en mouvement', on: f.poly, multi: true, onclick: 'setCustomField(\'poly\')' })}</div>`}
      ${f.locked ? `<p class="perso-locked"><b>${modes.find(m => m[0] === f.mode)[1]}</b><span>Ne change plus après la première séance enregistrée.</span></p>` : customChipsHtml('mode', modes)}
      ${cardio && f.mode === 'dist' ? `<p class="perso-label">Résultat affiché</p>${customChipsHtml('unit', CUSTOM_UNITS)}` : ''}
      ${customRestHtml()}
      ${customFicheFieldsHtml()}
    </div>
    <div class="sheet-actions">
      <button type="button" class="btn" data-onclick="confirmCustomExercise()">${editing ? 'Enregistrer' : 'Créer et ajouter'}</button>
      <button type="button" class="btn btn-secondary" data-onclick="backToAddSheet()">Annuler</button>
    </div>`;
}

function customFicheFieldsHtml() {
  const area = (k, label, ph) => `<label class="perso-sub" for="perso-${k}">${label}</label>
    <textarea class="perso-area" id="perso-${k}" rows="6" maxlength="${CUSTOM_FICHE_MAX}" placeholder="${ph}" data-oninput="setCustomFiche('${k}', this.value)">${escapeHtml(persoForm[k] || '')}</textarea>`;
  return `<p class="perso-label">Fiche (facultatif)</p><p class="analysis-note">Une consigne par ligne</p>
    ${area('how', 'Bien faire', 'Dos droit, pieds à plat…')}
    ${area('avoid', 'À éviter', 'Donner un à-coup…')}`;
}
function setCustomFiche(k, v) { if (persoForm) persoForm[k] = v; }

function setCustomField(field, value) {
  if (!persoForm) return;
  if (field === 'poly') persoForm.poly = !persoForm.poly;
  else {
    const wasCardio = persoForm.group === 'Cardio';
    // Une autre catégorie : tous ses muscles s'allument
    if (field === 'group' && persoForm.group !== value) persoForm.muscles = [...groupMuscles(value)];
    persoForm[field] = value;
    // Passer de la musculation au cardio (ou l'inverse) change les saisies proposées
    if (field === 'group' && wasCardio !== (value === 'Cardio')) persoForm.mode = value === 'Cardio' ? 'dist' : 'weight';
  }
  redrawCustomForm();
}

function redrawCustomForm() {
  const box = document.getElementById('perso-form');
  const top = box ? box.scrollTop : 0;
  openSheet(customFormHtml(), { update: true });
  const again = document.getElementById('perso-form');
  if (again) again.scrollTop = top;
}

// Retour à la liste, avec la recherche, le filtre et les cases déjà cochées
function backToAddSheet() {
  persoForm = null;
  if (!addSheet) { closeSheet(); return; }
  openSheet(addSheetHtml(), { update: true });
  bindAddSheet();
  const search = document.getElementById('add-search');
  if (search) search.value = addSheet.query;
  document.querySelectorAll('.add-chips .filter-btn').forEach(x => { x.classList.toggle('active', x.dataset.f === addSheet.filter); x.setAttribute('aria-pressed', x.dataset.f === addSheet.filter); });
  refreshAddSheet();
}

// Le nom sert de clé à l'historique, aux dernières charges, à la mémoire de saisie, au brouillon et aux filtres.
// Renommage ou transfert vers un autre exercice (targetId) : ce que la cible savait déjà passe avant.
function moveExerciseData(from, to, targetId, scope) {
  const move = obj => {
    if (!obj || typeof obj !== 'object' || !Object.prototype.hasOwnProperty.call(obj, from)) return false;
    if (!Object.prototype.hasOwnProperty.call(obj, to)) obj[to] = obj[from];
    delete obj[from];
    return true;
  };
  // Une séance qui avait les deux exercices : chaque passage garde son rang (occ), voir js/seance.js
  const moveList = list => {
    let moved = false;
    list.forEach(e => { if (canonicalExerciseName(e.name) === from) { e.name = to; if (targetId) e.exId = targetId; moved = true; } });
    if (moved) list.filter(e => e.name === to).forEach((e, i) => { if (i) e.occ = i; else delete e.occ; });
  };
  (state.history || []).forEach(h => { if (inScope(h, scope)) moveList(h.exercises || []); });
  // Une partie seulement a bougé : l'ancien nom garde ses réglages, la cible les reprend si elle n'en avait pas
  const keep = !!scope && customHasHistory(from);
  if (keep) {
    QuickLogic.MEMORY_KEYS.forEach(k => {
      const m = (state.quickMemory || {})[k];
      if (m && m[from] !== undefined && m[to] === undefined) {
        m[to] = JSON.parse(JSON.stringify(m[from]));
        try { localStorage.setItem(k, JSON.stringify(m)); } catch (e) { /* facultatif */ }
      }
    });
  }
  if (!keep) move(state.lastWeights);
  if (scope) [from, to].forEach(recomputeLastWeight);
  const rewrite = (key, change) => {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      if (v && change(v)) localStorage.setItem(key, JSON.stringify(v));
    } catch (e) { /* mémoire de confort : facultative */ }
  };
  if (!keep) QuickLogic.MEMORY_KEYS.forEach(k => { move((state.quickMemory || {})[k]); rewrite(k, move); });
  // la séance en cours ne suit que si c'est celle qu'on réattribue
  rewrite(DRAFT_KEY, d => {
    if (scope && d.type !== `${scope.programId}:${scope.key}`) return false;
    moveList(d.exercises || []);
    return true;
  });
  if (keep) return;
  ['exercise', 'cardio'].forEach(k => { if (savedFilters[k] === from) savedFilters[k] = to; });
  try { localStorage.setItem(FILTRES_KEY, JSON.stringify(savedFilters)); } catch (e) { /* idem */ }
  document.querySelectorAll('#exercise-filter, #cardio-filter').forEach(s => { if (s.value === from) s.value = ''; });
}

// Dernière charge = la dernière série faite dans l'historique (après un transfert partiel)
function recomputeLastWeight(name) {
  if (exMode(name) !== 'weight') return;
  const done = (state.history || []).flatMap(h => (h.exercises || []).filter(e => e.name === name))
    .flatMap(e => (e.sets || []).filter(isPerformedSet));
  if (done.length) { if (!state.lastWeights) state.lastWeights = {}; state.lastWeights[name] = done[done.length - 1].weight; }
}

// Les programmes enregistrés et celui en cours d'édition
function editedPrograms() { return [...getPrograms(), programDraft].filter(Boolean); }
function replaceInPrograms(fromId, toId) {
  editedPrograms().forEach(p => (p.sessions || []).forEach(s => (s.exercises || []).forEach(e => { if (e.exId === fromId) e.exId = toId; })));
}
function removeFromPrograms(id) {
  editedPrograms().forEach(p => (p.sessions || []).forEach(s => { s.exercises = (s.exercises || []).filter(e => e.exId !== id); }));
}
function dropCustomExercise(id) { state.customExercises = (state.customExercises || []).filter(c => c.id !== id); }

function applyExerciseChange() {
  syncCustomExercises();
  recalculateHistoryTonnages();
  saveState();
  initWorkoutFormKeepingSeance();
  populateExerciseSelect();
  renderHistory();
  renderProgramOverview();
}

function saveCustomEdit(next) {
  const old = state.customExercises.find(x => x.id === next.id);
  if (!old) return;
  state.customExercises = state.customExercises.map(x => (x.id === next.id ? next : x));
  if (old.name !== next.name) moveExerciseData(old.name, next.name);
  // Musculation <-> cardio (aucune séance enregistrée) : le nombre de séries repart du réglage par défaut
  if ((old.group === 'Cardio') !== (next.group === 'Cardio')) {
    const sets = customCatalogueEntry(next).sets;
    editedPrograms().forEach(p => (p.sessions || []).forEach(s => (s.exercises || []).forEach(e => { if (e.exId === next.id) e.sets = sets; })));
  }
  applyExerciseChange();
}

// --- Réattribuer (menu ⋮) ---
// Cibles : toute la musculation (créés compris), ou tout le cardio pour un cardio : une séance de cardio (durée,
// distance) et des séries de musculation ne se convertissent pas. Façon de noter différente : prévenu à la confirmation
function reassignTargets(source) {
  return CATALOGUE.filter(e => e.id !== source.id && !e.hidden && !!e.cardio === !!source.cardio);
}
let reassignState = null; // { id, query, filter, scope } ; scope null (suppression avec transfert) = partout

function reassignListHtml() {
  const source = CATALOGUE_BY_ID[reassignState.id], q = normalizeSearch(reassignState.query);
  const f = reassignState.filter;
  const items = reassignTargets(source).filter(e => matchesExerciseFilter(e, f) && (!q || exerciseMatch(e, q).score));
  // les exercices créés en tête, puis le même groupe de muscles ; en recherche, le plus proche d'abord
  items.sort((a, b) => (q ? exerciseMatch(b, q).score - exerciseMatch(a, q).score
    : (!!b.custom - !!a.custom) || ((b.group === source.group) - (a.group === source.group))));
  if (!items.length) return '<p class="add-empty">Aucun exercice trouvé.</p>';
  return items.map(e => `<button type="button" class="add-item" data-onclick="chooseReassignTarget(${e.id})">
    <span class="ex-icon-badge">${getIcon(e.name, true)}</span>
    <span class="add-text"><span class="add-name">${escapeHtml(exLabel(e.id))}</span><span class="add-meta">${addMetaText(e)}</span></span></button>`).join('');
}

function openReassignPicker(id, scope) {
  reassignState = { id, query: '', filter: 'Tous', scope: scope || null };
  const chips = CATALOGUE_BY_ID[id].cardio ? '' : `<div class="add-chips" role="group" aria-label="Filtrer les exercices">${EXERCISE_FILTERS.filter(f => f !== 'Cardio')
    .map(f => `<button type="button" class="filter-btn${f === 'Tous' ? ' active' : ''}" data-f="${f}" aria-pressed="${f === 'Tous'}" data-onclick="setReassignFilter(this)">${f}</button>`).join('')}</div>`;
  openSheet(`<div class="sheet-head"><h2 class="sheet-title">Réattribuer à…</h2></div>
    <label class="add-search">${SEARCH_SVG}<input id="reassign-search" type="search" placeholder="Rechercher un exercice" autocomplete="off" aria-label="Rechercher un exercice"></label>
    ${chips}
    <div class="add-list" id="reassign-list">${reassignListHtml()}</div>
    <div class="sheet-actions"><button type="button" class="btn btn-secondary" data-onclick="closeSheet()">Annuler</button></div>`, { tall: true });
  const input = document.getElementById('reassign-search');
  input.addEventListener('input', () => { reassignState.query = input.value; document.getElementById('reassign-list').innerHTML = reassignListHtml(); });
}

function setReassignFilter(btn) {
  reassignState.filter = btn.dataset.f;
  btn.parentElement.querySelectorAll('.filter-btn').forEach(b => { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', b === btn); });
  const list = document.getElementById('reassign-list');
  list.innerHTML = reassignListHtml();
  list.scrollTop = 0;
}

async function startReassign(id) {
  const source = CATALOGUE_BY_ID[id], scope = menuScope();
  if (!source || !scope || editingOriginalId !== null) return;
  closeSheet();
  if (!reassignTargets(source).length) { appAlert('Aucun exercice compatible', 'Aucun autre exercice ne se note de la même façon.', 'info'); return; }
  const name = source.name;
  const where = scope.libre ? 'dans cette séance libre' : `dans la séance ${scope.key} de ce programme`;
  const after = source.custom && !usedOutside(source, scope) ? `« ${name} » est ensuite retiré de ta liste.` : '';
  if (!await askSheet({ tone: 'info', title: 'Réattribuer', ok: 'Choisir l’exercice', cancel: 'Annuler',
    text: `Toutes les saisies de « ${name} » réalisées jusqu’à présent ${where} et uniquement celles-ci vont être réattribuées à un nouvel exercice qui remplace alors « ${name} » pour la suite.${after ? `\n\n${after}` : ''}` })) return;
  openReassignPicker(id, scope);
}

async function chooseReassignTarget(targetId) {
  const source = reassignState && CATALOGUE_BY_ID[reassignState.id], target = CATALOGUE_BY_ID[targetId];
  if (!source || !target) return;
  const from = source.name, to = target.name, scope = reassignState.scope, n = sessionsWith(from, scope);
  if (!await askSheet({ tone: 'danger', danger: true, title: `Transférer vers « ${to} » ?`, ok: 'Transférer', cancel: 'Annuler',
    text: `${n} séance${n > 1 ? 's' : ''} : de « ${from} » vers « ${to} ».`
      + (source.mode === target.mode && source.unit === target.unit ? '' : `\n\n« ${to} » ne se note pas de la même façon : tes chiffres pourraient ne plus avoir de sens.`) })) return;
  if (CATALOGUE_BY_ID[source.id] !== source) return;
  reassignState = null;
  closeSheet();
  transferExercise(source, target, scope);
}

function transferExercise(source, target, scope) {
  const gone = !scope || !usedOutside(source, scope);
  moveExerciseData(source.name, target.name, target.id, scope);
  if (scope) scopedSessions(scope).forEach(s => (s.exercises || []).forEach(e => { if (e.exId === source.id) e.exId = target.id; }));
  else replaceInPrograms(source.id, target.id);
  if (source.custom && gone) dropCustomExercise(source.id);
  applyExerciseChange();
}

// --- Supprimer un exercice créé (menu ⋮) ---
let deleteChoice = 'keep'; // 'keep' | 'move' | 'erase'
function deleteChoicesHtml(emptied) {
  const opt = (v, title, sub) => aideOptHtml({ title, sub, on: deleteChoice === v, onclick: `setDeleteChoice('${v}', ${emptied})` });
  return opt('keep', 'Les garder', 'Elles restent dans ton historique, telles quelles.')
    + opt('move', 'Les transférer', 'Sur un autre exercice de ton choix.')
    + opt('erase', 'Les effacer', emptied ? 'Définitivement. Une séance qui ne contenait que lui disparaît.' : 'Définitivement. Tonnages et records sont recalculés.');
}
function setDeleteChoice(v, emptied) {
  deleteChoice = v;
  const box = document.getElementById('delete-choices');
  if (box) box.innerHTML = deleteChoicesHtml(emptied);
}

async function startDelete(id) {
  const source = CATALOGUE_BY_ID[id];
  if (!source || !source.custom || editingOriginalId !== null) return;
  closeSheet();
  const name = source.name, n = sessionsWith(name);
  const emptied = (state.history || []).filter(h => (h.exercises || []).length && h.exercises.every(e => e.name === name)).length;
  deleteChoice = 'keep';
  const text = n
    ? `Il sera retiré de ta liste et de tes programmes. Que faire ${n > 1 ? `des ${n} séances` : 'de la séance'} où tu l’as noté ?`
    : 'Il sera retiré de ta liste et de tes programmes.';
  if (!await askSheet({ tone: 'danger', danger: true, title: `Supprimer « ${name} » ?`, text, ok: 'Supprimer', cancel: 'Annuler',
    html: n ? `<div id="delete-choices" role="radiogroup">${deleteChoicesHtml(emptied)}</div>` : '' })) return;
  if (CATALOGUE_BY_ID[id] !== source) return;
  if (n && deleteChoice === 'move') {
    if (reassignTargets(source).length) openReassignPicker(id);
    else appAlert('Aucun exercice compatible', 'Aucun autre exercice ne se note de la même façon.', 'info');
    return;
  }
  if (n && deleteChoice === 'erase') eraseExercise(source);
  else removeExercise(source, !!n);
}

function removeExercise(source, keepHistory) {
  removeFromPrograms(source.id);
  if (keepHistory) state.customExercises = state.customExercises.map(c => (c.id === source.id ? { ...c, hidden: true } : c));
  else dropCustomExercise(source.id);
  applyExerciseChange();
}

function eraseExercise(source) {
  const name = source.name, gone = [];
  state.history = (state.history || []).filter(h => {
    const list = h.exercises || [], kept = list.filter(e => e.name !== name);
    if (kept.length === list.length) return true;
    h.exercises = kept;
    if (!kept.length) gone.push(h.id);
    return !!kept.length;
  });
  gone.forEach(id => { if (id !== undefined && id !== null) rememberDeletedSessionId(id); });
  if (state.lastWeights) delete state.lastWeights[name];
  QuickLogic.MEMORY_KEYS.forEach(k => { const m = (state.quickMemory || {})[k]; if (m) delete m[name]; });
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY));
    if (d && d.exercises) { d.exercises = d.exercises.filter(e => e.name !== name); localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); }
  } catch (e) { /* brouillon : facultatif */ }
  if (gone.length) { getPrograms().forEach(p => { if (!isLibre(p)) p.nextKey = nextKeyFromHistory(p); }); syncNextType(); }
  removeExercise(source, false);
  if (gone.length) backupToDrive({ autoReconnect: false }); // la sauvegarde Drive perd aussi ces séances
}

function confirmCustomExercise() {
  if (!persoForm) return;
  const editId = persoForm.editId, revive = persoForm.revive;
  if (!editId && !addSheet) return;
  const name = cleanExerciseName(persoForm.name);
  if (!name || name in {}) { appAlert('Il manque le nom', 'Donne un nom à ton exercice.', 'warn'); return; }
  const twin = findExerciseByName(name);
  if (twin && twin.id !== editId) { appAlert('Nom déjà pris', 'Un exercice porte déjà ce nom : choisis-le dans la liste.', 'warn'); return; }
  if (!persoForm.group) { appAlert('Il manque la catégorie', 'Choisis une catégorie pour ton exercice.', 'warn'); return; }
  // 1.8.194 : un cardio enregistre la pause affichée (la musculation ne l'enregistre que réglée à la main)
  const rest = persoForm.group === 'Cardio' ? customRestShown() : persoForm.rest;
  const c = cleanCustomExercise({ ...persoForm, rest, name, id: editId || newCustomId() });
  if (revive) {
    saveCustomEdit(c);
    pickAddExercise(c.id);
    addSheet.query = c.name;
    addSheet.filter = 'Tous';
  } else if (editId) {
    saveCustomEdit(c);
  } else {
    state.customExercises = [...(state.customExercises || []), c];
    registerCustomExercise(c);
    saveState();
    pickAddExercise(c.id);
    addSheet.query = name;
    addSheet.filter = 'Tous';
  }
  backToAddSheet();
}

// 1.8.211 : saisie du nom (CSP stricte : plus d'affectation écrite dans le HTML)
function setCustomName(v) { if (persoForm) persoForm.name = v; }
