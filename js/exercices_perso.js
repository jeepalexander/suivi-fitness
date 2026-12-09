// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// ============================================================
// EXERCICES PERSONNALISÉS (co-auteur : Claude)
// Un exercice absent du catalogue se crée depuis la recherche d'« Ajouter un exercice ». Il est rangé dans
// state.customExercises (sauvegardes, Google Drive et partage de programme compris) et ajouté au CATALOGUE en
// mémoire : le reste de l'app le traite comme les autres. Identifiants à partir de 100000, tirés au hasard.
// Non comptés dans la carte « Muscles travaillés » (MUSCLES_PAR_EXERCICE).
// ============================================================
const CUSTOM_MIN_ID = 100000;
const CUSTOM_NAME_MAX = 32;
const CUSTOM_GROUPS = ['Pectoraux', 'Dos', 'Épaules', 'Jambes', 'Bras', 'Abdos', 'Cardio'];
const CUSTOM_MODES = [['weight', 'Charge × reps'], ['bw', 'Poids du corps'], ['reps', 'Reps'], ['time', 'Durée']];
const CUSTOM_CARDIO_MODES = [['time', 'Durée'], ['dist', 'Durée + distance'], ['floors', 'Durée + étages']];
const CUSTOM_UNITS = [['kmh', 'km/h'], ['pacekm', 'Allure /km'], ['pace500', 'Allure /500 m']];

// Le nom finit dans des attributs et des liens : pas de balise, de guillemet ni d'apostrophe droite
function cleanExerciseName(v) {
  return String(v == null ? '' : v).replace(/'/g, '’').replace(/[<>"`\\&]/g, '').replace(/\s+/g, ' ').trim().slice(0, CUSTOM_NAME_MAX).trim();
}

// Fiche enregistrée { id, name, group, mode, poly, unit } vérifiée champ par champ ; null si elle est inutilisable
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
  if (mode === 'floors') out.unit = 'floorsmin';
  if (mode === 'dist') out.unit = CUSTOM_UNITS.some(u => u[0] === x.unit) ? x.unit : 'kmh';
  return out;
}

// La fiche complète, avec les réglages par défaut (séries, répétitions, repos)
function customCatalogueEntry(c) {
  const base = { ...c, custom: true, gear: ['salle'] };
  if (c.group === 'Cardio') return { ...base, cardio: true, sets: 1, reps: '', rest: 0 };
  if (c.mode === 'time') return { ...base, sets: 3, reps: '20–45 s', rest: 60 };
  return { ...base, sets: 3, reps: c.poly ? '8–12' : '10–15', rest: c.poly ? 120 : 90 };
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
  return (state.customExercises || []).filter(c => ids.has(c.id)).map(c => [c.id, c.name, c.group, c.mode, c.poly ? 1 : 0, c.unit || '']);
}
function readSharedCustomExercises(rows) {
  const map = new Map();
  (Array.isArray(rows) ? rows : []).slice(0, 60).forEach(r => {
    const c = Array.isArray(r) && cleanCustomExercise({ id: r[0], name: r[1], group: r[2], mode: r[3], poly: !!r[4], unit: r[5] });
    if (c) map.set(c.id, c);
  });
  return map;
}
// À l'ajout d'un programme reçu : un exercice du même nom est repris, sinon il est créé ici
function adoptSharedCustomExercises(program) {
  const ids = {};
  (program.custom || []).forEach(c => {
    const same = findExerciseByName(c.name);
    if (same) { ids[c.id] = same.id; return; }
    const copy = { ...c, id: CATALOGUE_BY_ID[c.id] ? newCustomId() : c.id };
    ids[c.id] = copy.id;
    state.customExercises = [...(state.customExercises || []), copy];
    registerCustomExercise(copy);
  });
  program.sessions.forEach(s => s.exercises.forEach(e => { if (ids[e.exId]) e.exId = ids[e.exId]; }));
}

// --- Écran « Nouvel exercice » (dans le volet « Ajouter à la séance ») ---
let persoForm = null; // { name, group, poly, mode, unit }

function createButtonHtml(asked) {
  const name = cleanExerciseName(asked);
  if (!name || findExerciseByName(name)) return '';
  return `<button type="button" class="btn perso-create" onclick="openCustomForm()">Créer « ${escapeHtml(name)} »</button>`;
}

function openCustomForm() {
  if (!addSheet) return;
  const group = CUSTOM_GROUPS.includes(addSheet.filter) ? addSheet.filter : '';
  persoForm = { name: cleanExerciseName(addSheet.query), group, poly: false, mode: group === 'Cardio' ? 'dist' : 'weight', unit: 'kmh' };
  openSheet(customFormHtml(), { update: true });
}

function customChipsHtml(field, options) {
  return `<div class="perso-chips" role="radiogroup">${options.map(([v, label]) =>
    `<button type="button" role="radio" aria-checked="${persoForm[field] === v}" class="filter-btn${persoForm[field] === v ? ' active' : ''}" data-v="${v}" onclick="setCustomField('${field}', this.dataset.v)">${label}</button>`).join('')}</div>`;
}

function customFormHtml() {
  const f = persoForm, cardio = f.group === 'Cardio';
  return `
    <div class="sheet-head"><h3 class="sheet-title">Nouvel exercice</h3></div>
    <div class="add-list perso-form" id="perso-form">
      <p class="perso-label">Nom</p>
      <label class="add-search perso-name"><input id="perso-name" type="text" maxlength="${CUSTOM_NAME_MAX}" autocomplete="off" aria-label="Nom de l’exercice" value="${escapeHtml(f.name)}" oninput="persoForm.name = this.value"></label>
      <p class="perso-label">Catégorie</p>
      ${customChipsHtml('group', CUSTOM_GROUPS.map(g => [g, g]))}
      ${cardio ? '' : `<div class="perso-check">${aideOptHtml({ title: 'Polyarticulaire', sub: 'Au moins deux articulations en mouvement', on: f.poly, multi: true, onclick: 'setCustomField(\'poly\')' })}</div>`}
      <p class="perso-label">Tu notes</p>
      ${customChipsHtml('mode', cardio ? CUSTOM_CARDIO_MODES : CUSTOM_MODES)}
      ${cardio && f.mode === 'dist' ? `<p class="perso-label">Résultat affiché</p>${customChipsHtml('unit', CUSTOM_UNITS)}` : ''}
    </div>
    <div class="sheet-actions">
      <button type="button" class="btn" onclick="confirmCustomExercise()">Créer et ajouter</button>
      <button type="button" class="btn btn-secondary" onclick="backToAddSheet()">Annuler</button>
    </div>`;
}

function setCustomField(field, value) {
  if (!persoForm) return;
  if (field === 'poly') persoForm.poly = !persoForm.poly;
  else {
    const wasCardio = persoForm.group === 'Cardio';
    persoForm[field] = value;
    // Passer de la musculation au cardio (ou l'inverse) change les saisies proposées
    if (field === 'group' && wasCardio !== (value === 'Cardio')) persoForm.mode = value === 'Cardio' ? 'dist' : 'weight';
  }
  const box = document.getElementById('perso-form');
  const top = box ? box.scrollTop : 0;
  openSheet(customFormHtml(), { update: true });
  const again = document.getElementById('perso-form');
  if (again) again.scrollTop = top;
}

// Retour à la liste, avec la recherche, le filtre et les cases déjà cochées
function backToAddSheet() {
  persoForm = null;
  if (!addSheet) return;
  openSheet(addSheetHtml(), { update: true });
  bindAddSheet();
  const search = document.getElementById('add-search');
  if (search) search.value = addSheet.query;
  document.querySelectorAll('.add-chips .filter-btn').forEach(x => x.classList.toggle('active', x.dataset.f === addSheet.filter));
  refreshAddSheet();
}

function confirmCustomExercise() {
  if (!persoForm || !addSheet) return;
  const name = cleanExerciseName(persoForm.name);
  if (!name || name in {}) { appAlert('Il manque le nom', 'Donne un nom à ton exercice.', 'warn'); return; }
  if (findExerciseByName(name)) { appAlert('Nom déjà pris', 'Un exercice porte déjà ce nom : choisis-le dans la liste.', 'warn'); return; }
  if (!persoForm.group) { appAlert('Il manque la catégorie', 'Choisis une catégorie pour ton exercice.', 'warn'); return; }
  const c = cleanCustomExercise({ ...persoForm, name, id: newCustomId() });
  state.customExercises = [...(state.customExercises || []), c];
  registerCustomExercise(c);
  saveState();
  addSheet.selected.add(c.id);
  addSheet.query = name;
  addSheet.filter = 'Tous';
  backToAddSheet();
}
