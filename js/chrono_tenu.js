// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)

// Chrono des exercices tenus (1.8.202, co-auteur : Claude) : planche, gainage latéral, corde à sauter et exercices
// saisis en « Durée ». La gélule de la série porte « Démarrer » tant qu'aucun temps n'est inscrit. Plein écran :
// décompte de 3 s, durée réglable, son et vibration, 2e côté, temps reporté dans la série. Un chrono mené au bout (les deux côtés s'il y en a) valide la série
// (sa demande) ; arrêté avant, la série reste à cocher.
// Un temps déjà inscrit se touche : volet « Refaire / Corriger le temps / Fermer ».

const HOLD_STEPS = [10, 15, 30, 60];
const HOLD_STEP_KEY = 'h49_hold_step';
const HOLD_PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
let hold = null;          // chrono ouvert en plein écran
let holdTick = null;
let holdAudio = null;
let holdMenuRow = null;

// Bouton de la gélule (appelé par setRowHtml)
function holdButtonHtml(number) {
  return `<button type="button" class="set-input hold-go" aria-label="Série ${number}, démarrer le chronomètre" data-onclick="holdOpen(this)">${HOLD_PLAY_SVG}<span>Démarrer</span></button>`;
}
function holdSyncRow(row) {
  const input = row && row.querySelector('.weight-input');
  if (input && row.querySelector('.hold-go')) row.classList.toggle('has-time', input.value !== '');
}
function holdSyncAll() { document.querySelectorAll('#exercises-list .set-row').forEach(holdSyncRow); }
const holdRowTime = row => parseDurationInput(row.querySelector('.weight-input').value) || 0;

// Durée proposée : le temps déjà inscrit, sinon celui de la série précédente, sinon la suggestion habituelle
function holdTarget(row) {
  const own = holdRowTime(row);
  if (own > 0) return own;
  const prev = row.previousElementSibling;
  if (prev && prev.classList.contains('set-row') && holdRowTime(prev) > 0) return holdRowTime(prev);
  const item = row.closest('.exercise-item'), name = item.dataset.ex, occ = exOccOf(item.dataset);
  const index = Array.from(item.querySelectorAll('.set-row')).indexOf(row);
  const raw = isCardioName(name) ? getSuggestedCardioValues(name, '', undefined, occ).seconds
    : getSuggestedSetValues(name, index, '', defaultRepsFor(name), occ).weight;
  const sec = typeof raw === 'number' ? raw : parseDurationInput(String(raw || ''));
  return sec > 0 ? Math.round(sec) : 30;
}
const holdSidesFor = name => /lat[ée]ral|unilat/i.test(name) ? 2 : 1;
function holdStep() {
  let v = 0;
  try { v = Number(localStorage.getItem(HOLD_STEP_KEY)); } catch (e) {}
  return HOLD_STEPS.includes(v) ? v : 15;
}
const holdStepLabel = s => s === 60 ? '1 min' : `${s} s`;

// Son : le contexte audio doit être créé ou relancé pendant un geste (iPhone)
function holdAudioReady() {
  try {
    if (!holdAudio) holdAudio = new (window.AudioContext || window.webkitAudioContext)();
    if (holdAudio.state === 'suspended') holdAudio.resume();
  } catch (e) { holdAudio = null; }
}
function holdSound(freq, count, length, vibration) {
  if (navigator.vibrate) { try { navigator.vibrate(vibration); } catch (e) {} }
  if (!holdAudio) return;
  try {
    for (let i = 0; i < count; i++) {
      const t = holdAudio.currentTime + i * 0.25;
      const osc = holdAudio.createOscillator(), gain = holdAudio.createGain();
      osc.connect(gain); gain.connect(holdAudio.destination);
      osc.frequency.value = freq; gain.gain.setValueAtTime(0.3, t);
      osc.start(t); osc.stop(t + length);
    }
  } catch (e) {}
}

function holdOpen(el) {
  const row = el.closest('.set-row'), item = el.closest('.exercise-item');
  if (!row || !item) return;
  startWorkoutTimer();
  holdAudioReady();
  const name = item.dataset.ex;
  hold = { row, name, duration: holdTarget(row), done: 0, sides: holdSidesFor(name), side: 1, first: 0, phase: 'ready' };
  let el2 = document.getElementById('hold-screen');
  if (!el2) {
    el2 = document.createElement('div');
    el2.id = 'hold-screen';
    el2.setAttribute('role', 'dialog');
    el2.setAttribute('aria-modal', 'true');
    el2.setAttribute('aria-labelledby', 'hold-title');
    el2.addEventListener('click', holdClick);
    document.body.appendChild(el2);
  }
  holdCountdown();
}
// Temps tenu sur le côté en cours
function holdElapsed() {
  if (!hold) return 0;
  const run = hold.phase === 'run' ? (Date.now() - hold.start) / 1000 : 0;
  return Math.min(hold.duration, Math.max(0, Math.floor(hold.done + run)));
}
// Inscrit le temps dans la série : sur deux côtés, le plus court
function holdReport(sec) {
  if (!(sec > 0) || !hold) return;
  const value = hold.side === 2 && hold.first ? Math.min(hold.first, sec) : sec;
  const input = hold.row.querySelector('.weight-input');
  input.value = formatDurationMS(value);
  holdSyncRow(hold.row);
  markInputActive(input);
}
function holdCountdown() {
  hold.phase = 'count';
  hold.countStart = Date.now();
  hold.count = 3;
  holdSound(660, 1, 0.12, 80);
  holdRender();
  holdLoop();
}
function holdLoop() {
  if (!holdTick) holdTick = setInterval(holdUpdate, 100);
}
function holdStopLoop() { clearInterval(holdTick); holdTick = null; }
function holdUpdate() {
  if (!hold) return holdStopLoop();
  if (hold.phase === 'count') {
    const left = 3 - Math.floor((Date.now() - hold.countStart) / 1000);
    if (left <= 0) {
      hold.phase = 'run'; hold.start = Date.now();
      holdSound(990, 1, 0.3, 200);
      holdRender();
    } else if (left !== hold.count) {
      hold.count = left;
      holdSound(660, 1, 0.12, 80);
      holdRender();
    }
  } else if (hold.phase === 'run') {
    if (holdElapsed() >= hold.duration) return holdFinish();
    holdPaintTime();
  }
}
function holdFinish() {
  holdStopLoop();
  hold.done = hold.duration;
  holdReport(hold.duration);
  holdSound(880, 3, 0.15, [200, 100, 200]);
  if (hold.side < hold.sides) { hold.first = hold.duration; hold.phase = 'sideDone'; }
  else {
    hold.phase = 'finished';
    if (!hold.row.classList.contains('done')) toggleSetDone(hold.row.querySelector('.btn-check-set'));
  }
  holdRender();
}
function holdPaintTime() {
  const screen = document.getElementById('hold-screen');
  const left = hold.duration - holdElapsed();
  const b = screen.querySelector('.hold-ring b'), arc = screen.querySelector('.hold-arc');
  if (b) b.textContent = formatDurationMS(left);
  if (arc) arc.setAttribute('stroke-dasharray', `${100 * left / hold.duration} 100`);
}
function holdRender() {
  const screen = document.getElementById('hold-screen');
  const { phase, side, sides } = hold;
  const step = holdStep(), label = holdStepLabel(step);
  const sub = phase === 'sideDone' ? 'Côté 1 terminé' : phase === 'finished' ? 'Terminé' : sides > 1 ? `Côté ${side} sur 2` : '';
  const btn = (act, text, gray) => `<button type="button" class="btn${gray ? ' btn-secondary' : ''}" data-hold="${act}">${text}</button>`;
  let middle, actions;
  if (phase === 'count') {
    middle = `<div class="hold-count" aria-live="assertive">${hold.count}</div>`;
    actions = btn('cancel', 'Annuler');
  } else {
    const over = phase === 'sideDone' || phase === 'finished';
    middle = `<div class="hold-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" class="hold-track"/><circle cx="50" cy="50" r="47" class="hold-arc" pathLength="100" stroke-dasharray="0 100"/></svg><b></b></div>`;
    if (!over) {
      middle += `<div class="hold-steps" role="radiogroup" aria-label="Pas de réglage">${HOLD_STEPS.map(s => `<button type="button" role="radio" aria-checked="${s === step}" data-hold="step" data-v="${s}">${holdStepLabel(s)}</button>`).join('')}</div>
        <div class="hold-pm"><button type="button" data-hold="minus">− ${label}</button><button type="button" data-hold="plus">+ ${label}</button></div>`;
    }
    if (phase === 'finished') actions = btn('close', 'Fermer');
    else if (phase === 'sideDone') actions = btn('side2', 'Lancer le côté 2') + btn('close', 'Fermer', true);
    else actions = btn(phase === 'run' ? 'pause' : 'go', phase === 'run' ? 'Pause' : phase === 'pause' ? 'Reprendre' : 'Démarrer') + btn('close', 'Fermer', true);
  }
  screen.innerHTML = `<h2 id="hold-title">${escapeHtml(hold.name)}</h2><p class="hold-side">${sub}</p>${middle}<div class="hold-actions">${actions}</div>`;
  screen.classList.add('open');
  if (phase === 'run' || phase === 'pause' || phase === 'ready') holdPaintTime();
  else if (phase !== 'count') screen.querySelector('.hold-ring b').textContent = '0:00';
}
function holdClick(e) {
  const b = e.target.closest('[data-hold]');
  if (!b || !hold) return;
  holdAudioReady();
  const act = b.dataset.hold;
  if (act === 'close') return holdClose();
  if (act === 'cancel') { holdStopLoop(); hold.phase = hold.done ? 'pause' : 'ready'; return holdRender(); }
  if (act === 'go') return holdCountdown();
  if (act === 'side2') { hold.side = 2; hold.done = 0; return holdCountdown(); }
  if (act === 'pause') { hold.done += (Date.now() - hold.start) / 1000; hold.phase = 'pause'; holdStopLoop(); return holdRender(); }
  if (act === 'step') { try { localStorage.setItem(HOLD_STEP_KEY, b.dataset.v); } catch (err) {} return holdRender(); }
  // plus / moins : jamais sous 5 s ni sous le temps déjà tenu
  hold.duration = Math.max(5, holdElapsed() + 1, hold.duration + (act === 'plus' ? 1 : -1) * holdStep());
  holdPaintTime();
}
// Fermeture : un chrono arrêté avant la fin garde le temps réellement tenu
function holdClose() {
  if (!hold) return;
  if (hold.phase === 'run' || hold.phase === 'pause') holdReport(holdElapsed());
  holdStopLoop();
  hold = null;
  const screen = document.getElementById('hold-screen');
  if (screen) { screen.classList.remove('open'); screen.innerHTML = ''; }
}

// ── Temps déjà inscrit (ou série cochée sans temps) ───────────────────────
function holdMenu(row) {
  holdMenuRow = row;
  let ov = document.getElementById('hold-menu');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'hold-menu';
    ov.className = 'sheet-overlay';
    ov.addEventListener('click', holdMenuClick);
    document.body.appendChild(ov);
  }
  const time = row.querySelector('.weight-input').value;
  const name = row.closest('.exercise-item').dataset.ex;
  ov.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="hold-menu-title">
    <h2 class="sheet-title center" id="hold-menu-title">${escapeHtml(name)}</h2>
    <p class="sheet-text center">${time ? escapeHtml(time) : 'Aucun temps pour cette série.'}</p>
    <button type="button" class="btn" data-menu="redo">${time ? 'Refaire' : 'Démarrer'}</button>
    <button type="button" class="btn btn-secondary" data-menu="edit">${time ? 'Corriger le temps' : 'Saisir le temps'}</button>
    <button type="button" class="btn btn-secondary" data-menu="close">Fermer</button>
  </div>`;
  ov.classList.add('open');
}
function holdMenuClose() {
  const ov = document.getElementById('hold-menu');
  if (ov) { ov.classList.remove('open'); ov.innerHTML = ''; }
  holdMenuRow = null;
}
function holdMenuClick(e) {
  const row = holdMenuRow, ov = e.currentTarget;
  const b = e.target.closest('[data-menu]');
  if (!b && e.target !== ov) return;
  const act = b ? b.dataset.menu : 'close';
  e.stopPropagation();
  holdMenuClose();
  if (act === 'redo') return holdOpen(row.querySelector('.hold-go'));
  if (act !== 'edit') return;
  const input = row.querySelector('.weight-input');
  row.classList.add('has-time');
  if (input.readOnly) QuickInput.open(input);
  else { input.dataset.editing = '1'; input.focus(); input.select(); }
}

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (hold) holdClose();
  else if (holdMenuRow) holdMenuClose();
});
// Toucher un temps inscrit ouvre le volet (avant la saisie rapide, qui ignore ces champs)
document.addEventListener('click', e => {
  const input = e.target.closest && e.target.closest('#exercises-list .set-row.hold-row .weight-input');
  if (input && input.value !== '' && !input.dataset.editing) {
    e.preventDefault(); input.blur(); holdMenu(input.closest('.set-row'));
  }
});
document.addEventListener('focusout', e => {
  if (e.target.matches && e.target.matches('#exercises-list .set-row.hold-row .weight-input')) { delete e.target.dataset.editing; holdSyncRow(e.target.closest('.set-row')); }
});
