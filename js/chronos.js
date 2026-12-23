// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Chronos (repos, durée de séance) et brouillon de séance (anciennes sections 7 et 8 de app.js) — sorti de app.js tel quel en 1.8.90 (co-auteur : Claude), aucun changement de fonctionnement.
// Chargé juste après app.js (index.html) ; fonctions et variables globales, comme dans app.js.

// ============================================================
// 7. CHRONOS : REPOS ET DURÉE DE SÉANCE
// ============================================================
function playBeep() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.type = 'sine';
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.15);
      }, i * 250);
    }
  } catch (e) {
    console.log("Audio non supporté");
  }
}

function updateTimerDisplay(seconds) {
  const display = document.getElementById('timer-display');
  if(!display) return;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  display.innerText = `${m}:${s < 10 ? '0' : ''}${s}`;
  const btn = document.getElementById('timer-btn');
  if (btn) btn.removeAttribute('aria-label'); // le décompte affiché suffit
}

// ------------------------------------------------------------
// 1.8.261 (co-auteur : Claude) : pause dans le bandeau. Le chrono (#timer-btn) garde son fonctionnement ; la gélule
// #rest-pill s'ouvre par-dessus le bandeau pendant le décompte, passe au rouge à la fin, puis se rétracte au bout de 3 s
// dans le bouton « GO ! » (inchangé). Toucher la gélule = toucher le bouton (arrêter la pause, ou effacer « GO ! »).
// ------------------------------------------------------------
const restPill = { state: 'closed', timers: [], anims: [] };

function restPillReduced() {
  return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function restPillEls() {
  const pill = document.getElementById('rest-pill');
  return { pill, wp: pill ? pill.closest('.workout-progress') : null, btn: document.getElementById('timer-btn') };
}

function restPillClear() {
  restPill.timers.forEach(clearTimeout); restPill.timers = [];
  restPill.anims.forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } }); restPill.anims = [];
}

// Gélule ouverte : rognure ronde à la place du bouton de pause (à droite), pour l'ouverture et le retour
function restPillButtonClip(wp, btn) {
  const top = btn.offsetTop, left = btn.offsetLeft, bottom = Math.max(0, wp.offsetHeight - top - btn.offsetHeight);
  const right = Math.max(0, wp.offsetWidth - left - btn.offsetWidth);
  return `inset(${top}px ${right}px ${bottom}px ${left}px round 999px)`;
}

// Trait vert : rectangle arrondi de la taille de la gélule ; la part restante finit en haut au milieu
function restPillRing(fraction) {
  const { pill } = restPillEls();
  if (!pill) return;
  const bar = pill.querySelector('.rp-bar');
  const sw = 6, W = pill.offsetWidth - sw, H = pill.offsetHeight - sw;
  if (W <= 0 || H <= 0) return;
  const r = H / 2;
  bar.setAttribute('x', sw / 2); bar.setAttribute('y', sw / 2); bar.setAttribute('width', W); bar.setAttribute('height', H);
  bar.setAttribute('rx', r); bar.setAttribute('stroke-width', sw);
  const per = 2 * (W - 2 * r) + 2 * Math.PI * r;
  const s0 = (W / 2 - r) / per * 100;                // haut, au milieu (le tracé commence après l'arrondi de gauche)
  const rem = Math.max(0, Math.min(1, fraction)) * 100;
  bar.setAttribute('stroke-dasharray', `${rem} ${100 - rem}`);
  bar.setAttribute('stroke-dashoffset', String(-(s0 + 100 - rem)));
}

function restPillTick(fraction, seconds) {
  if (restPill.state !== 'open') return;
  const num = document.getElementById('rest-pill-num');
  if (num) num.textContent = formatRestDuration(seconds);
  restPillRing(fraction);
}

function restPillOpen(fraction, seconds) {
  const { pill, wp, btn } = restPillEls();
  if (!pill || !wp) return;
  const wasClosed = restPill.state === 'closed';
  restPillClear();
  pill.className = 'rest-pill';
  pill.hidden = false;
  wp.classList.add('rest-open');
  if (btn) btn.inert = true;
  restPill.state = 'open';
  restPillTick(fraction, seconds);
  if (wasClosed && !restPillReduced() && pill.animate && btn && btn.offsetWidth) {
    restPill.anims.push(pill.animate([{ clipPath: restPillButtonClip(wp, btn), opacity: 0 }, { opacity: 1, offset: 0.3 }, { clipPath: 'inset(0px 0px 0px 0px round 999px)', opacity: 1 }],
      { duration: 500, easing: 'cubic-bezier(.2,.8,.2,1)' }));
    pill.querySelectorAll('.rp-ring, .rp-lab, .rp-num').forEach(x => restPill.anims.push(x.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], { duration: 500 })));
  }
}

function restPillClose() {
  const { pill, wp, btn } = restPillEls();
  restPillClear();
  restPill.state = 'closed';
  if (pill) { pill.hidden = true; pill.className = 'rest-pill'; }
  if (wp) wp.classList.remove('rest-open');
  if (btn) btn.inert = false;
}

// Fin du décompte : les vagues montent et remplissent la gélule en passant du vert au rouge, puis « On continue –
// série suivante » (nuées rouges arrêtées au bout de 3 s), puis la gélule se rétracte dans le bouton « GO ! ».
function restPillFinish() {
  const { pill, wp, btn } = restPillEls();
  if (!pill || restPill.state !== 'open') { restPillClose(); return; }
  restPillClear();
  restPill.state = 'red';
  const reduced = restPillReduced() || !pill.animate;
  const later = (fn, ms) => restPill.timers.push(setTimeout(fn, ms));
  const showGo = () => {
    restPill.anims.forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } }); restPill.anims = [];
    pill.className = 'rest-pill go entre';
    void pill.offsetWidth;
    pill.classList.remove('entre');
    later(() => pill.classList.add('calme'), 3000);
    later(retract, 3000);
  };
  const retract = () => {
    if (restPill.state !== 'red') return;
    if (reduced || !btn || !btn.offsetWidth) { restPillClose(); return; }
    restPill.state = 'closing';
    if (btn) btn.inert = false;
    wp.classList.remove('rest-open');
    const a = pill.animate([{ clipPath: 'inset(0px 0px 0px 0px round 999px)', opacity: 1 }, { opacity: 1, offset: 0.6 }, { clipPath: restPillButtonClip(wp, btn), opacity: 0 }],
      { duration: 500, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    restPill.anims.push(a);
    restPill.anims.push(pill.querySelector('.rp-go').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }));
    a.onfinish = () => { if (restPill.state === 'closing') restPillClose(); };
  };
  if (reduced) { showGo(); return; }
  const red = getComputedStyle(pill).getPropertyValue('--accent-c').trim() || '#C62B35';
  const D = 900, waves = pill.querySelector('.rp-waves');
  restPill.anims.push(waves.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-58px)' }], { duration: D, easing: 'ease-in-out', fill: 'forwards' }));
  waves.querySelectorAll('i').forEach(w => restPill.anims.push(w.animate([{}, { backgroundColor: 'rgba(31, 157, 92, .6)', offset: 0.35 }, { backgroundColor: 'rgba(240, 140, 60, .85)', offset: 0.7 }, { backgroundColor: red }], { duration: D, fill: 'forwards' })));
  restPill.anims.push(pill.animate([{ backgroundColor: 'transparent' }, { backgroundColor: 'transparent', offset: 0.75 }, { backgroundColor: red }], { duration: D, fill: 'forwards' }));
  pill.querySelectorAll('.rp-ring, .rp-lab, .rp-num').forEach(x => restPill.anims.push(x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D / 2, fill: 'forwards' })));
  later(showGo, D);
}

window.addEventListener('resize', () => { if (restPill.state === 'open') restPillRing(restPill.lastFraction || 0); });

function runRestTimer(endTime) {
  const btn = document.getElementById('timer-btn');
  if (restTimerInterval) clearInterval(restTimerInterval);

  if (btn) {
    btn.className = 'timer-btn running';
    btn.style.setProperty('--progress', '100%');
  }

  const startTime = Date.now();
  const totalDuration = endTime - startTime;
  // 1.8.261 : durée totale gardée pour un retour sur l'app pendant la pause (le trait reprend où il en est)
  const total = parseInt(localStorage.getItem('rest_total_ms'), 10) || totalDuration;
  const fractionAt = now => total > 0 ? Math.max(0, (endTime - now) / total) : 0;
  restPill.lastFraction = fractionAt(startTime);
  restPillOpen(restPill.lastFraction, Math.max(0, Math.ceil((endTime - startTime) / 1000)));

  restTimerInterval = setInterval(() => {
    const now = Date.now();
    const elapsed = now - startTime;
    const secondsRemaining = Math.max(0, Math.floor((endTime - now) / 1000));
    const progressPercent = totalDuration > 0 ? ((totalDuration - elapsed) / totalDuration * 100) : 0;

    updateTimerDisplay(secondsRemaining);
    if (btn) btn.style.setProperty('--progress', `${Math.max(0, progressPercent)}%`);
    restPill.lastFraction = fractionAt(now);
    restPillTick(restPill.lastFraction, Math.max(0, Math.ceil((endTime - now) / 1000)));

    if (secondsRemaining <= 0) {
      clearInterval(restTimerInterval);
      restTimerInterval = null;
      localStorage.removeItem('rest_end_time');
      localStorage.removeItem('rest_total_ms');
      restPillFinish();
      if (btn) {
        btn.className = 'timer-btn finished';
        btn.style.setProperty('--progress', '0%');
      }
      const display = document.getElementById('timer-display');
      if(display) display.innerText = 'GO !';
      playBeep();
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    }
  }, 100);
}

// Repos adapté à l'exercice : durée (s) associée à un exercice, ou repos par défaut
// (repos du catalogue : 3:00 polyarticulaire lourd, 2:00 polyarticulaire, 1:30 isolation, 1:00 abdos / gainage)
function restDurationFor(exName) {
  return activePrescription(exName).rest || REST_DURATION;
}

// Durée du prochain repos : celle de l'exercice actuellement ouvert dans la Séance
function currentRestDuration() {
  const open = document.querySelector('#exercises-list .exercise-item.open');
  return open ? restDurationFor(open.dataset.ex) : REST_DURATION;
}

function formatRestDuration(seconds) {
  const s = seconds % 60;
  return `${Math.floor(seconds / 60)}:${s < 10 ? '0' : ''}${s}`;
}

// Texte du chrono au repos (1.7.18) : « PAUSE / ADAPTATIVE » sur 2 lignes, sans la durée tant que le
// décompte n'est pas lancé ; la durée qui sera lancée (celle de l'exercice ouvert) reste dans l'aria-label.
function restIdleLabel() {
  return 'PAUSE\nADAPTATIVE';
}

function setRestIdleUi(btn, display) {
  if (display) display.innerText = restIdleLabel();
  if (btn) btn.setAttribute('aria-label', `Lancer la pause adaptative (${formatRestDuration(currentRestDuration())})`);
}

// Met à jour le texte du chrono quand l'exercice ouvert change, seulement s'il est au repos
// (jamais pendant un décompte ni sur « GO ! »)
function refreshRestTimerIdle() {
  const btn = document.getElementById('timer-btn');
  const display = document.getElementById('timer-display');
  if (!btn || !display || restTimerInterval) return;
  if (btn.classList.contains('running') || btn.classList.contains('finished')) return;
  setRestIdleUi(btn, display);
}

// Retour à l'état initial du timer de repos (affichage « PAUSE / ADAPTATIVE »)
function resetRestTimerUi() {
  restPillClose();
  const btn = document.getElementById('timer-btn');
  const display = document.getElementById('timer-display');
  if (btn) {
    btn.className = 'timer-btn';
    btn.style.setProperty('--progress', '0%');
  }
  setRestIdleUi(btn, display);
}

function toggleRestTimer() {
  const btn = document.getElementById('timer-btn');
  if (restTimerInterval) {
    // En cours : arrêt et retour à l'état initial
    clearInterval(restTimerInterval);
    restTimerInterval = null;
    localStorage.removeItem('rest_end_time');
    resetRestTimerUi();
  } else if (btn && btn.classList.contains('finished')) {
    // Terminé (« GO ! ») : retour à l'état initial SANS relancer le chrono
    resetRestTimerUi();
  } else {
    startRestTimer();
  }
}

// Lance la pause adaptative (bouton de pause ou série validée)
function startRestTimer() {
  const duration = currentRestDuration();
  const endTime = Date.now() + (duration * 1000);
  localStorage.setItem('rest_end_time', endTime);
  localStorage.setItem('rest_total_ms', duration * 1000);
  updateTimerDisplay(duration);
  runRestTimer(endTime);
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    const savedRestEnd = localStorage.getItem('rest_end_time');
    if (savedRestEnd) {
      const endTime = parseInt(savedRestEnd, 10);
      const now = Date.now();
      
      if (now >= endTime) {
        localStorage.removeItem('rest_end_time');
        localStorage.removeItem('rest_total_ms');
        restPillClose(); // 1.8.261 : pause finie hors de l'app : directement « GO ! », sans la gélule rouge
        updateTimerDisplay(0);
        const btn = document.getElementById('timer-btn');
        if(btn) btn.className = 'timer-btn finished';
        const display = document.getElementById('timer-display');
        if(display) display.innerText = 'GO !';
        playBeep();
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      } else {
        runRestTimer(endTime);
      }
    }
  }
});

function startWorkoutTimer() {
  // En modification d'une séance passée, le chrono ne démarre pas :
  // la durée enregistrée est conservée telle quelle.
  if (editingOriginalId !== null) return;
  if (!workoutTimerInterval) {
    let startTime = localStorage.getItem('workout_start_time');
    if (!startTime) {
      startTime = Date.now();
      localStorage.setItem('workout_start_time', startTime);
    } else {
      startTime = parseInt(startTime, 10);
    }

    const tick = () => {
      const now = Date.now();
      workoutSeconds = Math.max(0, Math.floor((now - startTime) / 1000));

      const m = Math.floor(workoutSeconds / 60);
      const s = workoutSeconds % 60;
      const el = document.getElementById('workout-duration-display');
      // 1.8.251 : pendant une séance lancée, l'horloge commune du menu (refreshNavSeance) écrit cette durée
      if (el && !(typeof seanceInProgress === 'function' && seanceInProgress())) {
        el.innerText = `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
      }
    };
    tick();
    workoutTimerInterval = setInterval(tick, 1000);
  }
  if (typeof refreshNavSeance === 'function') refreshNavSeance(); // 1.8.114 : durée dans le menu
}

function resetWorkoutTimer() {
  if (workoutTimerInterval) {
    clearInterval(workoutTimerInterval);
    workoutTimerInterval = null;
  }
  workoutSeconds = 0;
  localStorage.removeItem('workout_start_time');
  const el = document.getElementById('workout-duration-display');
  if(el) el.innerText = "00:00";
  if (typeof refreshNavSeance === 'function') refreshNavSeance(); // 1.8.114 : « Programmes » revient dans le menu
}

// 1.8.115 (co-auteur : Claude) : écran allumé pendant une séance en cours (Screen Wake Lock API).
// Réglage de l'appareil (comme le petit bonhomme), pas dans les données exportées ; activé par défaut (son choix).
// syncWakeLock() est appelée par refreshNavSeance() (js/programmes.js), donc au début, à la fin ou à
// l'annulation d'une séance et au démarrage ; le navigateur relâche le verrou quand l'app passe en arrière-plan,
// il est repris au retour (visibilitychange).
const WAKELOCK_KEY = 'h49_wakelock';             // 'off' = l'écran se met en veille ; sinon il reste allumé pendant la séance
let wakeLockSentinel = null;
let wakeLockPending = false;
function wakeLockSupported() { return !!(navigator.wakeLock && navigator.wakeLock.request); }
function wakeLockEnabled() {
  try { return localStorage.getItem(WAKELOCK_KEY) !== 'off'; } catch (e) { return true; }
}
function wakeLockActive() { return !!(wakeLockSentinel && !wakeLockSentinel.released); }
async function syncWakeLock() {
  if (!wakeLockSupported()) return;
  const live = typeof seanceInProgress === 'function' && seanceInProgress();
  const want = wakeLockEnabled() && live && !document.hidden;
  if (want && !wakeLockActive() && !wakeLockPending) {
    wakeLockPending = true;
    try {
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', () => { wakeLockSentinel = null; });
    } catch (e) { wakeLockSentinel = null; /* refusé (batterie faible…) : l'écran se met en veille comme avant */ }
    wakeLockPending = false;
    // Séance terminée ou réglage changé pendant la demande : relâcher aussitôt
    if (!(wakeLockEnabled() && seanceInProgress() && !document.hidden)) syncWakeLock();
  } else if (!want && wakeLockActive()) {
    const s = wakeLockSentinel; wakeLockSentinel = null;
    try { await s.release(); } catch (e) { /* déjà relâché */ }
  }
}
function syncWakeLockChoice() {
  const on = wakeLockEnabled(), ok = wakeLockSupported();
  document.querySelectorAll('#wakelock-choice [data-wl-choice]').forEach(btn => {
    const sel = (btn.dataset.wlChoice === 'on') === on;
    btn.classList.toggle('active', sel);
    btn.setAttribute('aria-checked', sel ? 'true' : 'false');
    btn.disabled = !ok;
  });
  const hint = document.getElementById('wakelock-hint');
  if (hint && !ok) hint.textContent = "Ton navigateur ne permet pas de garder l'écran allumé : il se met en veille comme d'habitude.";
}
function setWakeLockPreference(v) {
  try { localStorage.setItem(WAKELOCK_KEY, v === 'on' ? 'on' : 'off'); } catch (e) {}
  syncWakeLockChoice();
  syncWakeLock();
}
document.addEventListener('visibilitychange', () => { syncWakeLock(); });
syncWakeLockChoice();

// Rappels pour la montre (23 déc. 2026, co-auteur : Claude) : un volet après « C'est parti », un autre une fois la séance
// enregistrée, avant « Bravo ! ». Remplacent la phrase fixe en bas de la séance. Réglage de l'appareil, masqués par
// défaut (son choix).
const MONTRE_KEY = 'h49_montre';                 // 'on' = rappels affichés ; sinon masqués
const MONTRE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><path d="M12 8v4l2.8 1.8M8.3 5.4L9 1h6l.7 4.4M8.3 18.6L9 23h6l.7-4.4"/></svg>';
function montreRappels() {
  try { return localStorage.getItem(MONTRE_KEY) === 'on'; } catch (e) { return false; }
}
// Promesse tenue à la fermeture du volet (« OK », voile ou Échap)
function montreRappel(fin) {
  const done = askSheet({
    tone: 'info', icon: MONTRE_SVG, ok: 'OK',
    title: fin ? "N'oublie pas d'arrêter ta montre" : "N'oublie pas de démarrer ta montre",
    text: fin ? 'Ta séance est enregistrée. Arrête aussi le suivi sur ta montre.' : 'Lance le suivi sur ta montre avant ta première série.',
  });
  const sheet = document.querySelector('#ask-overlay .ask-sheet');
  if (sheet) sheet.classList.add('montre-ask');
  return done;
}
function syncMontreChoice() {
  const on = montreRappels();
  document.querySelectorAll('#montre-choice [data-montre-choice]').forEach(btn => {
    const sel = (btn.dataset.montreChoice === 'on') === on;
    btn.classList.toggle('active', sel);
    btn.setAttribute('aria-checked', sel ? 'true' : 'false');
  });
}
function setMontrePreference(v) {
  try { localStorage.setItem(MONTRE_KEY, v === 'on' ? 'on' : 'off'); } catch (e) {}
  syncMontreChoice();
}
syncMontreChoice();

function toggleWorkoutTimer() {
  if (workoutTimerInterval) {
    clearInterval(workoutTimerInterval);
    workoutTimerInterval = null;
  } else {
    startWorkoutTimer();
  }
}

function getFormattedWorkoutDuration() {
  const m = Math.floor(workoutSeconds / 60);
  if (m === 0) return "< 1 min";
  return `${m} min`;
}

// ------------------------------------------------------------
// 1.8.105 (co-auteur : Claude) : cadence (allure, vitesse ou rythme) d'une série cardio validée, sous sa ligne.
// Le chronomètre des machines a été retiré en 1.8.202 (leur écran affiche le temps) : voir js/chrono_tenu.js.
// ------------------------------------------------------------
function refreshCardioCadence() {
  document.querySelectorAll('#exercises-list .cardio-cadence').forEach(el => {
    const row = el.closest('.cardio-pace').previousElementSibling, ex = el.closest('.exercise-item');
    const u = ex ? cardioUnit(ex.dataset.ex) : null;
    el.closest('.cardio-pace').classList.toggle('no-cadence', !u);
    if (!u || !row) return;
    const v = u.value(parseDurationInput(row.querySelector('.weight-input').value), parseCardioAmount(ex.dataset.ex, row.querySelector('.reps-input').value));
    el.querySelector('span').textContent = u.label;
    el.querySelector('b').innerHTML = v > 0 ? `${escapeHtml(u.fmt(v))} <small>${escapeHtml(u.suffix)}</small>` : '–'; // chiffre en grand, unité en petit
  });
}

// ============================================================
// 8. BROUILLON DE SÉANCE
// ============================================================
function readDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY));
    if (d && d.v === 1 && Array.isArray(d.exercises) && (Date.now() - d.updatedAt) < DRAFT_MAX_AGE_MS) return d;
  } catch (e) {}
  return null;
}

function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
  holdClose(); holdMenuClose();
  try { localStorage.removeItem('cardio_chrono'); } catch (e) {} // reste d'avant la 1.8.202
}

function saveDraft() {
  if (draftRestoring || editingOriginalId !== null || !state || !workoutDef) return;
  const items = Array.from(document.querySelectorAll('#exercises-list .exercise-item'));
  if (!items.length) return;

  let dirty = false;
  const exercises = items.map((item, idx) => {
    const rows = Array.from(item.querySelectorAll('.set-row'));
    const defEx = workoutDef.exercises[idx]; // même ordre que l'écran (un exercice peut revenir plusieurs fois)
    if (defEx && rows.length !== defEx.seriesCount) dirty = true;
    return {
      name: item.dataset.ex,
      occ: exOccOf(item.dataset),
      sets: rows.map(row => {
        const w = row.querySelector('.weight-input'), r = row.querySelector('.reps-input');
        const done = row.classList.contains('done');
        const aw = w.classList.contains('active-input'), ar = r.classList.contains('active-input');
        if (done || aw || ar) dirty = true;
        return { w: w.value, r: r.value, done, aw, ar };
      })
    };
  });

  const jour = dayDraftList(); // exercices ajoutés ou remplacés aujourd'hui (js/seance_jour.js)
  if (jour) dirty = true;

  // Formulaire intact : rien à conserver (et on n'écrase pas d'éventuelles nouvelles suggestions)
  if (!dirty) { try { localStorage.removeItem(DRAFT_KEY); } catch (e) {} return; }

  const draft = {
    v: 1,
    type: workoutDef.draftKey,
    updatedAt: Date.now(),
    startedAt: parseInt(localStorage.getItem('workout_start_time'), 10) || null,
    manualOpen: manualOpenExercise === undefined ? null : manualOpenExercise,
    exercises
  };
  if (jour) draft.jour = jour;
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch (e) {}
}

// freshWeights (1.8.245, report ou annulation de la décharge en cours de séance) : une série ni cochée ni
// retouchée prend la charge que le formulaire vient de proposer (charge normale, ou −20 % en décharge), au lieu
// de garder celle du brouillon ; les séries faites et les valeurs saisies à la main restent telles quelles.
function restoreDraft(type, freshWeights = false) {
  const d = readDraft();
  if (!d || d.type !== type) return false;
  const clean = v => String(v == null ? '' : v).replace(/[^0-9.,\-+]/g, '');
  const cleanDuration = v => String(v == null ? '' : v).replace(/[^0-9:.,]/g, '');
  draftRestoring = true;
  try {
    document.querySelectorAll('#exercises-list .exercise-item').forEach(item => {
      const saved = d.exercises.find(e => e.name === item.dataset.ex && exOccOf(e) === exOccOf(item.dataset));
      if (!saved || !Array.isArray(saved.sets) || !saved.sets.length) return;
      const grid = item.querySelector('.sets-grid');
      const mode = exMode(item.dataset.ex);
      const durFirst = mode === 'dist' || mode === 'floors' || mode === 'time';
      const fresh = freshWeights && !durFirst && mode !== 'reps'
        ? [...grid.querySelectorAll('.set-row .weight-input')].map(w => w.value) : null;
      const weightOf = (s, i) => {
        if (!fresh || !fresh.length || s.done || s.aw) return s.w;
        return fresh[Math.min(i, fresh.length - 1)]; // série ajoutée : comme la dernière proposée
      };
      grid.innerHTML = saved.sets.map((s, i) => setRowHtml(item.dataset.ex, i + 1, durFirst ? cleanDuration(s.w) : clean(weightOf(s, i)), clean(s.r))).join('');
      grid.querySelectorAll('.set-row').forEach((row, i) => {
        const s = saved.sets[i];
        const w = row.querySelector('.weight-input'), r = row.querySelector('.reps-input');
        if (s.aw) w.classList.add('active-input');
        if (s.ar) r.classList.add('active-input');
        if (s.done) {
          row.classList.add('done');
          row.querySelector('.btn-check-set').setAttribute('aria-pressed', 'true');
        }
      });
    });
    if (Number.isInteger(d.manualOpen)) manualOpenExercise = d.manualOpen;
    if (d.startedAt) {
      localStorage.setItem('workout_start_time', String(d.startedAt));
      startWorkoutTimer();
    }
  } finally {
    draftRestoring = false;
  }
  return true;
}

// --- Poids corporel (champ de l'onglet Progression) : brouillon séparé de celui de la séance ---
function clearWeightDraft() {
  try { localStorage.removeItem(WEIGHT_DRAFT_KEY); } catch (e) {}
}

// Vide le champ et son brouillon (import d'une sauvegarde, réinitialisation)
function discardWeightInput() {
  const input = document.getElementById('new-weight');
  if (input) input.value = '';
  clearWeightDraft();
}

function saveWeightDraft() {
  const input = document.getElementById('new-weight');
  if (!input) return;
  try {
    if (input.value !== '') {
      localStorage.setItem(WEIGHT_DRAFT_KEY, JSON.stringify({ v: 1, value: input.value, updatedAt: Date.now() }));
    } else if (!(input.validity && input.validity.badInput)) {
      // Champ réellement vidé (et non simple saisie incomplète comme « 72, ») : plus rien à conserver
      localStorage.removeItem(WEIGHT_DRAFT_KEY);
    }
  } catch (e) {}
}

function restoreWeightDraft() {
  const input = document.getElementById('new-weight');
  if (!input || input.value !== '') return;
  try {
    const d = JSON.parse(localStorage.getItem(WEIGHT_DRAFT_KEY));
    if (!d || d.v !== 1 || !((Date.now() - d.updatedAt) < DRAFT_MAX_AGE_MS)) return;
    // Valeur stricte : 1 à 3 chiffres, 2 décimales au plus (virgule → point). Tout le reste est ignoré,
    // jamais « réparé » : un brouillon altéré ne doit rien injecter dans le champ.
    const raw = String(d.value == null ? '' : d.value).trim().replace(',', '.');
    if (/^\d{1,3}(\.\d{1,2})?$/.test(raw) && parseFloat(raw) > 0) input.value = raw;
  } catch (e) {}
}
