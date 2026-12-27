// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Onglet Progression : filtres et courbes (ancienne section 12 de app.js) — sorti de app.js tel quel en 1.8.90 (co-auteur : Claude), aucun changement de fonctionnement.
// Chargé juste après app.js (index.html) ; fonctions et variables globales, comme dans app.js.

// 1.8.234 : toucher un point des courbes (exercice, cardio, poids) sans viser au pixel près.
// La colonne la plus proche du doigt est choisie (n'importe où dans la hauteur), puis, s'il y a deux courbes
// (charge et 1RM), le point le plus proche en hauteur : la bulle montre toujours une seule valeur, comme avant.
if (typeof Chart !== 'undefined' && Chart.Interaction && !Chart.Interaction.modes.colonne) {
  Chart.Interaction.modes.colonne = function (chart, e, options, useFinalPosition) {
    const items = Chart.Interaction.modes.index(chart, e, { intersect: false, axis: 'x' }, useFinalPosition);
    if (items.length < 2) return items;
    const pos = Chart.helpers.getRelativePosition(e, chart);
    return [items.reduce((a, b) => (Math.abs(b.element.y - pos.y) < Math.abs(a.element.y - pos.y) ? b : a))];
  };
}
const TOUCHER_POINT = { mode: 'colonne', intersect: false };

// ============================================================
// 12. ÉCRAN GRAPHIQUES : FILTRES ET COURBES
// ============================================================
// --- Périmètre des statistiques (écrans 25 et 26) ---
// null = élément actif par défaut ; sinon l'identifiant d'un programme / d'une séance libre, ou 'all'
let statsScope = null;
// 1.8.220 : « Méta-analyse » (js/meta.js), choisie dans le même volet ; le programme choisi avant reste gardé pour les autres choix
let metaView = false;
function metaActive() { return metaView && document.body.dataset.tab === 'progression' && typeof renderMeta === 'function' && metaPret().ok; }

// 1.8.183 : tous les filtres de Progression sont mémorisés sur l'appareil (programme, poids/cardio, exercice, cardio, charge/volume)
const FILTRES_KEY = 'h49_filtres';
let savedFilters = (() => { try { const o = JSON.parse(localStorage.getItem(FILTRES_KEY)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } })();
function saveFilters() {
  const sel = id => { const e = document.getElementById(id); return e && e.value ? e.value : undefined; };
  savedFilters = {
    scope: statsScope || undefined, meta: metaView || undefined, hero: heroMode, exMode: currentExMetricMode,
    exercise: sel('exercise-filter') || savedFilters.exercise, cardio: sel('cardio-filter') || savedFilters.cardio
  };
  try { localStorage.setItem(FILTRES_KEY, JSON.stringify(savedFilters)); } catch (e) { /* stockage indisponible : le choix vaut pour cette ouverture */ }
}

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
  if (metaActive()) { renderMetaScopeButton(btn); return; }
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
  const meta = metaActive();
  const row = (it) => {
    const on = !meta && it.id === scope;
    return `
      <button type="button" class="restore-item scope-item${on ? ' on' : ''}${it.libre ? ' libre' : ''}" ${it.has ? '' : 'disabled'} data-id="${escapeHtml(it.id)}" data-onclick="setStatsScope(this.dataset.id)">
        <span class="mem-ico${it.id === 'all' ? ' grid' : ''}">${it.id === 'all' ? GRID_SVG : (it.libre ? '1×' : SWAP_SVG)}</span>
        <span class="restore-text"><span class="restore-name"><b>${escapeHtml(it.name)}</b></span><span class="restore-when">${it.has ? `<span class="scope-time">${periodTrainingTimeHtml(it.id)}</span>` : 'Pas encore de séance'}</span></span>
        <span class="restore-box round">${on ? CHECK_SVG : ''}</span>
      </button>`;
  };
  openSheet(`<h2 class="sheet-title">Voir les statistiques de</h2><div class="restore-list list-end">${items.map(row).join('')}${row({ id: 'all', name: 'Tous les programmes', has: true })}${document.body.dataset.tab === 'progression' && typeof metaScopeRowHtml === 'function' ? metaScopeRowHtml(meta) : ''}</div><button type="button" class="btn" data-onclick="closeSheet()">Fermer</button>`, { tall: true });
}

function setStatsScope(id) {
  if (id === 'meta') {
    if (!metaPret().ok) return;   // 1.8.232 : pas encore disponible (ligne grisée)
    metaView = true;
    saveFilters();
    closeSheet();
    renderCharts();
    const sc = document.getElementById('app-scroll'); if (sc) sc.scrollTop = 0;
    return;
  }
  metaView = false;
  statsScope = id;
  saveFilters();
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
  const previous = select.value || savedFilters.exercise;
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

// Filtre unique du graphique « Volume cumulé » (ex « Poids total soulevé ») (1.8.148) : un seul bouton qui tourne, à chaque appui :
// toutes les séances, puis chaque séance du programme (A, B, C…), puis de nouveau toutes les séances.
// 1.8.150 : le bloc indigo parle du poids soulevé ou du cardio (deux gélules en haut) ; en cardio, le bouton tournant
// passe de « Kilomètres » à « Durée ».
let heroMode = 'weight';          // 'weight' ou 'cardio'
let heroCardioMetric = 'km';      // 'km' ou 'min'
// Valeurs mémorisées, relues à l'ouverture (la validité du programme est revérifiée par currentStatsScope)
if (savedFilters.scope) statsScope = savedFilters.scope;
if (savedFilters.meta) metaView = true;
if (savedFilters.hero === 'cardio') heroMode = 'cardio';
if (savedFilters.exMode === 'volume') {
  currentExMetricMode = 'volume';
  const bm = document.getElementById('btn-mode-max'), bv = document.getElementById('btn-mode-vol');
  if (bm && bv) { bm.classList.remove('active'); bv.classList.add('active'); }
}

let heroTotalText = ''; // 1.8.170 : total de la période, posé par renderTonnageChart
function updateHeroTitle() {
  const label = document.querySelector('#tab-progression .hero-label');
  // 1.8.172 : Poids : « Volume cumulé : 12,4 t » (« Poids total soulevé » jusqu'à la 1.8.213) ; Cardio : « Distance parcourue : 42 km » (et « Durée totale : … » dessous)
  if (label) label.textContent = heroMode === 'cardio' ? 'Distance parcourue' + (heroTotalText ? ' : ' + heroTotalText : '') : 'Volume cumulé' + (heroTotalText ? ' : ' + heroTotalText : ' (kg)');
  document.querySelectorAll('#hero-modes [data-hero]').forEach(b => { b.classList.toggle('active', b.dataset.hero === heroMode); b.setAttribute('aria-pressed', b.dataset.hero === heroMode); }); // 1.8.247 : bouton enfoncé lu par les lecteurs d'écran
}

function setHeroMode(m) {
  if (m !== 'weight' && m !== 'cardio') return;
  heroMode = m;
  saveFilters();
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

// 1.8.172 : plus de choix de séance (Tout / A / B / C) : le bloc violet porte toujours sur toutes les séances
function updateSessionTypeButton() {
  currentVolumeFilter = 'all';
  updateHeroTitle();
}

function setExMetricMode(mode, btn) {
  currentExMetricMode = mode;
  saveFilters();
  document.getElementById('btn-mode-max').classList.remove('active');
  document.getElementById('btn-mode-vol').classList.remove('active');
  btn.classList.add('active');
  renderExerciseChart();
}

// Séances de chaque tranche affichée, pour les pastilles A, B, C… : vues Semaine et Mois seulement (un point = un jour) ;
// en Semestre et Année, un point regroupe tout un mois : pas de pastille (null)
function sessionDotGroups(buckets, sessions) {
  if (statsPeriod !== 'week' && statsPeriod !== 'month') return null;
  const byStart = new Map(buckets.map((b, i) => [b.start, i])), groups = buckets.map(() => []);
  sessions.forEach(h => { const i = byStart.get(dayNumOf(h.date)); if (i !== undefined) groups[i].push(h); });
  return groups;
}
// Hauteur en plus au-dessus du graphique pour que la plus haute pile de pastilles tienne
function sessionDotsRoom(groups) { return groups ? Math.max(0, ...groups.map((g, i) => sessionDotsHeight(groups, i))) : 0; }
function cardInk() { return getComputedStyle(document.documentElement).getPropertyValue('--card-bg').trim() || '#fff'; }

// Axe vertical fixe de la vue « par jour » : le graphique défile, pas les graduations.
// Les graduations sont celles de Chart.js, repositionnées dans une colonne à gauche qui ne défile pas.
function renderFixedYAxis(chart, boxId = 'hero-yaxis', fmt = v => fmtNum(v, { maximumFractionDigits: 2 })) {
  const box = document.getElementById(boxId);
  if (!box) return;
  box.innerHTML = '';
  box.classList.toggle('on', !!chart);
  if (!chart) return;
  // 1.8.239 : graduations reposées après chaque mise en page du graphique (Chart.js le redimensionne juste après sa création
  // avec le zoom de l'interface : les chiffres posés avant gardaient l'ancienne échelle et glissaient sous les lignes)
  chart.$fixedYAxis = { boxId, fmt };
  const y = chart.scales.y;
  y.ticks.forEach(t => {
    // « 0\nkm » : l'unité s'écrit sous le chiffre, à la hauteur de « min » (heroMinUnit)
    String(fmt(t.value)).split('\n').forEach((line, i) => {
      const span = document.createElement('span');
      span.textContent = line;
      span.style.top = y.getPixelForValue(t.value) + i * 14 + 'px';
      box.appendChild(span);
    });
  });
}

// 1.8.247 (co-auteur : Claude, accessibilité) : le dessin d'un graphique ne se lit pas ; on donne au canvas un court
// résumé lu par les lecteurs d'écran : nombre de valeurs, première, dernière et plus haute, avec leur période.
// Rien ne change à l'écran. fmt : valeur -> texte (« 52.5 kg ») ; when : index -> période (« Semaine du 01/12/2026 »).
function chartA11y(chart, title, fmt, when) {
  const cv = chart && chart.canvas;
  if (!cv) return;
  const en = typeof getLang === 'function' && getLang() === 'en';
  const ds = chart.data.datasets[0];
  const pts = ((ds && ds.data) || []).map((v, i) => ({ v: v && typeof v === 'object' ? v.y : v, i }))
    .filter(p => !(chart.leadIn && p.i === 0))
    .filter(p => p.v !== null && p.v !== undefined && Number.isFinite(Number(p.v)));
  const c = en ? ': ' : ' : ';
  let text;
  if (!pts.length || pts.every(p => Number(p.v) === 0)) text = `${title}${c}${en ? 'no data for this period' : 'aucune donnée sur la période'}.`;
  else {
    const at = p => `${fmt(p.v)} (${en && typeof translateText === 'function' ? translateText(String(when(p.i))) : when(p.i)})`;
    const first = pts[0], last = pts[pts.length - 1];
    const top = pts.reduce((a, p) => (Number(p.v) > Number(a.v) ? p : a));
    text = pts.length === 1
      ? `${title}${c}${en ? '1 value' : '1 valeur'}, ${at(first)}.`
      : `${title}${c}${pts.length} ${en ? 'values' : 'valeurs'}. ${en ? 'First' : 'Début'}${c}${at(first)}. ${en ? 'Latest' : 'Fin'}${c}${at(last)}. ${en ? 'Highest' : 'Plus haut'}${c}${at(top)}.`;
  }
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', text);
}

// Courbes bord à bord (co-auteur : Claude) : dégradé porté sous la courbe ; glow : autre teinte tout en haut (bloc Volume)
function areaGradient(hex, alpha, glow) {
  return c => {
    const a = c.chart.chartArea;
    if (!a) return 'transparent'; // avant la première mise en page
    const g = c.chart.ctx.createLinearGradient(0, a.top, 0, a.bottom);
    const tint = (col, v) => col + Math.round(Math.min(1, v) * 255).toString(16).padStart(2, '0');
    g.addColorStop(0, glow ? tint(glow, alpha * 1.15) : tint(hex, alpha));
    g.addColorStop(0.45, tint(hex, alpha * 0.62));
    g.addColorStop(1, tint(hex, 0));
    return g;
  };
}
// Cardio : dégradé ambre sous la courbe de durée, fondu vers le blanc (clair) ou le noir (sombre), transparent en bas
function durationGradient(hex) {
  return c => {
    const a = c.chart.chartArea;
    if (!a) return 'transparent';
    const g = c.chart.ctx.createLinearGradient(0, a.top, 0, a.bottom);
    const tint = (col, v) => col + Math.round(v * 255).toString(16).padStart(2, '0');
    const end = document.documentElement.dataset.theme === 'dark' ? 0 : 255;
    const mid = '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.55 + end * 0.45).toString(16).padStart(2, '0')).join('');
    g.addColorStop(0, tint(hex, 0.95));
    g.addColorStop(0.25, tint(hex, 0.75));
    g.addColorStop(0.45, tint(mid, 0.45));
    g.addColorStop(1, tint(end ? '#FFFFFF' : '#000000', 0));
    return g;
  };
}
// les lignes horizontales continuent sous les graduations, jusqu'au bord droit de l'écran
const edgeGridPlugin = {
  id: 'edgeGrid',
  beforeDraw(ch) {
    const y = ch.scales.y, a = ch.chartArea, c = ch.ctx;
    c.save(); c.strokeStyle = CHART_COLORS.grid; c.lineWidth = 1;
    y.ticks.forEach(t => {
      const p = y.getPixelForValue(t.value);
      c.beginPath(); c.moveTo(a.right, p); c.lineTo(ch.width, p); c.stroke();
    });
    c.restore();
  }
};

function renderTonnageChart() {
  const canvas = document.getElementById('tonnageChart');
  if (!canvas) return;
  const ctx1 = canvas.getContext('2d');
  if (tonnageChart) tonnageChart.destroy();

  const sessions = statsHistory().filter(e => e.date);
  currentVolumeFilter = 'all'; // 1.8.172 : plus de choix de séance
  const cardioMode = heroMode === 'cardio';

  // On arrive sur la période en cours (voir heroCalendar) et on glisse vers le passé (voir heroHistory) ;
  // le titre, la tendance et les périodes à venir restent ceux de la période en cours
  const first = sessions.length ? Math.min(...sessions.map(e => dayNumOf(e.date))) : null;
  const { cal, offset, shown: span } = heroHistory(first);
  const labels = cal.map(b => b.label);
  const data = cal.map(() => 0);      // Poids : kg ; Cardio : km
  const dataMin = cal.map(() => 0);   // Cardio : minutes
  const deloadFlags = cal.map(() => false);
  sessions.forEach(e => {
    const x = dayNumOf(e.date);
    const idx = cal.findIndex(b => x >= b.start && x < b.endEx);
    if (idx < 0) return;
    if (cardioMode) { const c = sessionCardio(e); data[idx] += c.km; dataMin[idx] += c.min; }
    else data[idx] += parseFloat(e.tonnage) || 0;
    if (e.isDeload) deloadFlags[idx] = true;
  });
  // 1.8.269 : en Mois (jour par jour), les jours sans séance ne font pas plonger la courbe à zéro : elle relie les séances entre elles
  const byDay = statsPeriod === 'month';
  const linkDays = byDay;
  const hide = arr => arr.map((v, i) => (cal[i].future || (linkDays && !(v > 0)) ? null : v));
  const css = getComputedStyle(document.documentElement);
  const LINE = css.getPropertyValue('--hero-line').trim() || '#3730E3';
  const AMBER = css.getPropertyValue('--hero-trend').trim() || '#B45309', TREND_COLOR = AMBER;
  const glow = css.getPropertyValue('--hero-glow').trim() || '#C040F0';
  const lineAlpha = document.documentElement.dataset.theme === 'dark' ? 0.75 : 0.68;
  const th = cardioMode ? { values: null, pct: null } : heroTrend(cal.slice(offset), data.slice(offset));
  const trend = th.values ? Array(offset).fill(null).concat(th.values) : null;
  const idxEl = document.getElementById('hero-index');
  const trLabel = document.getElementById('hero-trend-label');
  if (trLabel) trLabel.hidden = false;
  if (cardioMode) {
    // 1.8.172 : Cardio : « Distance parcourue : xx km » (titre) puis « Durée totale : 2 h 05 » (même taille, en blanc)
    const km = data.slice(offset).reduce((t, v) => t + v, 0), mn = dataMin.slice(offset).reduce((t, v) => t + v, 0);
    heroTotalText = `${fmtNum(km, { maximumFractionDigits: 1 })} km`;
    if (trLabel) trLabel.textContent = 'Durée totale :';
    if (idxEl) { idxEl.className = 'hero-index plain'; idxEl.textContent = mn > 0 ? fmtHM(Math.round(mn)) : '0 min'; }
  } else {
    // 1.8.170 : « Tendance : ↗ +12 % » (↘ si ça baisse, = si ça ne bouge pas), ou « données insuffisantes »
    if (trLabel) trLabel.textContent = 'Tendance :';
    if (idxEl) {
      idxEl.className = th.pct === null ? 'hero-index trend-none' : 'hero-index trend';
      idxEl.textContent = th.pct === null ? 'données insuffisantes' : th.pct === 0 ? '= 0 %' : `${th.pct > 0 ? '↗ +' : '↘ '}${th.pct} %`;
    }
    // 1.8.170 : le titre donne le poids cumulé sur la période affichée (en tonnes au-delà de 1000 kg)
    const totalKg = data.slice(offset).reduce((t, v) => t + v, 0);
    heroTotalText = totalKg > 1000 ? `${fmtNum(totalKg / 1000, { maximumFractionDigits: 1 })} T` : `${Math.round(totalKg).toLocaleString(uiLocale())} kg`;
  }
  updateHeroTitle();
  // séries tracées : Poids = tonnage (indigo) ; Cardio = distance (indigo) + durée (ambre, second axe)
  const series = cardioMode
    ? [{ label: 'Distance (km)', vals: hide(data), color: LINE, axis: 'y', unit: 'km' }, { label: 'Durée (min)', vals: hide(dataMin), color: AMBER, axis: 'y2', unit: 'min' }]
    : [{ label: 'Tonnage (kg)', vals: hide(data), color: LINE, axis: 'y', unit: 'kg' }];
  const shown = series[0].vals.slice(); // les vraies séances seulement (sans le point de passage ci-dessous)
  const wrap = document.getElementById('hero-scroll');
  const inner = document.getElementById('hero-scroll-inner');
  const manyLabels = span > 7;
  const asBars = statsPeriod === 'week';
  // une période remplit la largeur visible ; les périodes passées se rangent à sa gauche
  if (wrap && inner) {
    const width = wrap.clientWidth || 300, gutter = cardioMode ? 72 : 48;
    const step = (width - gutter) / Math.max(1, asBars ? span : span - 1);
    wrap.classList.add('scrollable');
    wrap.dataset.w = wrap.clientWidth;
    inner.style.width = (width + offset * step) + 'px';
  }
  const curIdx = cal.findIndex(b => b.current);
  const bgInk = css.getPropertyValue('--bg').trim() || '#FFFFFF';
  // Cardio : pastilles sur la distance seulement, la durée garde ses points
  const dots = sessionDotGroups(cal, sessions.filter(e => (cardioMode ? sessionCardio(e).km : parseFloat(e.tonnage)) > 0));
  const watermark = heroWatermark();
  const marks = heroWatermarks(cal, offset);
  const faded = c => c + '4D';
  // la période en cours (pas finie) est dessinée plus claire : creuse en courbe, barre translucide en barres
  const mk = s => asBars ? {
    label: s.label, yAxisID: s.axis, data: s.vals,
    backgroundColor: s.vals.map((v, i) => (i === curIdx ? faded(s.color) : s.color)),
    borderWidth: 0, borderRadius: 4, borderSkipped: false, maxBarThickness: cardioMode ? 20 : 34, categoryPercentage: 0.8, barPercentage: 0.9
  } : {
    label: s.label, yAxisID: s.axis, data: s.vals,
    borderColor: s.color,
    backgroundColor: s.color === LINE ? areaGradient(LINE, lineAlpha, glow) : durationGradient(AMBER),
    borderWidth: 2.5, fill: true, tension: 0.4, cubicInterpolationMode: 'monotone',
    pointBackgroundColor: s.vals.map((v, i) => (i === curIdx && v > 0 ? faded(s.color) : s.color)),
    pointHoverBackgroundColor: s.vals.map((v, i) => (i === curIdx && v > 0 ? faded(s.color) : s.color)),
    pointBorderColor: s.color, pointBorderWidth: 2,
    // la courbe s'arrête à la dernière période terminée ; le point de la période en cours reste isolé (non relié)
    segment: { borderColor: c => (c.p1DataIndex === curIdx ? 'transparent' : undefined), backgroundColor: c => (c.p1DataIndex === curIdx ? 'transparent' : undefined) },
    pointRadius: s.vals.map(v => (v > 0 ? (manyLabels ? 3.5 : 4.5) : 0)), // pas de point sans séance
    pointHoverRadius: s.vals.map(v => (v > 0 ? 5.5 : 0)),
    spanGaps: linkDays
  };
  // le point de la période en cours est cerclé du ton de sa série
  const datasets = series.map(mk).concat(trend ? [{
    type: 'line', label: 'Tendance', data: trend, borderColor: TREND_COLOR, borderWidth: 2, borderDash: [6, 5],
    pointRadius: 0, pointHoverRadius: 0, fill: false, tension: 0, order: -1, spanGaps: false
  }] : []);
  // le dernier jour s'arrête avant les graduations, posées à droite dans le graphique
  const gutterRight = cardioMode ? 72 : 48;
  const scales = {
    x: { offset: asBars, afterFit: s => { s.paddingLeft = 0; s.paddingRight = gutterRight; },
         ticks: { align: asBars ? 'center' : 'inner', color: CHART_COLORS.tick, font: { size: manyLabels ? 9 : 10 }, maxRotation: 0, minRotation: 0, autoSkip: false, padding: 4.5,
                  callback: function (v, i) { const l = this.getLabelForValue(v); if (i === offset - 1 && !asBars) return Array.isArray(l) ? l[0] : l; // pas de « S.. » coupé au bord
                    return i === 0 && !asBars ? edgeLabel(l) : l; } },
         grid: { display: true, offset: false, drawTicks: true, tickLength: 5, color: 'transparent', tickColor: CHART_COLORS.tick }, border: { display: false } },
    y: { beginAtZero: true, ticks: { maxTicksLimit: 5, display: false }, grid: { color: CHART_COLORS.grid, drawTicks: false }, border: { display: false } }
  };
  if (cardioMode) {
    // 1.8.172 : deuxième échelle (durée, en minutes), en ambre comme sa courbe ; ses chiffres sont écrits par heroMinUnit
    scales.y2 = { position: 'right', beginAtZero: true, grid: { drawOnChartArea: false, drawTicks: false }, border: { display: false },
      ticks: { maxTicksLimit: 5, display: false }, afterFit: s => { s.width = 0.01; } };
  }

  tonnageChart = new Chart(ctx1, {
    type: asBars ? 'bar' : 'line',
    data: { labels: labels, datasets: datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false, // hauteur fixe (210 px, voir .hero-scroll-inner)
      layout: { autoPadding: false, padding: { left: 0, right: 0, top: Math.max(20, sessionDotsRoom(dots) + 2) } },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: { filter: item => item.dataset.label !== 'Tendance', callbacks: {
          title: items => cal[items[0].dataIndex].title,
          label: c => c.dataset.yAxisID === 'y2' ? `${Math.round(c.parsed.y)} min` : cardioMode ? `${fmtNum(c.parsed.y, { maximumFractionDigits: 1 })} km` : `${Math.round(c.parsed.y).toLocaleString(uiLocale())} kg`
        } }
      },
      scales: scales
    },
    plugins: [edgeGridPlugin, deloadMarksPlugin(deloadFlags, CHART_COLORS.warn, { dots, barInk: asBars ? i => (i === curIdx ? LINE : bgInk) : null }), {
      // nom de la période en cours en grand, semi-transparent, derrière la courbe (S50, Déc., 6 mois, 2026)
      id: 'heroWatermark',
      beforeDatasetsDraw(ch) {
        const a = ch.chartArea, c = ch.ctx, x = ch.scales.x, font = n => `800 ${n}px ${getComputedStyle(document.body).fontFamily}`;
        const half = cal.length > 1 ? (x.getPixelForValue(1) - x.getPixelForValue(0)) / 2 : (a.right - a.left) / 2;
        c.save(); c.fillStyle = LINE + '17'; c.textAlign = 'center'; c.textBaseline = 'middle';
        marks.forEach(m => {
          const left = x.getPixelForValue(m.from) - half, right = x.getPixelForValue(m.to) + half;
          let fs = Math.round(Math.min(90, a.height * 0.55));
          c.font = font(fs);
          const tw = c.measureText(m.text).width, maxW = Math.min(right - left, wrap ? wrap.clientWidth : a.right) * 0.9;
          if (tw > maxW) { fs = Math.floor(fs * maxW / tw); c.font = font(fs); } // « 6 mois » tient dans la largeur
          if (fs >= 13) c.fillText(m.text, (left + right) / 2, (a.top + a.bottom) / 2);
        });
        c.restore();
      }
    }, {
      // chiffres de la durée (second axe), à droite de ceux de la distance, avec « min » sous son 0
      id: 'heroMinUnit', // co-auteur : Claude
      beforeDatasetsDraw(ch) {
        const y2 = ch.scales.y2;
        if (!y2) return;
        const c = ch.ctx, x = ch.width - 13;
        c.save(); c.font = `12px ${Chart.defaults.font.family}`; c.fillStyle = AMBER; c.textAlign = 'right';
        c.textBaseline = 'bottom';
        y2.ticks.forEach(t => c.fillText(fmtNum(t.value, { maximumFractionDigits: 0 }), x, y2.getPixelForValue(t.value) - 3));
        c.textBaseline = 'top';
        c.fillText('min', x, y2.getPixelForValue(0) + 1);
        c.restore();
      }
    }, {
      // trait vertical en pointillés sur la période en cours (celle qui n'entre pas dans la tendance)
      id: 'heroNow',
      afterDatasetsDraw(ch) {
        if (curIdx < 0) return;
        const x = ch.scales.x.getPixelForValue(curIdx), a = ch.chartArea, c = ch.ctx;
        c.save(); c.setLineDash([4, 4]); c.strokeStyle = LINE + '99'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(x, a.top); c.lineTo(x, a.bottom); c.stroke(); c.restore();
      }
    }, sessionDotsPlugin(dots, { fill: LINE, ink: bgInk, bars: asBars })]
  });
  carteProgressionBouton();
  anneeProgressionMaj();
  tonnageChart.trendData = trend; tonnageChart.trendPct = th.pct; tonnageChart.watermark = watermark; tonnageChart.heroCal = cal; tonnageChart.heroOffset = offset; tonnageChart.sessionDots = shown.map(v => v > 0); tonnageChart.dotGroups = dots; // pour les tests
  // au-delà de 1000 kg, tout l'axe passe en tonnes (comme le total du titre), l'unité derrière le 0 de l'axe
  if (wrap) wrap.scrollLeft = offset ? Math.max(0, wrap.scrollWidth - wrap.clientWidth - 6) : 0; // le « 1 » n'est pas coupé par le bord
  const inTonnes = !cardioMode && tonnageChart.scales.y.max > 1000;
  const yUnit = cardioMode ? 'km' : inTonnes ? 'T' : 'kg';
  canvas.closest('.hero-card').classList.toggle('cardio', cardioMode); // deux colonnes de chiffres en Cardio
  renderFixedYAxis(tonnageChart, 'hero-yaxis', v => (v === 0 ? `0${cardioMode ? '\n' : ' '}${yUnit}` : fmtNum(inTonnes ? v / 1000 : v, { maximumFractionDigits: 2 })));
  chartA11y(tonnageChart, cardioMode ? (getLang() === 'en' ? 'Distance covered' : 'Distance parcourue') : (getLang() === 'en' ? 'Total volume' : 'Volume cumulé'),
    v => cardioMode ? `${fmtNum(v, { maximumFractionDigits: 1 })} km` : `${fmtNum(Math.round(v))} kg`, i => cal[i].title);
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
  saveFilters();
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
  // 1.8.247 (accessibilité) : bouton enfoncé lu par les lecteurs d'écran
  [['btn-mode-max', 'max'], ['btn-mode-vol', 'volume']].forEach(([id, m]) => { const b = document.getElementById(id); if (b) b.setAttribute('aria-pressed', currentExMetricMode === m); });

  const exSeries = (list, full) => {
    const out = { labels: [], dates: [], ids: [], data: [], rm: [], sessions: [] };
    (list || []).forEach(h => {
      if (!h.exercises) return;
      const exData = mergeExercises(h.exercises).find(e => isSelected(e.name));
      // On ignore les séances où l'exercice n'a pas été réellement fait (séries à 0 kg / 0 rép.)
      // pour ne pas tracer de faux creux à 0 dans la progression.
      const performedSets = (exData && Array.isArray(exData.sets)) ? exData.sets.filter(isPerformedSet) : null;
      const wasPerformed = performedSets ? performedSets.length > 0 : !!(exData && (exData.maxWeight || 0) > 0);
      if (!exData || !wasPerformed) return;
      out.ids.push(h.id);
      out.sessions.push(h);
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
  const dots = sessionDotGroups(bx.buckets, shown.sessions);
  const toB = i => i >= 0 ? bx.idxOf[i] : -1;

  // Bande ambre : séances du palier en cours pour cet exercice (règle des 4 dernières séances)
  let plateauStart = -1;
  try {
    const plateau = analyzeMonthlyProgress().plateaus.find(p => isSelected(p.exercise)); // comme la liste « Paliers détectés »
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
  const share = document.getElementById('exercise-share');
  if (share) { share.hidden = !(hasRm && recMaxW > 0); share.dataset.ex = selectedEx; } // carte du record de charge (js/carte.js)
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
        backgroundColor: areaGradient(color, 0.7),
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
      layout: { autoPadding: false, padding: { top: (hasRm ? 24 : 6) + sessionDotsRoom(dots) } }, // 1.8.11 : place pour le trophée et l'étoile
      interaction: TOUCHER_POINT, // 1.8.234
      plugins: {
        legend: { display: false },
        // Poids du corps : « 12 rép. », et le lest quand il y en a un (« 12 rép. · PDC +5 kg »)
        tooltip: { callbacks: Object.assign({ title: items => bucketTitle(bx.buckets[items[0].dataIndex], sbox.spec.unit) },
          repsMode ? { label: c => repsText(c.parsed.y) + (bLest[c.dataIndex] ? ' · ' + lestText(bLest[c.dataIndex]) : '') } : {}) }
      },
      scales: {
        x: periodXScale(sbox, CHART_COLORS.tick),
        y: { beginAtZero: repsMode, ticks: { color: CHART_COLORS.tick, maxTicksLimit: 5, precision: repsMode ? 0 : undefined, display: false }, grid: { color: CHART_COLORS.grid, drawTicks: false }, border: { display: false } }
      }
    },
    plugins: [edgeGridPlugin, bandPlugin, deloadMarksPlugin(bDeload, CHART_COLORS.warn, { dots }), sessionDotsPlugin(dots, { fill: color, ink: cardInk() }), recordMarksPlugin(recMaxIdx, recRmIdx, CHART_COLORS.trophy, dots)]
  });
  exerciseChart.update('none'); // le dégradé se calcule après la première mise en page
  exerciseChart.dotGroups = dots; // pour les tests
  exerciseChart.recordIdx = { max: recMaxIdx, rm: recRmIdx }; // 1.8.111 : pour les tests
  exerciseChart.sessionData = chartData; exerciseChart.sessionRm = rmData; exerciseChart.sessionLabels = labels; // 1.8.148 : un point par séance, pour les tests
  // volume cumulé au-delà de 1000 kg : axe en tonnes, l'unité sur la graduation du bas (l'axe ne part pas forcément de 0)
  const volTonnes = currentExMetricMode === 'volume' && exerciseChart.scales.y.max > 1000;
  renderFixedYAxis(exerciseChart, 'exercise-yaxis', volTonnes
    ? v => fmtNum(v / 1000, { maximumFractionDigits: 2 }) + (v === exerciseChart.scales.y.min ? ' T' : '')
    : undefined);
  periodScrollEnd(sbox, exerciseChart, bx.buckets); // on arrive sur la période la plus récente
  const en = getLang() === 'en';
  chartA11y(exerciseChart, `${exLabel(selectedEx)}, ${currentExMetricMode === 'volume' ? (en ? 'total volume' : 'volume cumulé') : repsMode ? (en ? 'best set' : 'meilleure série') : (en ? 'max load' : 'charge max')}`,
    v => (repsMode ? repsText(v) : currentExMetricMode === 'volume' ? `${fmtNum(Math.round(v))} kg` : formatKgHalf(v)), i => bucketTitle(bx.buckets[i], sbox.spec.unit));
}

function addWeight() {
  const input = document.getElementById('new-weight');
  const val = parseFloat(input.value);
  if (val) {
    state.weights.push({
      date: localDateKey(new Date()), // 1.8.211 : date du téléphone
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
  saveFilters();
  const canvas = document.getElementById('cardioChart');
  if (!canvas) return;
  if (cardioChart) { cardioChart.destroy(); cardioChart = null; }
  const card = document.getElementById('cardio-card');
  const select = document.getElementById('cardio-filter');
  const names = statsCardioNames();
  if (card) card.hidden = names.length === 0;
  if (!names.length) return;
  if (select) {
    const prev = select.value || savedFilters.cardio;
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
    if (v > 0 && h.date) points.push({ id: h.id, date: h.date, v, deload: !!h.isDeload, h });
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
  const dots = sessionDotGroups(bx.buckets, points.map(p => p.h));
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
        backgroundColor: areaGradient(CHART_COLORS.success, 0.7),
        borderWidth: 2.5, pointRadius: 3, fill: true, tension: 0.2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { autoPadding: false, padding: { top: 24 + sessionDotsRoom(dots) } }, // 1.8.112 : place pour la coupe du record
      interaction: TOUCHER_POINT, // 1.8.234
      plugins: { legend: { display: false }, tooltip: { callbacks: { title: items => bucketTitle(bx.buckets[items[0].dataIndex], sbox.spec.unit), label: c => `${unit.fmt(c.parsed.y)} ${unit.suffix}` } } },
      scales: {
        x: periodXScale(sbox, CHART_COLORS.tick),
        y: { ticks: { color: CHART_COLORS.tick, maxTicksLimit: 5, display: false }, grid: { color: CHART_COLORS.grid, drawTicks: false }, border: { display: false } }
      }
    },
    plugins: [edgeGridPlugin, deloadMarksPlugin(bx.picked.map(p => !!(p && p.deload)), CHART_COLORS.warn, { dots }), sessionDotsPlugin(dots, { fill: CHART_COLORS.success, ink: cardInk() }), recordMarksPlugin(recIdx >= 0 ? bx.idxOf[recIdx] : -1, -1, CHART_COLORS.trophy, dots)]
  });
  cardioChart.update('none');
  cardioChart.dotGroups = dots; // pour les tests
  cardioChart.recordIdx = recIdx >= 0 ? bx.idxOf[recIdx] : -1; // 1.8.112 : pour les tests
  cardioChart.sessionData = points.map(p => Math.round(p.v * 10) / 10); // 1.8.148 : un point par séance, pour les tests
  renderFixedYAxis(cardioChart, 'cardio-yaxis', v => unit.fmt(v));
  periodScrollEnd(sbox, cardioChart, bx.buckets);
  chartA11y(cardioChart, `${exLabel(name)}, ${(getLang() === 'en' && typeof translateText === 'function' ? translateText(unit.label) : unit.label).toLowerCase()}`, v => `${unit.fmt(v)} ${unit.suffix}`, i => bucketTitle(bx.buckets[i], sbox.spec.unit));
}

function renderCharts() {
  renderPeriodBar();
  renderStatsScopeButton();
  document.body.classList.toggle('meta-on', metaActive());
  if (metaActive()) { renderMeta(); return; }
  if (document.body.dataset.tab === 'trophees') { renderTrophies(); return; }
  updateSessionTypeButton();
  renderTonnageChart();
  renderExerciseChart();
  renderCardioChart();
  renderMuscleCard();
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
        backgroundColor: areaGradient(CHART_COLORS.success, 0.7),
        borderWidth: 2.5,
        pointRadius: 3,
        fill: true,
        tension: 0.2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { autoPadding: false, padding: { top: 6 } },
      interaction: TOUCHER_POINT, // 1.8.234
      plugins: { legend: { display: false }, tooltip: { callbacks: { title: items => bucketTitle(wx.buckets[items[0].dataIndex], sbox.spec.unit) } } },
      scales: {
        x: periodXScale(sbox, CHART_COLORS.tick),
        y: { ticks: { color: CHART_COLORS.tick, maxTicksLimit: 5, display: false }, grid: { color: CHART_COLORS.grid, drawTicks: false }, border: { display: false } }
      }
    },
    plugins: [edgeGridPlugin]
  });
  weightChart.update('none'); // le dégradé se calcule après la première mise en page
  renderFixedYAxis(weightChart, 'weight-yaxis');
  periodScrollEnd(sbox, weightChart, wx.buckets);
  chartA11y(weightChart, getLang() === 'en' ? 'Body weight' : 'Poids corporel', v => `${fmtNum(v, { maximumFractionDigits: 1 })} kg`, i => bucketTitle(wx.buckets[i], sbox.spec.unit));
}

// Correction (co-auteur : Claude) : la largeur d'un graphique est fixée au moment du dessin. Si la place change ensuite
// (au lancement, l'agrandissement de l'interface arrive après le premier dessin), le graphique débordait de l'écran
// et le 31 passait sur les unités : on le redessine.
(function redessinSiLargeurChange() {
  if (typeof ResizeObserver === 'undefined') return;
  const draw = { hero: () => renderTonnageChart(), exercise: () => renderExerciseChart(), cardio: () => renderCardioChart(), weight: () => renderCharts() };
  Object.keys(draw).forEach(prefix => {
    const wrap = document.getElementById(prefix + '-scroll');
    if (!wrap) return;
    new ResizeObserver(() => {
      const w = wrap.clientWidth;
      if (w && wrap.dataset.w !== undefined && Math.abs(w - wrap.dataset.w) > 1) requestAnimationFrame(draw[prefix]);
    }).observe(wrap);
  });
})();
