// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Onglet Progression : filtres et courbes (ancienne section 12 de app.js) — sorti de app.js tel quel en 1.8.90 (co-auteur : Claude), aucun changement de fonctionnement.
// Chargé juste après app.js (index.html) ; fonctions et variables globales, comme dans app.js.

// ============================================================
// 12. ÉCRAN GRAPHIQUES : FILTRES ET COURBES
// ============================================================
// --- Périmètre des statistiques (écrans 25 et 26) ---
// null = élément actif par défaut ; sinon l'identifiant d'un programme / d'une séance libre, ou 'all'
let statsScope = null;

function currentStatsScope() {
  if (statsScope === 'all') return 'all';
  if (statsScope && (getProgram(statsScope) || (state.history || []).some(h => h.programId === statsScope))) return statsScope;
  const active = getActiveProgram();
  return active ? active.id : 'all';
}
function statsHistory(scope = currentStatsScope()) {
  const hist = state.history || [];
  return scope === 'all' ? hist : hist.filter(h => h.programId === scope);
}
function statsScopeIsLibre(scope = currentStatsScope()) {
  if (scope === 'all') return false;
  const p = getProgram(scope);
  if (p) return isLibre(p);
  const h = (state.history || []).find(x => x.programId === scope);
  return !!h && h.kind === 'libre';
}
function statsScopeName(scope = currentStatsScope()) {
  if (scope === 'all') return 'Tous les programmes';
  const p = getProgram(scope);
  if (p) return p.name;
  const h = (state.history || []).slice().reverse().find(x => x.programId === scope);
  return h ? h.programName || 'Programme' : 'Programme';
}
// Lettres de séance du périmètre choisi (A / B, A / … / F) ; aucune pour une séance libre ou « Tous »
function statsLetters(scope = currentStatsScope()) {
  if (scope === 'all' || statsScopeIsLibre(scope)) return [];
  const p = getProgram(scope);
  const keys = new Set(p ? p.sessions.map(x => x.key) : []);
  statsHistory(scope).forEach(h => { if (SESSION_KEYS.includes(h.sessionKey)) keys.add(h.sessionKey); });
  return SESSION_KEYS.filter(k => keys.has(k));
}

// 1.8.46 : le filtre « A / B / C » de la tuile ne propose que les séances déjà faites au moins une fois
function statsFilterLetters(scope = currentStatsScope()) {
  const done = new Set(statsHistory(scope).map(h => h.sessionKey || h.type));
  return statsLetters(scope).filter(k => done.has(k));
}

function statsScopeStatusText(scope) {
  if (scope === 'all') return 'Programmes et séances libres';
  const p = getProgram(scope);
  if (!p) return 'Supprimé · séances conservées';
  if (p.status === 'active') return 'En cours';
  if (isLibre(p)) return 'Séance libre';
  if (p.status === 'new') return 'Pas encore de séance';
  return p.pausedAt ? `En pause depuis le ${formatShortDate(p.pausedAt)}` : 'En pause';
}

// 1.8.69 : statut d'un périmètre en HTML : point vert devant « En cours », « En pause depuis… » en ambre
function statsScopeStatusHtml(scope) {
  const p = scope !== 'all' && getProgram(scope);
  const txt = escapeHtml(statsScopeStatusText(scope));
  if (p && p.status === 'active') return `<span class="prog-dot on"></span>${txt}`;
  if (p && !isLibre(p) && p.status !== 'active' && p.status !== 'new') return `<span class="scope-pause">${txt}</span>`;
  return txt;
}

function renderStatsScopeButton() {
  const btn = document.getElementById('stats-scope-btn');
  if (!btn) return;
  const scope = currentStatsScope();
  const libre = statsScopeIsLibre(scope);
  const active = scope !== 'all' && getProgram(scope) && getProgram(scope).status === 'active';
  btn.innerHTML = `
    <span class="mem-ico${libre ? ' libre' : ''}${scope === 'all' ? ' grid' : ''}">${scope === 'all' ? GRID_SVG : (libre ? '1×' : SWAP_SVG)}</span>
    <span class="scope-text"><span class="scope-name">${escapeHtml(statsScopeName(scope))}</span><span class="scope-sub">${periodTrainingTimeHtml()}</span></span>
    <span class="scope-chevron">${CHEVRON_SVG}</span>`;
  updateHeroTitle();
}

function openStatsScopeSheet() {
  const scope = currentStatsScope();
  const items = [];
  getPrograms().forEach(p => items.push({ id: p.id, name: p.name, libre: isLibre(p), has: statsHistory(p.id).length > 0 }));
  historyProgramList().forEach(x => { if (!getProgram(x.id)) items.push({ id: x.id, name: x.name, libre: statsScopeIsLibre(x.id), has: true }); });
  const row = (it) => {
    const on = it.id === scope;
    return `
      <button type="button" class="restore-item scope-item${on ? ' on' : ''}${it.libre ? ' libre' : ''}" ${it.has ? '' : 'disabled'} onclick="setStatsScope('${escapeHtml(it.id)}')">
        <span class="mem-ico${it.id === 'all' ? ' grid' : ''}">${it.id === 'all' ? GRID_SVG : (it.libre ? '1×' : SWAP_SVG)}</span>
        <span class="restore-text"><span class="restore-name"><b>${escapeHtml(it.name)}</b></span><span class="restore-when">${it.has ? statsScopeStatusHtml(it.id) : 'Pas encore de séance'}</span></span>
        <span class="restore-box round">${on ? CHECK_SVG : ''}</span>
      </button>`;
  };
  openSheet(`<h3 class="sheet-title">Voir les statistiques de</h3><div class="restore-list list-end">${items.map(row).join('')}${row({ id: 'all', name: 'Tous les programmes', has: true })}</div><button type="button" class="btn" onclick="closeSheet()">Fermer</button>`, { tall: true });
}

function setStatsScope(id) {
  recordsBack = 0;
  statsScope = id;
  currentVolumeFilter = 'all';
  updateSessionTypeButton();
  closeSheet();
  keepReadingPlace(() => { populateExerciseSelect(); renderCharts(); });
}

// 1.8.46 : séance choisie dans la tuile de progression (filtre « A / B / C ») → ses exercices seulement
function statsSessionFilterLetter() {
  return currentVolumeFilter === 'type' && statsFilterLetters().includes(currentSessionTypeFilter) ? currentSessionTypeFilter : null;
}
function statsSessionExerciseNames(letter, scope = currentStatsScope()) {
  const names = [];
  const add = n => { n = canonicalExerciseName(n); if (!names.includes(n)) names.push(n); };
  const any = letter === '*'; // '*' : toute la séance libre choisie
  const progs = scope === 'all' ? getPrograms() : [getProgram(scope)].filter(Boolean);
  progs.forEach(p => p.sessions.forEach(s => { if (any || s.key === letter) (s.exercises || []).forEach(e => add(exInfo(e.exId).name)); }));
  statsHistory(scope).forEach(h => { if (any || (h.sessionKey || h.type) === letter) (h.exercises || []).forEach(ex => add(ex.name)); });
  return names;
}
// 1.8.48 : séance libre choisie dans « Voir les statistiques de » → ses exercices et ses passages seulement,
// comme une séance choisie dans la tuile ('*' = toute la séance libre)
function statsFocusLetter() {
  const l = statsSessionFilterLetter();
  if (l) return l;
  return statsScopeIsLibre() ? '*' : null;
}
function statsFocusHistory() {
  const l = statsFocusLetter();
  if (!l) return null;
  return statsHistory().filter(h => l === '*' || (h.sessionKey || h.type) === l);
}
// Après un changement de séance filtrée : listes et graphiques par exercice et cardio suivent
function refreshSessionFilteredCharts() {
  populateExerciseSelect();
  renderExerciseChart();
  renderCardioChart();
}

// Exercices à charge (filtrés selon le scope statistique sélectionné), ceux du programme actif d'abord
function populateExerciseSelect() {
  const select = document.getElementById('exercise-filter');
  if(!select) return;
  const previous = select.value;
  select.innerHTML = '';

  const names = [];
  const add = name => {
    const n = canonicalExerciseName(name);
    const m = exMode(n);
    if ((m === 'weight' || m === 'bw') && !names.includes(n)) names.push(n);
  };
  const letter = statsFocusLetter();
  const card = document.getElementById('exercise-card');
  if (letter) {
    statsSessionExerciseNames(letter).forEach(add);
    names.forEach(exName => { const opt = document.createElement('option'); opt.value = exName; opt.innerText = exName; select.appendChild(opt); });
    if (names.includes(previous)) select.value = previous;
    if (card) card.hidden = names.length === 0; // séance de cardio seul : pas de graphique par exercice
    return;
  }
  if (card) card.hidden = false;
  
  const scope = currentStatsScope();
  if (scope === 'all') {
    // Mode "Tous les programmes" : afficher uniquement les exercices déjà réalisés dans l'historique
    (state.history || []).forEach(h => (h.exercises || []).forEach(ex => { if (!ex.cardio) add(ex.name); }));
  } else {
    // Mode programme/séance spécifique : afficher uniquement les exercices déjà réalisés dans ce scope
    const hist = statsHistory(scope);
    hist.forEach(h => (h.exercises || []).forEach(ex => { if (!ex.cardio) add(ex.name); }));
  }

  names.sort((a, b) => a.localeCompare(b, 'fr'));
  names.forEach(exName => {
    const opt = document.createElement('option');
    opt.value = exName;
    opt.innerText = exName;
    select.appendChild(opt);
  });
  if (names.includes(previous)) select.value = previous;
}

// Filtre unique du graphique « Poids total soulevé » (1.8.148) : un seul bouton qui tourne, à chaque appui :
// toutes les séances, puis chaque séance du programme (A, B, C…), puis de nouveau toutes les séances.
// 1.8.150 : le bloc indigo parle du poids soulevé ou du cardio (deux gélules en haut) ; en cardio, le bouton tournant
// passe de « Kilomètres » à « Durée ».
let heroMode = 'weight';          // 'weight' ou 'cardio'
let heroCardioMetric = 'km';      // 'km' ou 'min'

let heroTotalText = ''; // 1.8.170 : total de la période, posé par renderTonnageChart
function updateHeroTitle() {
  const label = document.querySelector('#tab-progression .hero-label');
  if (label) label.textContent = heroMode === 'cardio' ? (heroCardioMetric === 'km' ? 'Cardio : distance (km)' : 'Cardio : durée (min)') : 'Poids total soulevé' + (heroTotalText ? ' : ' + heroTotalText : ' (kg)'); // 1.7.29 : même titre quel que soit le programme
  document.querySelectorAll('#hero-modes [data-hero]').forEach(b => b.classList.toggle('active', b.dataset.hero === heroMode));
}

function setHeroMode(m) {
  if (m !== 'weight' && m !== 'cardio') return;
  heroMode = m;
  renderCharts();
}

// Cardio d'une séance : kilomètres (mètres des séries cardio réalisées) et minutes
function sessionCardio(h) {
  let m = 0, s = 0;
  (h.exercises || []).forEach(e => {
    if (!exInfo(e.name).cardio) return;
    (e.sets || []).filter(isPerformedCardioSet).forEach(st => { m += Number(st.meters) || 0; s += Number(st.seconds) || 0; });
  });
  return { km: m / 1000, min: s / 60 };
}
function sessionMinutes(h) { const m = /(\d+)\s*min/.exec(h.duration || ''); return m ? Number(m[1]) : 0; }

// 1.8.170 : rangée de boutons sous Poids / Cardio : « Tout », puis une lettre par séance déjà faite (A, B, C…) ;
// en Cardio : « Kilomètres » et « Durée ». (Avant : un seul bouton tournant.)
function updateSessionTypeButton() {
  updateHeroTitle();
  const box = document.getElementById('hero-filters');
  if (!box) return;
  let items;
  if (heroMode === 'cardio') {
    items = [['km', 'Kilomètres', heroCardioMetric === 'km'], ['min', 'Durée', heroCardioMetric === 'min']];
  } else {
    const letters = statsFilterLetters();
    items = letters.length ? [['all', 'Tout', currentVolumeFilter !== 'type']].concat(letters.map(k => [k, k, currentVolumeFilter === 'type' && currentSessionTypeFilter === k])) : [];
  }
  box.hidden = items.length === 0;
  box.innerHTML = items.map(([k, t, on]) => `<button type="button" class="filter-btn${k.length === 1 && heroMode !== 'cardio' ? ' letter' : ''}${on ? ' active' : ''}" data-hero-filter="${escapeHtml(k)}" onclick="setHeroFilter(this.dataset.heroFilter)">${escapeHtml(t)}</button>`).join('');
}

function setHeroFilter(k) {
  if (heroMode === 'cardio') {
    heroCardioMetric = k === 'min' ? 'min' : 'km';
    renderCharts();
    return;
  }
  if (k === 'all') currentVolumeFilter = 'all';
  else if (statsFilterLetters().includes(k)) { currentVolumeFilter = 'type'; currentSessionTypeFilter = k; }
  else return;
  updateSessionTypeButton();
  renderTonnageChart();
  refreshSessionFilteredCharts();
  renderHero(analyzeMonthlyProgress().overallStats); // 1.8.159 : le chiffre suit la séance choisie
}


function setExMetricMode(mode, btn) {
  currentExMetricMode = mode;
  document.getElementById('btn-mode-max').classList.remove('active');
  document.getElementById('btn-mode-vol').classList.remove('active');
  btn.classList.add('active');
  renderExerciseChart();
}

// Axe vertical fixe de la vue « par jour » : le graphique défile, pas les graduations.
// Les graduations sont celles de Chart.js, repositionnées dans une colonne à gauche qui ne défile pas.
function renderFixedYAxis(chart, boxId = 'hero-yaxis', fmt = v => fmtNum(v, { maximumFractionDigits: 2 })) {
  const box = document.getElementById(boxId);
  if (!box) return;
  box.innerHTML = '';
  box.classList.toggle('on', !!chart);
  if (!chart) return;
  const y = chart.scales.y;
  y.ticks.forEach(t => {
    const span = document.createElement('span');
    span.textContent = fmt(t.value);
    span.style.top = y.getPixelForValue(t.value) + 'px';
    box.appendChild(span);
  });
}

function renderTonnageChart() {
  const canvas = document.getElementById('tonnageChart');
  if (!canvas) return;
  const ctx1 = canvas.getContext('2d');
  if (tonnageChart) tonnageChart.destroy();

  const hist = statsHistory();
  if (currentVolumeFilter === 'type' && !statsFilterLetters().includes(currentSessionTypeFilter)) { currentVolumeFilter = 'all'; }
  updateSessionTypeButton();
  const keyOf = e => e.sessionKey || e.type;
  const cardioMode = heroMode === 'cardio';
  const sessions = hist.filter(e => e.date && (cardioMode || currentVolumeFilter !== 'type' || keyOf(e) === currentSessionTypeFilter));
  const valueOf = e => cardioMode ? sessionCardio(e)[heroCardioMetric] : (parseFloat(e.tonnage) || 0);

  // 1.8.164 : périodes fixes (voir heroCalendar) : pas de défilement ; les périodes à venir restent vides ;
  // la tendance ne porte que sur les périodes terminées (la période en cours, pas finie, la fausserait)
  const cal = heroCalendar();
  const labels = cal.map(b => b.label);
  const data = cal.map(() => 0);
  const deloadFlags = cal.map(() => false);
  sessions.forEach(e => {
    const x = dayNumOf(e.date);
    const idx = cal.findIndex(b => x >= b.start && x < b.endEx);
    if (idx < 0) return;
    data[idx] += valueOf(e);
    if (e.isDeload) deloadFlags[idx] = true;
  });
  const shown = data.map((v, i) => (cal[i].future ? null : v));
  const SESSION_DOT = '#fff'; // 1.8.170 : points des séances en blanc (la tendance reste en ambre)
  const TREND_COLOR = '#fbbf24';
  const dotColors = shown.map(v => (v > 0 ? SESSION_DOT : '#fff'));
  const th = cardioMode ? { values: null, pct: null } : heroTrend(cal, data);
  const trend = th.values;
  const idxEl = document.getElementById('hero-index');
  const trLabel = document.getElementById('hero-trend-label');
  if (idxEl && !cardioMode) {
    // 1.8.170 : « Tendance : ↗ +12 % » (↘ si ça baisse, = si ça ne bouge pas), ou « données insuffisantes »
    if (trLabel) trLabel.hidden = false;
    idxEl.className = th.pct === null ? 'hero-index trend-none' : 'hero-index trend';
    idxEl.textContent = th.pct === null ? 'données insuffisantes' : th.pct === 0 ? '= 0 %' : `${th.pct > 0 ? '↗ +' : '↘ '}${th.pct} %`;
  }
  // 1.8.170 : le titre donne le poids cumulé sur la période affichée (en tonnes au-delà de 1000 kg)
  const totalKg = data.reduce((t, v) => t + v, 0);
  heroTotalText = cardioMode ? '' : totalKg > 1000 ? `${fmtNum(totalKg / 1000, { maximumFractionDigits: 1 })} t` : `${Math.round(totalKg).toLocaleString(uiLocale())} kg`;
  updateHeroTitle();
  const spec = { unit: 'x', n: cal.length };
  const lineLabel = cardioMode ? (heroCardioMetric === 'km' ? 'Distance (km)' : 'Durée (min)') : currentVolumeFilter === 'type' ? `Tonnage séance ${currentSessionTypeFilter} (kg)` : 'Tonnage (kg)';
  const onHero = 'rgba(255, 255, 255, 0.8)';
  const wrap = document.getElementById('hero-scroll');
  const inner = document.getElementById('hero-scroll-inner');
  if (wrap && inner) {
    wrap.classList.add('scrollable'); // sert à la marge de l'axe fixe ; la période est entière, il n'y a plus de défilement
    inner.style.width = (wrap.clientWidth || 300) + 'px';
  }
  const manyLabels = cal.length > 7;
  const asBars = statsPeriod === 'week';
  const curIdx = cal.findIndex(b => b.current);
  const watermark = heroWatermark();
  // la période en cours (pas finie) est dessinée plus claire : creuse en courbe, barre translucide en barres
  const curDot = shown.map((v, i) => (i === curIdx && v > 0 ? 'rgba(255, 255, 255, 0.3)' : dotColors[i]));

  tonnageChart = new Chart(ctx1, {
    type: asBars ? 'bar' : 'line',
    data: {
      labels: labels,
      datasets: [asBars ? {
        label: lineLabel,
        data: shown,
        backgroundColor: shown.map((v, i) => (i === curIdx ? 'rgba(255, 255, 255, 0.5)' : 'rgba(255, 255, 255, 0.9)')),
        borderWidth: 0,
        borderRadius: 4,
        borderSkipped: false,
        maxBarThickness: 34,
        categoryPercentage: 0.8,
        barPercentage: 0.9
      } : {
        label: lineLabel,
        data: shown,
        borderColor: '#fff',
        backgroundColor: 'rgba(255, 255, 255, 0.18)',
        borderWidth: 2.5,
        fill: true,
        tension: 0.4,
        cubicInterpolationMode: 'monotone',
        pointBackgroundColor: curDot,
        pointHoverBackgroundColor: curDot,
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        // la courbe s'arrête à la dernière période terminée ; le point de la période en cours reste isolé (non relié)
        segment: { borderColor: c => (c.p1DataIndex === curIdx ? 'transparent' : undefined), backgroundColor: c => (c.p1DataIndex === curIdx ? 'transparent' : undefined) },
        pointRadius: shown.map(v => (v > 0 ? (manyLabels ? 3.5 : 4.5) : 0)), // 1.8.170 : pas de point sans séance, la courbe passe par zéro
        pointHoverRadius: shown.map(v => (v > 0 ? 5.5 : 0))
      }].concat(trend ? [{
        type: 'line', label: 'Tendance', data: trend, borderColor: TREND_COLOR, borderWidth: 2, borderDash: [6, 5],
        pointRadius: 0, pointHoverRadius: 0, fill: false, tension: 0, order: -1, spanGaps: false
      }] : [])
    },
    options: {
      responsive: true,
      maintainAspectRatio: false, // hauteur fixe (210 px, voir .hero-scroll-inner)
      layout: { padding: { left: 0, right: 0, top: 11 } },
      plugins: {
        legend: { display: false },
        tooltip: { filter: item => item.dataset.label !== 'Tendance', callbacks: {
          title: items => cal[items[0].dataIndex].title,
          label: c => cardioMode ? (heroCardioMetric === 'km' ? `${fmtNum(c.parsed.y, { maximumFractionDigits: 1 })} km` : `${Math.round(c.parsed.y)} min`) : `${Math.round(c.parsed.y).toLocaleString(uiLocale())} kg`
        } }
      },
      scales: {
        x: { offset: true, ticks: { color: onHero, font: { size: manyLabels ? 9 : 10 }, maxRotation: 0, minRotation: 0, autoSkip: false, padding: 4.5 },
             grid: { display: true, color: 'rgba(255, 255, 255, 0.1)', offset: false, drawTicks: true, tickLength: 5, tickColor: 'rgba(255, 255, 255, 0.35)' }, border: { display: false } },
        y: { beginAtZero: true, ticks: { color: onHero, maxTicksLimit: 5, display: false }, grid: { color: 'rgba(255, 255, 255, 0.15)' }, border: { display: false } }
      }
    },
    plugins: [deloadMarksPlugin(deloadFlags, '#fff'), {
      // nom de la période en cours en grand, semi-transparent, derrière la courbe
      id: 'heroWatermark',
      beforeDatasetsDraw(ch) {
        const a = ch.chartArea, c = ch.ctx;
        c.save(); c.font = `800 ${Math.round(Math.min(90, a.height * 0.55))}px ${getComputedStyle(document.body).fontFamily}`;
        c.fillStyle = 'rgba(255, 255, 255, 0.13)'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(watermark, (a.left + a.right) / 2, (a.top + a.bottom) / 2); c.restore();
      }
    }, {
      // 1.8.164 : grand indicateur semi-transparent en fond (S50, Déc., Q4, 2026) qui rappelle la période affichée
      id: 'heroWatermark',
      beforeDatasetsDraw(ch) {
        const a = ch.chartArea, c = ch.ctx;
        c.save(); c.font = `800 ${Math.round(Math.min(90, a.height * 0.55))}px ${getComputedStyle(document.body).fontFamily}`;
        c.fillStyle = 'rgba(255, 255, 255, 0.13)'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(heroWatermark(), (a.left + a.right) / 2, (a.top + a.bottom) / 2); c.restore();
      }
    }, {
      // trait vertical en pointillés sur la période en cours (celle qui n'entre pas dans la tendance)
      id: 'heroNow',
      afterDatasetsDraw(ch) {
        if (curIdx < 0) return;
        const x = ch.scales.x.getPixelForValue(curIdx), a = ch.chartArea, c = ch.ctx;
        c.save(); c.setLineDash([4, 4]); c.strokeStyle = 'rgba(255, 255, 255, 0.6)'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(x, a.top); c.lineTo(x, a.bottom); c.stroke(); c.restore();
      }
    }]
  });
  tonnageChart.trendData = trend; tonnageChart.trendPct = th.pct; tonnageChart.watermark = watermark; tonnageChart.heroCal = cal; tonnageChart.sessionDots = shown.map(v => v > 0); // pour les tests
  const unit = cardioMode ? (heroCardioMetric === 'km' ? 'km' : 'min') : 'kg';
  renderFixedYAxis(tonnageChart, 'hero-yaxis', v => (v === 0 ? `0 ${unit}` : fmtNum(v, { maximumFractionDigits: 2 }))); // 1.8.170 : l'unité derrière le 0 de l'axe
}

// 1RM estimé d'une séance (formule d'Epley) : meilleure série de la séance ; null si aucune série valide.
// 1.8.147 : une série de plus de 10 répétitions compte aussi, calculée comme une série de 10.
function estimateOneRepMax(sets) {
  let best = null;
  (sets || []).forEach(s => {
    const w = parseFloat(s.weight) || 0, r = Math.round(parseFloat(s.reps) || 0);
    if (w <= 0 || r < 1) return;
    const reps = Math.min(r, 10);
    const rm = reps === 1 ? w : w * (1 + reps / 30);
    if (best === null || rm > best) best = rm;
  });
  return best === null ? null : Math.round(best * 2) / 2;
}

// Exercice au poids du corps : meilleure série d'une séance = plus fort lest, puis le plus de répétitions à ce lest.
// Une ancienne série sans « lest » (charge totale saisie) compte comme poids du corps seul (lest 0).
function bestBodyweightSet(sets) {
  let best = null;
  (sets || []).forEach(s => {
    const reps = Math.round(parseFloat(s.reps) || 0);
    if (reps <= 0) return;
    const lest = s.lest !== undefined ? (parseFloat(s.lest) || 0) : 0;
    if (!best || lest > best.lest || (lest === best.lest && reps > best.reps)) best = { lest, reps };
  });
  return best;
}

function repsText(n) { return `${n} rép.`; }

function formatKgHalf(v) {
  return fmtNum(Math.round((Number(v) || 0) * 2) / 2, { maximumFractionDigits: 1 }) + ' kg';
}

// 1.8.145 (co-auteur : Claude) : flèches à la suite du choix d'exercice (Progression et Suivi cardio) : précédent / suivant
// dans la liste ; inactives aux deux extrémités.
function stepSelect(selectId, dir, render) {
  const select = document.getElementById(selectId);
  if (!select) return;
  const i = select.selectedIndex + dir;
  if (i < 0 || i >= select.options.length) return;
  select.selectedIndex = i;
  render();
}
function updateSteppers(selectId, prevId, nextId) {
  const select = document.getElementById(selectId);
  const prev = document.getElementById(prevId), next = document.getElementById(nextId);
  if (!select || !prev || !next) return;
  prev.disabled = select.selectedIndex <= 0;
  next.disabled = select.selectedIndex < 0 || select.selectedIndex >= select.options.length - 1;
}
function stepExercise(dir) { stepSelect('exercise-filter', dir, renderExerciseChart); }
function stepCardio(dir) { stepSelect('cardio-filter', dir, renderCardioChart); }
function updateExerciseSteppers() { updateSteppers('exercise-filter', 'exercise-prev', 'exercise-next'); }

function renderExerciseChart() {
  updateExerciseSteppers();
  const canvas = document.getElementById('exerciseChart');
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  if (exerciseChart) exerciseChart.destroy();

  const selectEl = document.getElementById('exercise-filter');
  const selectedEx = selectEl ? selectEl.value : '';
  const isSelected = name => canonicalExerciseName(name) === selectedEx;
  // 1.7.34 : 1RM estimé (Epley : charge × (1 + reps / 30)), meilleure série de 10 répétitions ou moins de la séance ;
  // seulement en « Charge max » et pour les exercices saisis en kg × répétitions
  const showRm = currentExMetricMode !== 'volume' && exInfo(selectedEx).mode === 'weight';
  // 1.7.35 : exercice au poids du corps → « Répétitions » (meilleure série de la séance) au lieu d'une charge plate
  const isBw = exInfo(selectedEx).mode === 'bw';
  const repsMode = isBw && currentExMetricMode !== 'volume';
  // 1.8.111 (co-auteur : Claude) : la courbe ne montre que les séances du programme (ou de la séance) choisi,
  // mais les records (coupe, étoile, légende) se calculent sur tout l'historique, tous programmes confondus.
  const lestData = [];
  const exDeload = []; // 1.8.0 : séances de déload (plume sous le point)
  const maxBtn = document.getElementById('btn-mode-max');
  if (maxBtn) maxBtn.textContent = isBw ? 'Répétitions' : 'Charge max';

  const exSeries = (list, full) => {
    const out = { labels: [], dates: [], ids: [], data: [], rm: [] };
    (list || []).forEach(h => {
      if (!h.exercises) return;
      const exData = mergeExercises(h.exercises).find(e => isSelected(e.name));
      // On ignore les séances où l'exercice n'a pas été réellement fait (séries à 0 kg / 0 rép.)
      // pour ne pas tracer de faux creux à 0 dans la progression.
      const performedSets = (exData && Array.isArray(exData.sets)) ? exData.sets.filter(isPerformedSet) : null;
      const wasPerformed = performedSets ? performedSets.length > 0 : !!(exData && (exData.maxWeight || 0) > 0);
      if (!exData || !wasPerformed) return;
      out.ids.push(h.id);
      if (full) {
        out.labels.push(`${h.type} (${formatDate(h.date)})`);
        out.dates.push(h.date);
        exDeload.push(!!h.isDeload);
      }
      if (currentExMetricMode === 'volume') {
        out.data.push(exData.totalVolume || 0);
      } else if (repsMode) {
        const best = bestBodyweightSet(performedSets || []);
        out.data.push(best ? best.reps : 0);
        if (full) lestData.push(best ? best.lest : 0);
      } else {
        // Charge max calculée sur les séries réellement faites uniquement
        out.data.push(performedSets
          ? Math.max(...performedSets.map(s => parseFloat(s.weight) || 0))
          : (exData.maxWeight || 0));
        if (showRm) out.rm.push(estimateOneRepMax(performedSets));
      }
    });
    return out;
  };
  // 1.8.46 : séance choisie dans la tuile → seulement ses passages ; 1.8.111 : sinon le programme choisi
  const shown = exSeries(statsFocusHistory() || statsHistory(), true);
  const whole = exSeries(state.history, false);
  const labels = shown.labels, chartData = shown.data, dates = shown.dates, rmData = shown.rm;
  // 1.8.148 : la courbe suit la période choisie : un point par jour, semaine ou mois (charge max ou record de la tranche, volume additionné)
  const bx = bucketPoints(dates.map((d, i) => ({ date: d, v: chartData[i], rm: showRm ? rmData[i] : null, lest: repsMode ? lestData[i] : 0, deload: !!exDeload[i] })), g => {
    const rms = g.map(p => p.rm).filter(v => v !== null && v !== undefined);
    const best = g.reduce((a, p) => p.v >= a.v ? p : a);
    return { v: currentExMetricMode === 'volume' ? g.reduce((s, p) => s + p.v, 0) : best.v, rm: rms.length ? Math.max(...rms) : null, lest: best.lest, deload: g.some(p => p.deload) };
  });
  const bData = bx.picked.map(p => p ? p.v : null), bRm = bx.picked.map(p => p ? p.rm : null);
  const bDeload = bx.picked.map(p => !!(p && p.deload)), bLest = bx.picked.map(p => p ? p.lest : 0);
  const toB = i => i >= 0 ? bx.idxOf[i] : -1;

  // Bande ambre : séances du palier en cours pour cet exercice (règle des 4 dernières séances)
  let plateauStart = -1;
  try {
    const plateau = analyzeMonthlyProgress(state.history).plateaus.find(p => isSelected(p.exercise));
    if (plateau) plateauStart = toB(dates.findIndex(d => d >= plateau.sinceDate));
  } catch (e) { plateauStart = -1; }
  const note = document.getElementById('exercise-plateau-note');
  if (note) note.hidden = plateauStart < 0;

  const bandPlugin = {
    id: 'plateauBand',
    beforeDatasetsDraw(chart) {
      if (plateauStart < 0 || !bData.some(v => v !== null)) return;
      const { ctx: c, chartArea, scales } = chart;
      const step = bData.length > 1 ? (scales.x.getPixelForValue(1) - scales.x.getPixelForValue(0)) : 0;
      const left = Math.max(chartArea.left, scales.x.getPixelForValue(plateauStart) - step / 2);
      c.save();
      c.fillStyle = CHART_COLORS.band;
      c.fillRect(left, chartArea.top, chartArea.right - left, chartArea.bottom - chartArea.top);
      c.restore();
    }
  };

  const hasRm = showRm && bRm.some(v => v !== null);
  // 1.8.11 : records de l'exercice (charge max et meilleur 1RM estimé de tout l'historique), dernier en date si égalité
  // 1.8.111 : records de tout l'historique ; la marque ne se pose que si la séance du record est affichée
  const recMaxW = whole.data.length ? Math.max(...whole.data) : null;
  const recMaxIdx = hasRm ? toB(shown.ids.indexOf(whole.ids[whole.data.lastIndexOf(recMaxW)])) : -1;
  const recRmAll = whole.rm.filter(v => v !== null);
  const recRm = recRmAll.length ? Math.max(...recRmAll) : null;
  const recRmIdx = hasRm ? toB(shown.ids.indexOf(whole.ids[whole.rm.lastIndexOf(recRm)])) : -1;
  const hasReps = repsMode && chartData.length > 0;
  const legend = document.getElementById('exercise-legend');
  const rmNote = document.getElementById('exercise-rm-note');
  const bwNote = document.getElementById('exercise-bw-note');
  if (legend) {
    legend.hidden = !(hasRm || hasReps);
    legend.classList.toggle('reps', hasReps);
    if (hasRm) {
      // 1.8.11 : deux records indépendants : charge max (trophée) et meilleur 1RM estimé (étoile).
      // Le 1RM ne vient pas toujours de la séance de la charge max (1.8.147 : les séries au-delà de 10 rép. comptent pour 10).
      document.getElementById('exercise-legend-max-label').textContent = 'Charge max';
      document.getElementById('exercise-legend-rm-label').textContent = '1RM estimé';
      document.getElementById('exercise-legend-max').innerHTML = escapeHtml(formatKgHalf(recMaxW)) + '<span class="ex-legend-mark">' + BADGE_SVG + '</span>';
      document.getElementById('exercise-legend-rm').innerHTML = escapeHtml(formatKgHalf(recRm)) + '<span class="ex-legend-mark star">' + STAR_SVG + '</span>';
    } else if (hasReps) {
      document.getElementById('exercise-legend-max-label').textContent = 'Meilleure série';
      document.getElementById('exercise-legend-rm-label').textContent = 'Record';
      document.getElementById('exercise-legend-max').textContent = repsText(chartData[chartData.length - 1]);
      document.getElementById('exercise-legend-rm').textContent = repsText(Math.max(...whole.data)); // 1.8.111 : record de tout l'historique
    }
  }
  if (rmNote) rmNote.hidden = !hasRm;
  if (bwNote) bwNote.hidden = !hasReps;

  const labelTitle = currentExMetricMode === 'volume' ? 'Volume Cumulé (kg)' : (repsMode ? 'Répétitions' : 'Charge Max (kg)');
  const color = currentExMetricMode === 'volume' ? CHART_COLORS.volume : CHART_COLORS.primary;

  const sbox = periodScrollBox('exercise', bx.buckets.length);
  exerciseChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: bx.buckets.map((b, i) => bucketTick(b, sbox.spec.unit, i === 0)),
      datasets: [{
        label: labelTitle,
        data: bData,
        spanGaps: true,
        borderColor: color,
        backgroundColor: `${color}22`,
        borderWidth: 2.5,
        fill: true,
        tension: 0.2,
        pointRadius: 3
      }].concat(hasRm ? [{
        label: '1RM estimé (kg)',
        data: bRm,
        borderColor: color,
        borderDash: [5, 5],
        borderWidth: 2,
        fill: false,
        tension: 0.2,
        pointRadius: 0,
        pointHitRadius: 8,
        spanGaps: true
      }] : [])
    },
    options: {
      responsive: true,
      maintainAspectRatio: false, // hauteur fixe (--pc-h, voir .pc-scroll-inner)
      layout: { padding: { top: hasRm ? 24 : 6 } }, // 1.8.11 : place pour le trophée et l'étoile
      plugins: {
        legend: { display: false },
        // Poids du corps : « 12 rép. », et le lest quand il y en a un (« 12 rép. · PDC +5 kg »)
        tooltip: { callbacks: Object.assign({ title: items => bucketTitle(bx.buckets[items[0].dataIndex], sbox.spec.unit) },
          repsMode ? { label: c => repsText(c.parsed.y) + (bLest[c.dataIndex] ? ' · ' + lestText(bLest[c.dataIndex]) : '') } : {}) }
      },
      scales: {
        x: periodXScale(sbox, CHART_COLORS.tick),
        y: { beginAtZero: repsMode, ticks: { color: CHART_COLORS.tick, maxTicksLimit: 5, precision: repsMode ? 0 : undefined, display: false }, grid: { color: CHART_COLORS.grid }, border: { display: false } }
      }
    },
    plugins: [bandPlugin, deloadMarksPlugin(bDeload, CHART_COLORS.warn), recordMarksPlugin(recMaxIdx, recRmIdx, CHART_COLORS.trophy)]
  });
  exerciseChart.recordIdx = { max: recMaxIdx, rm: recRmIdx }; // 1.8.111 : pour les tests
  exerciseChart.sessionData = chartData; exerciseChart.sessionRm = rmData; exerciseChart.sessionLabels = labels; // 1.8.148 : un point par séance, pour les tests
  renderFixedYAxis(exerciseChart, 'exercise-yaxis');
  if (sbox.wrap) sbox.wrap.scrollLeft = sbox.wrap.scrollWidth; // on arrive sur la période la plus récente
}

function addWeight() {
  const input = document.getElementById('new-weight');
  const val = parseFloat(input.value);
  if (val) {
    state.weights.push({
      date: new Date().toISOString().slice(0,10),
      weight: val
    });
    saveState();
    input.value = '';
    clearWeightDraft();
    renderCharts();
  }
}

// Suivi cardio : exercices cardio du périmètre choisi (menu), valeur selon l'appareil (allure, vitesse, rythme)
function statsCardioNames(scope = currentStatsScope()) {
  const names = [];
  const add = n => { n = canonicalExerciseName(n); const e = exInfo(n); if (e.cardio && cardioUnit(n) && !names.includes(n)) names.push(n); };
  const letter = statsFocusLetter();
  if (letter) { statsSessionExerciseNames(letter, scope).forEach(add); return names; } // 1.8.46–1.8.48
  const progs = scope === 'all' ? getPrograms() : [getProgram(scope)].filter(Boolean);
  progs.forEach(p => p.sessions.forEach(s => (s.exercises || []).forEach(e => add(exInfo(e.exId).name))));
  statsHistory(scope).forEach(h => (h.exercises || []).forEach(ex => add(ex.name)));
  return names;
}

function renderCardioChart() {
  const canvas = document.getElementById('cardioChart');
  if (!canvas) return;
  if (cardioChart) { cardioChart.destroy(); cardioChart = null; }
  const card = document.getElementById('cardio-card');
  const select = document.getElementById('cardio-filter');
  const names = statsCardioNames();
  if (card) card.hidden = names.length === 0;
  if (!names.length) return;
  if (select) {
    const prev = select.value;
    select.innerHTML = names.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)} · ${cardioUnit(n).suffix}</option>`).join('');
    select.value = names.includes(prev) ? prev : names[0];
    select.hidden = names.length < 2;
    const picker = document.getElementById('cardio-picker');
    if (picker) picker.hidden = names.length < 2; // un seul exercice cardio : ni choix ni flèches
    updateSteppers('cardio-filter', 'cardio-prev', 'cardio-next');
  }
  const name = select && select.value ? select.value : names[0];
  const unit = cardioUnit(name);
  // 1.8.112 (co-auteur : Claude) : chaque point = la meilleure série de la séance (règle des records, recordRule) ;
  // la coupe marque la séance qui détient le record de tout l'historique, tous programmes confondus, si elle est affichée.
  const rule = recordRule(name, true);
  const bestOf = h => {
    const sets = [];
    (h.exercises || []).forEach(e => { if (sameExercise(e.name, name) && Array.isArray(e.sets)) sets.push(...e.sets.filter(isPerformedCardioSet)); });
    return sets.length ? recordBest(rule, sets) : 0;
  };
  const points = [];
  (statsFocusHistory() || statsHistory()).forEach(h => { // 1.8.46–1.8.48 : séance choisie → ses passages seulement
    const v = bestOf(h);
    if (v > 0 && h.date) points.push({ id: h.id, date: h.date, v, deload: !!h.isDeload });
  });
  points.sort((a, b) => new Date(a.date) - new Date(b.date));
  let rec = null;   // record de tout l'historique : { id, v } (le plus récent en cas d'égalité)
  (state.history || []).slice().sort((a, b) => new Date(a.date) - new Date(b.date)).forEach(h => {
    const v = bestOf(h);
    if (v > 0 && (!rec || v === rec.v || (rule.lower ? v < rec.v : v > rec.v))) rec = { id: h.id, v };
  });
  const recIdx = rec ? points.findIndex(p => p.id === rec.id && p.v === rec.v) : -1;
  const legend = document.getElementById('cardio-legend');
  if (legend) {
    legend.hidden = !rec || !points.length;
    if (rec) document.getElementById('cardio-legend-rec').innerHTML = escapeHtml(`${unit.fmt(rec.v)} ${unit.suffix}`) + '<span class="ex-legend-mark">' + BADGE_SVG + '</span>';
  }
  const empty = document.getElementById('cardio-empty');
  if (empty) {
    empty.hidden = points.length > 0;
    empty.textContent = `Pas encore de séance avec « ${name} ». ${unit.label === 'Allure' ? `L'allure ${unit.suffix} s'affichera ici (plus bas = plus rapide).` : `${unit.label === 'Vitesse' ? 'La vitesse' : 'Le rythme'} (${unit.suffix}) s'affichera ici.`}`;
  }
  canvas.hidden = points.length === 0;
  const pcBox = document.getElementById('cardio-pc');
  if (pcBox) pcBox.hidden = points.length === 0;
  const cur = document.getElementById('cardio-current');
  if (cur) cur.textContent = points.length ? unit.fmt(points[points.length - 1].v) : '–';
  const unitEl = document.getElementById('cardio-unit');
  if (unitEl) unitEl.textContent = `${unit.suffix} · ${name}`;
  if (!points.length) return;
  // 1.8.148 : un point par tranche de la période (la meilleure série de la tranche, selon la règle des records)
  const bx = bucketPoints(points, g => g.reduce((a, p) => (rule.lower ? p.v < a.v : p.v > a.v) ? p : a));
  const sbox = periodScrollBox('cardio', bx.buckets.length);
  cardioChart = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels: bx.buckets.map((b, i) => bucketTick(b, sbox.spec.unit, i === 0)),
      datasets: [{
        label: `${unit.label} (${unit.suffix})`,
        data: bx.picked.map(p => p ? Math.round(p.v * 10) / 10 : null),
        spanGaps: true,
        borderColor: CHART_COLORS.success,
        backgroundColor: CHART_COLORS.success + '22',
        borderWidth: 2.5, pointRadius: 3, fill: true, tension: 0.2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 24 } }, // 1.8.112 : place pour la coupe du record
      plugins: { legend: { display: false }, tooltip: { callbacks: { title: items => bucketTitle(bx.buckets[items[0].dataIndex], sbox.spec.unit), label: c => `${unit.fmt(c.parsed.y)} ${unit.suffix}` } } },
      scales: {
        x: periodXScale(sbox, CHART_COLORS.tick),
        y: { ticks: { color: CHART_COLORS.tick, maxTicksLimit: 5, display: false }, grid: { color: CHART_COLORS.grid }, border: { display: false } }
      }
    },
    plugins: [deloadMarksPlugin(bx.picked.map(p => !!(p && p.deload)), CHART_COLORS.warn), recordMarksPlugin(recIdx >= 0 ? bx.idxOf[recIdx] : -1, -1, CHART_COLORS.trophy)]
  });
  cardioChart.recordIdx = recIdx >= 0 ? bx.idxOf[recIdx] : -1; // 1.8.112 : pour les tests
  cardioChart.sessionData = points.map(p => Math.round(p.v * 10) / 10); // 1.8.148 : un point par séance, pour les tests
  renderFixedYAxis(cardioChart, 'cardio-yaxis', v => unit.fmt(v));
  if (sbox.wrap) sbox.wrap.scrollLeft = sbox.wrap.scrollWidth;
}

function renderCharts() {
  renderPeriodBar();
  renderStatsScopeButton();
  updateSessionTypeButton();
  renderTonnageChart();
  renderExerciseChart();
  renderCardioChart();
  renderProgressAnalysis();

  const canvas = document.getElementById('weightChart');
  if(!canvas) return;
  const ctx2 = canvas.getContext('2d');
  if (weightChart) weightChart.destroy();

  const wcur = document.getElementById('weight-current');
  if (wcur) {
    const last = state.weights && state.weights.length ? state.weights[state.weights.length - 1].weight : null;
    wcur.textContent = last === null ? '–' : last;
  }

  // 1.8.148 : un point par tranche de la période (la dernière pesée de la tranche)
  const wx = bucketPoints((state.weights || []).filter(w => w.date).slice().sort((a, b) => String(a.date).localeCompare(String(b.date))), g => g[g.length - 1]);
  const sbox = periodScrollBox('weight', wx.buckets.length);
  weightChart = new Chart(ctx2, {
    type: 'line',
    data: {
      labels: wx.buckets.map((b, i) => bucketTick(b, sbox.spec.unit, i === 0)),
      datasets: [{
        label: 'Poids (kg)',
        data: wx.picked.map(p => p ? p.weight : null),
        spanGaps: true,
        borderColor: CHART_COLORS.success,
        backgroundColor: CHART_COLORS.success + '22',
        borderWidth: 2.5,
        pointRadius: 3,
        fill: true,
        tension: 0.2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 6 } },
      plugins: { legend: { display: false }, tooltip: { callbacks: { title: items => bucketTitle(wx.buckets[items[0].dataIndex], sbox.spec.unit) } } },
      scales: {
        x: periodXScale(sbox, CHART_COLORS.tick),
        y: { ticks: { color: CHART_COLORS.tick, maxTicksLimit: 5, display: false }, grid: { color: CHART_COLORS.grid }, border: { display: false } }
      }
    }
  });
  renderFixedYAxis(weightChart, 'weight-yaxis');
  if (sbox.wrap) sbox.wrap.scrollLeft = sbox.wrap.scrollWidth;
}
