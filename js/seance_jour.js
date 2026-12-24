// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Ajouter, remplacer ou retirer un exercice pendant la séance, pour la séance du jour seulement (co-auteur : Claude).
// Le programme enregistré n'est jamais modifié : seule la liste du formulaire (workoutDef.exercises) change. Elle est
// gardée dans le brouillon (« jour », js/chronos.js) pour survivre à un rechargement.
// Entrée de la liste : { name, exId, seriesCount, occ } et, si elle a été changée :
//   added : ajoutée aujourd'hui        from : exercice prévu qu'elle remplace { name, exId, sets, occ, kept }
//   (kept : des séries étaient déjà validées, l'exercice prévu est resté juste au-dessus avec elles)

function dayItems() { return Array.from(document.querySelectorAll('#exercises-list .exercise-item')); }
function dayDoneCount(item) { return item.querySelectorAll('.set-row.done').length; }

// Rang libre le plus petit : un exercice déjà présent garde son rang, donc ses charges et son brouillon
function dayFreeOcc(name) {
  const used = new Set(workoutDef.exercises.filter(e => e.name === name).map(exOccOf));
  let occ = 0;
  while (used.has(occ)) occ++;
  return occ;
}

function dayEntry(id, sets, extra) {
  const e = defExercise(id, sets);
  return { ...e, occ: dayFreeOcc(e.name), ...extra };
}

// Liste du jour, telle qu'écrite dans le brouillon ; null quand la séance est celle du programme
function dayDraftList() {
  if (!workoutDef.exercises.some(e => e.added || e.from)) return null;
  return workoutDef.exercises.map(({ name, exId, seriesCount, occ, added, from }) => ({ name, exId, seriesCount, occ: occ || 0, added, from }));
}

// Place de chaque exercice dans la séance du programme ; null = ajouté, remplaçant, ou remplacé après quelques séries
// (leur nombre de séries ne doit pas devenir celui du programme à l'enregistrement, js/seance.js)
function dayPlannedIndexes(def) {
  let n = 0;
  return def.exercises.map((e, i) => {
    if (e.added || (e.from && e.from.kept)) return null;
    const at = n++, next = def.exercises[i + 1];
    return e.from || (next && next.from && next.from.kept) ? null : at;
  });
}

// Remet la liste du jour dans la séance qu'on vient de préparer (rechargement, retour dans la séance, décharge reportée)
function dayRestoreDef(def) {
  const d = readDraft();
  if (!d || d.type !== def.draftKey || !Array.isArray(d.jour) || !d.jour.length) return;
  const info = e => exInfo(CATALOGUE_BY_ID[e.exId] ? e.exId : e.name);
  def.exercises = d.jour.filter(e => e && (CATALOGUE_BY_ID[e.exId] || typeof e.name === 'string')).map(e => {
    const i = info(e), f = e.from;
    const out = { name: i.name, exId: i.id, seriesCount: i.cardio ? 1 : Math.min(30, Math.max(1, parseInt(e.seriesCount, 10) || 1)), occ: exOccOf(e) };
    if (e.added) out.added = true;
    if (f && typeof f.name === 'string') out.from = { name: info(f).name, exId: info(f).id, sets: Math.min(30, Math.max(1, parseInt(f.sets, 10) || 1)), occ: exOccOf(f), kept: !!f.kept };
    return out;
  });
}

// --- Vignette d'un exercice, pendant la séance : fiche, remplacer, remettre ou retirer ---
// Renvoie false quand il n'y a que la fiche à montrer (js/fiches.js l'ouvre alors directement).
function openDayMenu(badge) {
  const item = badge.closest('#exercises-list .exercise-item');
  if (!item || !workoutDef || editingOriginalId !== null) return false;
  const i = dayItems().indexOf(item), e = workoutDef.exercises[i];
  if (!e) return false;
  const canReplace = !e.added && !isExerciseComplete(item);
  if (!canReplace && !e.added && !e.from) return false;
  const tile = (icon, label, onclick, cls = '') => `<button type="button" class="ex-tile${cls}" data-onclick="${onclick}">${icon}<span>${label}</span></button>`;
  openSheet(`
    <h2 class="sheet-title small">${escapeHtml(exLabel(e.name))}</h2>
    <div class="ex-tiles day-tiles">
      ${tile(INFO_SVG, 'Voir la fiche', `dayFiche(${i})`)}
      ${canReplace ? tile(OTHER_SVG, "Remplacer l'exercice", `openDaySwap(${i})`) : ''}
      ${e.added ? tile(MENU_ICONS.out, 'Retirer de la séance', `dayRemove(${i})`, ' danger') : ''}
    </div>
    ${e.from ? `<button type="button" class="btn btn-secondary" data-onclick="dayPutBack(${i})">Remettre « ${escapeHtml(exLabel(e.from.name))} »</button>` : ''}
    <button type="button" class="btn" data-onclick="closeSheet()">Fermer</button>`);
  return true;
}

function dayFiche(i) {
  const e = workoutDef && workoutDef.exercises[i];
  closeSheet();
  if (e) openFiche(e.name);
}

// --- Remplacer ---
// Mêmes équivalents que « Avec notre aide » (tout le matériel) ; un exercice hors de ses familles : ceux de son groupe
function dayEquivalents(e) {
  const p = workoutDef.programId ? getProgram(workoutDef.programId) : null;
  const ans = { gear: 'salle', level: 'mois', goal: (p && p.goal) || 'forme' };
  const eq = aideEquivalents(e.exId, workoutDef, ans);
  if (eq.same.length + eq.zone.length) return eq;
  const here = new Set(workoutDef.exercises.map(x => x.exId)), info = exInfo(e.exId || e.name);
  return { same: [], zone: CATALOGUE.filter(x => !x.hidden && info.group && x.group === info.group && !here.has(x.id)).map(x => x.id) };
}

// Séries données au remplaçant : celles qui restent à faire
function daySetsFor(i, id) {
  const item = dayItems()[i], n = item.querySelectorAll('.set-row').length;
  if (exInfo(id).cardio) return 1;
  if (exInfo(workoutDef.exercises[i].name).cardio) return exInfo(id).sets || 3;
  return Math.max(1, n - dayDoneCount(item));
}

function openDaySwap(i) {
  const e = workoutDef && workoutDef.exercises[i];
  if (!e) return;
  const { same, zone } = dayEquivalents(e);
  if (!same.length && !zone.length) { openDayPicker(i); return; }
  const p = workoutDef.programId ? getProgram(workoutDef.programId) : null;
  const row = id => {
    const info = exInfo(id), n = daySetsFor(i, id);
    const sub = info.cardio ? addMetaText(info) : `${n} série${n > 1 ? 's' : ''} · ${goalPrescription(info, p && p.goal).reps}${info.mode === 'time' ? '' : ' reps'}`;
    return `<button type="button" class="ed-row aide-ex" data-onclick="dayReplace(${i}, ${id})"><span class="ex-icon-badge">${getIcon(id, true)}</span><span class="ed-row-text"><span class="ed-row-name">${escapeHtml(info.name)}</span><span class="ed-row-sub">${escapeHtml(sub)}</span></span><span class="ex-chevron">${CHEVRON_SVG}</span></button>`;
  };
  const part = (title, ids) => (ids.length ? `<h3 class="aide-eq-h">${title}</h3>${ids.map(row).join('')}` : '');
  openSheet(`<div class="sheet-head"><h2 class="sheet-title aide-eq-title">Remplacer « ${escapeHtml(exLabel(e.name))} »</h2>
    <button type="button" class="sheet-close" aria-label="Fermer" data-onclick="closeSheet()">${CLOSE_X_SVG}</button></div>
    <p class="day-sub">${workoutDef.kind === 'libre' ? "Pour aujourd'hui seulement, ta séance enregistrée ne change pas." : "Pour aujourd'hui seulement, ton programme ne change pas."}</p>
    <div class="aide-eq aide-eq-ombre">${part('Même mouvement', same)}${part('Même zone', zone)}</div>
    <div class="sheet-actions"><button type="button" class="btn btn-secondary" data-onclick="openDayPicker(${i})">Voir tous les exercices</button></div>`);
}

// Liste complète (celle de l'éditeur, js/programmes.js) : swap = rang de l'exercice à remplacer, sinon ajout
function openDayPicker(swap = null) {
  if (!workoutDef || editingOriginalId !== null) return;
  if (document.querySelector('#sheet-overlay.open')) closeSheet();
  openAddExercise({ swap });
}

function confirmDayPicker() {
  const { swap } = addSheet.day, ids = Array.from(addSheet.selected);
  closeSheet();
  if (swap === null) dayAdd(ids); else dayReplace(swap, ids[0]);
}

// Après chaque changement : phrase d'échauffement, compteurs, brouillon
function dayChanged(openIdx, scroll) {
  if (openIdx !== undefined) manualOpenExercise = openIdx;
  placeWarmupNote();
  updateSetsProgress();
  saveDraft();
  const item = scroll && dayItems()[openIdx];
  if (item) item.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// La phrase d'échauffement vit dans le premier exercice de force : à sortir avant d'enlever un exercice
function dayDropItem(item) {
  const warm = document.getElementById('warmup-note'), list = document.getElementById('exercises-list');
  if (warm && item.contains(warm)) list.parentElement.insertBefore(warm, list);
  item.remove();
}

function dayReplace(i, id) {
  const item = dayItems()[i], e = workoutDef && workoutDef.exercises[i];
  closeSheet();
  if (!item || !e || !CATALOGUE_BY_ID[id] || e.exId === id) return;
  const done = dayDoneCount(item), sets = daySetsFor(i, id);
  if (!done && e.from && !e.from.kept && e.from.exId === id) { dayPutBack(i); return; }
  if (!done) {
    workoutDef.exercises.splice(i, 1);
    const entry = dayEntry(id, sets, { from: e.from || { name: e.name, exId: e.exId, sets: item.querySelectorAll('.set-row').length, occ: exOccOf(e), kept: false } });
    workoutDef.exercises.splice(i, 0, entry);
    item.before(exerciseItemEl(entry, entry.occ));
    dayDropItem(item);
    dayChanged(i, true);
    return;
  }
  // Séries déjà validées : elles restent sur l'exercice d'origine, le remplaçant prend la suite
  const from = { name: e.name, exId: e.exId, sets: item.querySelectorAll('.set-row').length, occ: exOccOf(e), kept: true };
  item.querySelectorAll('.set-row:not(.done)').forEach(r => r.remove());
  renumberSets(item);
  e.seriesCount = done;
  const entry = dayEntry(id, sets, { from });
  workoutDef.exercises.splice(i + 1, 0, entry);
  item.after(exerciseItemEl(entry, entry.occ));
  dayChanged(i + 1, true);
}

// Des séries validées seraient perdues : on demande avant
async function dayMayDrop(i) {
  const e = workoutDef.exercises[i], n = dayDoneCount(dayItems()[i]);
  if (!n) return true;
  return await askSheet({ tone: 'danger', danger: true, title: `Retirer « ${exLabel(e.name)} » ?`,
    text: n === 1 ? 'Sa série validée ne sera pas enregistrée.' : `Ses ${n} séries validées ne seront pas enregistrées.`, ok: 'Retirer', cancel: 'Annuler' })
    && !!workoutDef && workoutDef.exercises[i] === e;
}

async function dayPutBack(i) {
  const e = workoutDef && workoutDef.exercises[i];
  closeSheet();
  if (!e || !e.from || !await dayMayDrop(i)) return;
  const from = e.from, item = dayItems()[i];
  const j = from.kept ? workoutDef.exercises.findIndex(x => x.name === from.name && exOccOf(x) === from.occ) : -1;
  workoutDef.exercises.splice(i, 1);
  if (j >= 0) { // l'exercice prévu est encore là : il retrouve ses séries restantes
    const old = dayItems()[j], grid = old.querySelector('.sets-grid');
    for (let s = grid.querySelectorAll('.set-row').length + 1; s <= from.sets; s++) grid.insertAdjacentHTML('beforeend', suggestedSetRowHtml(from.name, s, from.occ));
    dayDropItem(item);
    const k = j > i ? j - 1 : j;
    workoutDef.exercises[k].seriesCount = from.sets;
    dayChanged(k, true);
    return;
  }
  const taken = workoutDef.exercises.some(x => x.name === from.name && exOccOf(x) === from.occ);
  const entry = { ...defExercise(from.exId || from.name, from.sets), occ: taken ? dayFreeOcc(from.name) : from.occ };
  workoutDef.exercises.splice(i, 0, entry);
  item.before(exerciseItemEl(entry, entry.occ));
  dayDropItem(item);
  dayChanged(i, true);
}

// --- Ajouter et retirer ---
function dayAdd(ids) {
  const list = document.getElementById('exercises-list');
  ids.filter(id => CATALOGUE_BY_ID[id]).forEach(id => {
    const entry = dayEntry(id, exInfo(id).sets || 3, { added: true });
    workoutDef.exercises.push(entry);
    list.appendChild(exerciseItemEl(entry, entry.occ));
  });
  dayChanged(); // l'exercice ouvert le reste
}

async function dayRemove(i) {
  const e = workoutDef && workoutDef.exercises[i];
  closeSheet();
  if (!e || !e.added || !await dayMayDrop(i)) return;
  workoutDef.exercises.splice(i, 1);
  dayDropItem(dayItems()[i]);
  if (manualOpenExercise === i) manualOpenExercise = undefined;
  else if (manualOpenExercise > i) manualOpenExercise--;
  dayChanged();
}
