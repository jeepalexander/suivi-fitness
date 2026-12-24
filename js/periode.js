// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Période de l'onglet Progression (1.8.148, co-auteur : Claude) : filtre fixé en haut (Semaine, Mois, Semestre, Année)
// qui règle la largeur affichée et le regroupement des graphiques (jours, semaines ou mois), indicateur de régularité
// (trophées : js/trophees.js). Les dates des séances sont des jours « AAAA-MM-JJ » : tous les calculs
// se font en numéros de jour (UTC) pour éviter les décalages d'heure d'été.

const PERIOD_KEY = 'h49_periode';
// unit : ce que représente un point du graphique ; n : nombre de points visibles d'un coup
const PERIODS = {
  week: { unit: 'day', n: 7 },        // les 7 derniers jours
  month: { unit: 'week', n: 4 },      // les 4 dernières semaines
  semester: { unit: 'month', n: 6 },  // les 6 derniers mois (1.8.172 : 4 -> 6)
  year: { unit: 'month', n: 12 }      // les 12 derniers mois
};
const DAY_MS = 86400000;
let statsPeriod = (() => { try { const v = localStorage.getItem(PERIOD_KEY); return PERIODS[v] ? v : 'month'; } catch (e) { return 'month'; } })();

function periodTodayNum() {
  const d = window.__periodNow ? new Date(window.__periodNow) : new Date(); // __periodNow : pour les tests
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS;
}
function dayNumOf(key) { const [y, m, d] = String(key).split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY_MS; }
function dayDate(num) { return new Date(num * DAY_MS); }
function mondayNum(num) { return num - ((dayDate(num).getUTCDay() + 6) % 7); }
function monthShift(num, k) { const d = dayDate(num); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + k, 1) / DAY_MS; }
function bucketStartNum(num, unit) { return unit === 'day' ? num : unit === 'week' ? mondayNum(num) : monthShift(num, 0); }
function bucketNextNum(start, unit) { return unit === 'day' ? start + 1 : unit === 'week' ? start + 7 : monthShift(start, 1); }
function bucketPrevNum(start, unit) { return unit === 'day' ? start - 1 : unit === 'week' ? start - 7 : monthShift(start, -1); }

// Fenêtre visible : les n derniers points (back = 1 : la fenêtre juste avant, de même durée)
function periodWindow(period = statsPeriod, back = 0) {
  const { unit, n } = PERIODS[period];
  let last = bucketStartNum(periodTodayNum(), unit);
  for (let i = 0; i < back * n; i++) last = bucketPrevNum(last, unit);
  let start = last;
  for (let i = 1; i < n; i++) start = bucketPrevNum(start, unit);
  const endEx = back === 0 ? periodTodayNum() + 1 : bucketNextNum(last, unit);
  return { start, endEx, unit, n };
}

// 1.8.164 : périodes fixes du graphique violet (sans défilement) : Jour = la semaine en cours (lun. à dim.), Semaine = le mois en cours
// par semaines (par jours depuis la 1.8.269), Semestre = les 6 derniers mois (mois en cours compris), Année = l'année en cours (janv. à déc.).
// future : pas encore arrivée ; current : en cours (pas finie, donc écartée de la tendance).
function heroCalendar(period = statsPeriod) {
  const today = periodTodayNum(), td = dayDate(today), out = [];
  const add = (start, endEx, unit, label, title) => out.push({ start, endEx, unit, label, title, future: start > today, current: today >= start && today < endEx });
  if (period === 'week') {
    const mon = mondayNum(today);
    for (let i = 0; i < 7; i++) {
      const b = { start: mon + i, endEx: mon + i + 1 };
      const d = dayDate(b.start), wd = d.toLocaleDateString(uiLocale(), { weekday: 'short', timeZone: 'UTC' }).replace('.', '').slice(0, 3);
      add(b.start, b.endEx, 'day', wd, bucketTitle(b, 'day'));
    }
  } else if (period === 'month') {
    // 1.8.269 (à sa demande) : le mois en cours jour par jour (28 à 31 points, une seule courbe) ; 1.8.270 : une graduation et
    // un numéro sous chaque jour, les lundis ajoutent leur numéro de semaine (« 7 » puis « S50 »)
    const m0 = monthShift(today, 0), m1 = monthShift(today, 1);
    for (let s = m0; s < m1; s++) {
      const b = { start: s, endEx: s + 1 };
      add(b.start, b.endEx, 'day', monthDayLabel(s), bucketTitle(b, 'day'));
    }
  } else {
    const first = period === 'year' ? Date.UTC(td.getUTCFullYear(), 0, 1) / DAY_MS : monthShift(today, -5), n = period === 'year' ? 12 : 6;
    for (let i = 0, s = first; i < n; i++, s = monthShift(s, 1)) {
      const b = { start: s, endEx: monthShift(s, 1) };
      const tick = bucketTick(b, 'month', false);
      add(b.start, b.endEx, 'month', period === 'year' && Array.isArray(tick) ? tick[0] : tick, bucketTitle(b, 'month')); // 1.8.174 : en Année, pas de « 2026 » sous jan (le filigrane le dit)
    }
  }
  return out;
}
// Graphique violet qui glisse vers le passé (co-auteur : Claude, à sa demande) : les périodes d'avant, depuis la
// première séance, puis la période en cours (heroCalendar) ; offset = rang de son premier point
function heroHistory(firstNum, period = statsPeriod) {
  const cur = heroCalendar(period);
  if (firstNum === null || firstNum === undefined || !(firstNum < cur[0].start)) return { cal: cur, offset: 0, shown: cur.length };
  const unit = period === 'week' || period === 'month' ? 'day' : 'month';
  let s = period === 'week' ? mondayNum(firstNum) : period === 'year' ? Date.UTC(dayDate(firstNum).getUTCFullYear(), 0, 1) / DAY_MS : monthShift(firstNum, 0);
  const past = [];
  for (; s < cur[0].start; s = bucketNextNum(s, unit)) {
    const b = { start: s, endEx: bucketNextNum(s, unit) }, tick = unit === 'month' ? bucketTick(b, 'month', false) : null;
    const label = period === 'month' ? monthDayLabel(s)
      : period === 'week' ? dayDate(s).toLocaleDateString(uiLocale(), { weekday: 'short', timeZone: 'UTC' }).replace('.', '').slice(0, 3)
      : period === 'year' && Array.isArray(tick) ? tick[0] : tick;
    past.push({ ...b, unit, label, title: bucketTitle(b, unit), future: false, current: false });
  }
  return { cal: past.concat(cur), offset: past.length, shown: cur.length };
}
// Filigrane : le nom de chaque période au-dessus de ses points (Semestre : « 6 mois » sur les six derniers seulement)
function heroWatermarks(cal, offset, period = statsPeriod) {
  if (period === 'semester') return [{ from: offset, to: cal.length - 1, text: heroWatermark(period) }];
  const name = b => {
    const d = dayDate(b.start);
    if (period === 'year') return String(d.getUTCFullYear());
    if (period === 'week') return isoWeekLabel(b.start);
    const m = d.toLocaleDateString(uiLocale(), { month: 'short', timeZone: 'UTC' });
    return m.charAt(0).toUpperCase() + m.slice(1);
  };
  const out = [];
  cal.forEach((b, i) => {
    const text = name(b), last = out[out.length - 1];
    if (last && last.text === text) last.to = i; else out.push({ from: i, to: i, text });
  });
  return out;
}
// 1.8.270 : vue Mois jour par jour (graphique violet et courbes claires) : légende d'un jour ; les lundis ajoutent « S50 »
function monthDayLabel(num) {
  // un numéro sur deux (1, 3, 5… 31 : son choix parmi tous / un sur deux / lundis seulement), une graduation sous chaque jour
  const d = dayDate(num).getUTCDate(), monday = mondayNum(num) === num;
  const txt = d % 2 ? String(d) : '';
  return monday ? [txt, isoWeekLabel(num)] : txt;
}
// Courbes claires (exercice, cardio, poids) : en Mois, un point par jour et le mois en cours entier à l'écran (1.8.270, à sa demande)
function chartSpec() {
  if (statsPeriod !== 'month') return PERIODS[statsPeriod];
  const m0 = monthShift(periodTodayNum(), 0);
  return { unit: 'day', n: monthShift(m0, 1) - m0, monthDays: true };
}
// 1.8.164 : indicateur en filigrane qui nomme la période en cours : Semaine = « S50 » (n° de semaine ISO), Mois = « Déc. »,
// Semestre = « 6 mois », Année = « 2026 »
function heroWatermark(period = statsPeriod) {
  const td = dayDate(periodTodayNum());
  if (period === 'year') return String(td.getUTCFullYear());
  if (period === 'semester') return getLang() === 'en' ? '6 mo.' : '6 mois';
  if (period === 'month') { const m = td.toLocaleDateString(uiLocale(), { month: 'short', timeZone: 'UTC' }); return m.charAt(0).toUpperCase() + m.slice(1); }
  return isoWeekLabel(periodTodayNum());
}
// Numéro de semaine ISO du jour donné (numéro de jour UTC) : « S50 » (« W50 » en anglais)
function isoWeekLabel(num) {
  const t = dayDate(num), k = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - k);
  const wk = Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / DAY_MS + 1) / 7);
  return (getLang() === 'en' ? 'W' : 'S') + wk;
}
// Droite de tendance (moindres carrés) sur les périodes TERMINÉES où il y a eu du poids soulevé : un repos (jour, semaine
// ou mois sans séance) ne compte pas comme une baisse (co-auteur : Claude, à sa demande ; avant : « -100 % » dès un jour de repos).
// Renvoie { values (par période, null hors droite), pct } ; pct = variation de la droite entre ses deux extrémités (null si impossible).
function heroTrend(cal, data) {
  const done = cal.map((b, i) => (!b.future && !b.current ? i : -1)).filter(i => i >= 0);
  const idx = done.filter(i => data[i] > 0);
  if (idx.length < 2) return { values: null, pct: null };
  const n = idx.length, mx = idx.reduce((a, b) => a + b, 0) / n, my = idx.reduce((a, i) => a + data[i], 0) / n;
  let sxy = 0, sxx = 0;
  idx.forEach(i => { sxy += (i - mx) * (data[i] - my); sxx += (i - mx) ** 2; });
  const sl = sxy / sxx, ic = my - sl * mx;
  const values = cal.map(() => null);
  done.filter(i => i >= idx[0] && i <= idx[n - 1]).forEach(i => { values[i] = Math.max(0, ic + sl * i); }); // droite sans trou sur les repos
  const y0 = ic + sl * idx[0], y1 = ic + sl * idx[n - 1];
  return { values, pct: y0 > 0 ? Math.round(((y1 - y0) / y0) * 100) : null };
}

// Tous les points depuis le plus ancien entre la 1re séance et le début de la fenêtre, jusqu'au point en cours
function periodBuckets(firstNum, period = statsPeriod) {
  const { unit } = PERIODS[period];
  const cur = bucketStartNum(periodTodayNum(), unit);
  let start = periodWindow(period).start;
  if (firstNum !== null && firstNum !== undefined) start = Math.min(start, bucketStartNum(firstNum, unit));
  const out = [];
  for (let s = start; s <= cur; s = bucketNextNum(s, unit)) out.push({ start: s, endEx: bucketNextNum(s, unit) });
  return out;
}

function two(n) { return String(n).padStart(2, '0'); }
// Légende sous le point : jour = « 07/12 » ; semaine = « 23–29/11 » ou « 30/11–06/12 » (1.8.233, à sa demande : le lundi seul
// se lisait comme la date d'une séance) ; mois = « déc. » (l'année s'ajoute en janvier et au 1er point)
function bucketTick(b, unit, first) {
  if (unit === 'day' && statsPeriod === 'month') return monthDayLabel(b.start); // 1.8.270
  const d = dayDate(b.start);
  if (unit === 'week') {
    const e = dayDate(b.start + 6);
    return d.getUTCMonth() === e.getUTCMonth()
      ? `${two(d.getUTCDate())}–${two(e.getUTCDate())}/${two(e.getUTCMonth() + 1)}`
      : `${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)}–${two(e.getUTCDate())}/${two(e.getUTCMonth() + 1)}`;
  }
  if (unit !== 'month') return `${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)}`;
  const short = d.toLocaleDateString(uiLocale(), { month: 'short', timeZone: 'UTC' }).replace('.', '');
  const FR3 = { janv: 'jan', févr: 'fév', mars: 'mar', avr: 'avr', mai: 'mai', juin: 'jun', juil: 'jul', août: 'aoû', sept: 'sep', oct: 'oct', nov: 'nov', déc: 'déc' };
  const m = getLang() === 'en' ? short.slice(0, 3) : (FR3[short] || short.slice(0, 3)); // 3 lettres : 12 mois côte à côte
  return (d.getUTCMonth() === 0 || first) ? [m, String(d.getUTCFullYear())] : m;
}
function bucketTitle(b, unit) {
  const d = dayDate(b.start);
  if (unit === 'month') return d.toLocaleDateString(uiLocale(), { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const full = `${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  if (unit === 'day') return d.toLocaleDateString(uiLocale(), { weekday: 'long', timeZone: 'UTC' }) + ' ' + full;
  return (getLang() === 'en' ? 'Week of ' : 'Semaine du ') + full;
}

// La séance de ce jour est-elle dans la fenêtre affichée (du début de la période à aujourd'hui) ?
function periodContains(key) {
  const w = periodWindow(), x = dayNumOf(key);
  return x >= w.start && x < w.endEx;
}
// Volume de la fenêtre affichée contre celui de la période de même durée juste avant (null s'il n'y a rien à comparer)
function periodVolumeDiff(hist) {
  const w = periodWindow(), len = w.endEx - w.start;
  const total = (lo, hiEx) => (hist || []).filter(h => h.date).reduce((s, h) => { const x = dayNumOf(h.date); return x >= lo && x < hiEx ? s + (parseFloat(h.tonnage) || 0) : s; }, 0);
  const prev = total(w.start - len, w.start);
  if (prev <= 0) return null;
  return Math.round(((total(w.start, w.endEx) - prev) / prev) * 100);
}

// Graphiques clairs (exercice, cardio, poids) : points datés [{ date, … }] rangés dans les tranches de la période.
// pick(liste des points d'une tranche) donne le point retenu ; idxOf[i] = tranche du point i (-1 si hors tranches).
function bucketPoints(points, pick) {
  const nums = points.map(p => dayNumOf(p.date));
  let buckets;
  if (statsPeriod === 'month') { // 1.8.270 : jour par jour, de la 1re séance (ou du 1er du mois) au dernier jour du mois en cours
    const m0 = monthShift(periodTodayNum(), 0), m1 = monthShift(m0, 1);
    buckets = [];
    for (let s = nums.length ? Math.min(m0, ...nums) : m0; s < m1; s++) buckets.push({ start: s, endEx: s + 1 });
  } else buckets = periodBuckets(nums.length ? Math.min(...nums) : null);
  const groups = buckets.map(() => []);
  const idxOf = points.map((p, i) => { const k = buckets.findIndex(b => nums[i] >= b.start && nums[i] < b.endEx); if (k >= 0) groups[k].push(p); return k; });
  return { buckets, idxOf, picked: groups.map(g => g.length ? pick(g) : null) };
}
// Boîte défilante d'un graphique (ids prefix-scroll, prefix-scroll-inner) : largeur = tranches × largeur visible / tranches par période
function periodScrollBox(prefix, count) {
  const wrap = document.getElementById(prefix + '-scroll'), inner = document.getElementById(prefix + '-scroll-inner');
  const spec = chartSpec();
  if (wrap && inner) {
    wrap.classList.add('scrollable');
    wrap.dataset.w = wrap.clientWidth; // largeur au moment du dessin (voir redessinSiLargeurChange)
    // courbes bord à bord : spec.n points tiennent entre le bord gauche et les graduations (48 px à droite)
    const step = ((wrap.clientWidth || 300) - 48) / Math.max(1, spec.n - 1);
    inner.style.width = Math.max((count - 1) * step + 48, wrap.clientWidth || 0) + 'px';
  }
  return { wrap, spec, many: spec.n > 7, single: count < 2 };
}
// On arrive sur la période la plus récente ; 1.8.270 : en Mois jour par jour, le 1er du mois en cours au bord gauche
function periodScrollEnd(box, chart, buckets) {
  if (!box.wrap) return;
  box.wrap.scrollLeft = box.wrap.scrollWidth;
  if (!box.spec.monthDays || !chart || !buckets) return;
  const k = buckets.findIndex(b => b.start === monthShift(periodTodayNum(), 0));
  if (k < 0) return;
  const inner = box.wrap.firstElementChild;
  for (let t = 0; t < 3; t++) { // les marges internes du graphique prennent quelques pixels : on élargit d'autant
    const x = chart.scales.x, margin = k > 0 ? 4 : 0; // le « 1 » n'est pas coupé par le bord de l'écran
    const want = x.getPixelForValue(k) - margin, room = box.wrap.scrollWidth - box.wrap.clientWidth;
    if (want <= room + 0.5 || !inner) { box.wrap.scrollLeft = Math.max(0, want); return; }
    inner.style.width = (parseFloat(inner.style.width) + want - room) + 'px';
    chart.resize();
  }
  box.wrap.scrollLeft = box.wrap.scrollWidth;
}
// la 1re étiquette, au ras de l'écran, est un peu décollée du bord
function edgeLabel(l) {
  const pad = t => (t ? '\u00a0\u00a0' + t : t);
  return Array.isArray(l) ? l.map(pad) : pad(l);
}
function periodXScale(box, color) {
  // 1.8.270 : en Mois (jour par jour), une graduation sous chaque jour
  const grid = box.spec.monthDays ? { display: true, drawOnChartArea: false, drawTicks: true, tickLength: 5, tickColor: color, offset: false } : { display: false };
  return { offset: box.single, afterFit: s => { s.paddingLeft = 0; s.paddingRight = 48; },
    ticks: { align: box.single ? 'center' : 'inner', color, font: { size: box.many ? 9 : 10 }, maxRotation: 0, minRotation: 0, autoSkip: false, padding: 4.5,
      callback: function (v, i) { const l = this.getLabelForValue(v); return i === 0 && !box.single ? edgeLabel(l) : l; } }, grid, border: { display: false } };
}

// 1.8.152 : temps d'entraînement de la période (durées des séances du périmètre choisi), affiché sous le nom du programme
function periodTrainingTimeHtml(scope) {
  // 1.8.171 : même période que le bloc violet (périodes fixes : semaine, mois, 4 mois, année en cours)
  const cal = heroCalendar(), lo = cal[0].start, hiEx = cal[cal.length - 1].endEx;
  const minutes = statsHistory(scope).filter(h => { if (!h.date) return false; const x = dayNumOf(h.date); return x >= lo && x < hiEx; }).reduce((t, h) => t + sessionMinutes(h), 0);
  return minutes > 0 ? `${escapeHtml(fmtHM(minutes))} d'entraînement` : 'Aucun entraînement';
}

// 1.8.159 : quand le contenu change de hauteur (nouvelle période, nouveau programme), la carte qu'on lisait reste à la même place à l'écran.
function progressionSectionKey(el) {
  if (el.id) return el.id;
  const c = ['hero-card', 'regularity-card'].find(k => el.classList.contains(k));
  if (c) return c;
  const t = el.querySelector('.analysis-section-title');
  return t ? t.textContent.trim().split(/\s+/).slice(0, 2).join(' ') : null;
}
function keepReadingPlace(change) {
  const sc = document.getElementById('app-scroll'), head = document.querySelector('header');
  const tab = document.getElementById('tab-progression');
  if (!sc || !head || !tab || document.body.dataset.tab !== 'progression') { change(); return; }
  const limit = head.getBoundingClientRect().bottom;
  const secs = () => [...tab.querySelectorAll('.hero-card, .card')];
  const cur = secs().find(el => !el.hidden && el.getBoundingClientRect().bottom > limit + 1);
  const key = cur ? progressionSectionKey(cur) : null, off = cur ? cur.getBoundingClientRect().top - limit : 0;
  change();
  if (!key) return;
  const fix = () => {
    const el = secs().find(e => progressionSectionKey(e) === key && !e.hidden);
    if (el) sc.scrollTop += el.getBoundingClientRect().top - limit - off;
  };
  fix();
  requestAnimationFrame(fix);
}
function setStatsPeriod(p) {
  if (!PERIODS[p] || p === statsPeriod) return;
  statsPeriod = p;
  try { localStorage.setItem(PERIOD_KEY, p); } catch (e) { /* stockage indisponible : le choix vaut pour cette ouverture */ }
  keepReadingPlace(() => { renderPeriodBar(); renderCharts(); });
}
function renderPeriodBar() {
  document.querySelectorAll('#period-bar [data-period]').forEach(b => {
    const on = b.dataset.period === statsPeriod;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

// --- Régularité -------------------------------------------------------------------------------------------------

function sessionDayNums(hist) { return (hist || []).filter(e => e.date).map(e => dayNumOf(e.date)); }
function countIn(nums, lo, hiEx) { return nums.filter(x => x >= lo && x < hiEx).length; }

// Fréquence en une phrase : « 1 séance tous les 2 jours », « 2 séances tous les jours » ; vide sans séance sur la période
function frequencyText(count, days) {
  if (!count || !days) return '';
  const perDay = count / days;
  let n = 1, k = 1;
  if (perDay >= 0.86) n = Math.max(1, Math.round(perDay));
  else if (perDay >= 0.6) { n = 2; k = 3; }
  else k = Math.max(2, Math.round(1 / perDay));
  if (getLang() === 'en') return `${n} ${n > 1 ? 'workouts' : 'workout'} every ${k > 1 ? k + ' days' : 'day'}`;
  return `${n} ${n > 1 ? 'séances' : 'séance'} tous les ${k > 1 ? k + ' jours' : 'jours'}`;
}

function regularityStats(hist = statsHistory()) {
  const nums = sessionDayNums(hist);
  const w = periodWindow(), prev = periodWindow(statsPeriod, 1);
  const weeksOf = win => Math.max(1, (win.endEx - win.start) / 7);
  const perWeek = countIn(nums, w.start, w.endEx) / weeksOf(w);
  const prevPerWeek = countIn(nums, prev.start, prev.endEx) / weeksOf(prev);
  const round1 = v => Math.round(v * 10) / 10;
  const count = countIn(nums, w.start, w.endEx), prevCount = countIn(nums, prev.start, prev.endEx);
  // semaines (jours pour la semaine) où il y a eu au moins une séance, dans la fenêtre
  const dayMode = statsPeriod === 'week';
  const unitKeys = new Set(nums.filter(x => x >= w.start && x < w.endEx).map(x => dayMode ? x : mondayNum(x)));
  let total = 0;
  if (dayMode) total = 7;
  else { for (let s = mondayNum(w.start); s < w.endEx; s += 7) total++; }
  // séries de semaines d'affilée sur tout l'historique du périmètre
  const weeks = new Set(nums.map(mondayNum));
  let cur = mondayNum(periodTodayNum());
  if (!weeks.has(cur)) cur -= 7; // la semaine en cours n'est pas encore perdue
  let streak = 0;
  while (weeks.has(cur)) { streak++; cur -= 7; }
  let best = 0, run = 0, last = null;
  [...weeks].sort((a, b) => a - b).forEach(x => { run = (last !== null && x - last === 7) ? run + 1 : 1; best = Math.max(best, run); last = x; });
  return {
    count, countDelta: count - prevCount, perWeek: round1(perWeek), delta: round1(perWeek - prevPerWeek), hasPrev: prevPerWeek > 0 || nums.some(x => x < w.start),
    frequency: frequencyText(count, w.endEx - w.start),
    active: unitKeys.size, total, dayMode, streak, best: Math.max(best, streak), any: nums.length > 0
  };
}

function dayKeyOf(num) { const d = dayDate(num); return `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}`; }
// Records battus sur une période (jours numérotés [start, endEx[), comparés à tout ce qui précède
function periodRecordsIn(hist, start, endEx) { return recordsBeatenIn(hist, null, { lo: dayKeyOf(start), hiEx: dayKeyOf(endEx) }); }
// Libellé court d'une tranche (trophées) : « 07/12 » (jour, semaine) ou « déc. » (mois)
function bucketShort(b, unit) {
  const d = dayDate(b.start);
  if (unit === 'month') return d.toLocaleDateString(uiLocale(), { month: 'short', timeZone: 'UTC' });
  return `${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)}`;
}
// Libellé d'une ligne du bloc de volume : « Aujourd'hui », « Cette semaine », « Ce mois-ci » ou la tranche
function bucketRowLabel(b, unit, current) {
  if (current) return { day: "Aujourd'hui", week: 'Cette semaine', month: 'Ce mois-ci' }[unit];
  const d = dayDate(b.start), en = getLang() === 'en';
  if (unit === 'month') { const t = d.toLocaleDateString(uiLocale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }); return t.charAt(0).toUpperCase() + t.slice(1); }
  if (unit === 'day') return d.toLocaleDateString(uiLocale(), { weekday: 'short', timeZone: 'UTC' }).replace('.', '') + ` ${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)}`;
  return (en ? 'Week of ' : 'Semaine du ') + `${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)}`;
}

function periodPhrase() {
  return { week: '7 derniers jours', month: '4 dernières semaines', semester: '6 derniers mois', year: '12 derniers mois' }[statsPeriod];
}
function periodPrevPhrase() {
  return { week: 'vs 7 jours précédents', month: 'vs 4 semaines précédentes', semester: 'vs 6 mois précédents', year: 'vs 12 mois précédents' }[statsPeriod];
}

// Une icône au trait par ligne de la Régularité
const REG_ICONS = {
  count: '<path transform="rotate(-45 12 12)" d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  freq: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  week: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M7 15h.01M12 15h.01M17 15h.01"/>',
  active: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  streak: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4.1 2-6 .5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  best: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 15v3c-2 .6-3 2-3 4M14 15v3c2 .6 3 2 3 4M18 2H6v7a6 6 0 0 0 12 0z"/>'
};
function regIcon(k) { return `<svg class="reg-icon" viewBox="0 0 24 24" aria-hidden="true">${REG_ICONS[k]}</svg>`; }

function regularityCardHtml() {
  const r = regularityStats();
  if (!r.any) return '';
  const num = v => fmtNum(v, { minimumFractionDigits: 0, maximumFractionDigits: 1 });
  // la phrase de fréquence se range dans les colonnes des autres lignes : le nombre à gauche, le reste à droite
  const [freqN, ...freqRest] = r.frequency.split(' '), freqLabel = freqRest.join(' ');
  const freqRow = r.frequency ? `<div class="reg-row reg-freq">${regIcon('freq')}<span class="reg-value">${freqN}</span><span class="reg-label">${freqLabel.charAt(0).toUpperCase() + freqLabel.slice(1)}</span></div>` : '';
  return `<div class="card regularity-card"><h2 class="analysis-section-title">Régularité</h2>
    <p class="reg-period">${periodPhrase()}</p>
    <div class="reg-list">
      <div class="reg-row">${regIcon('count')}<span class="reg-value">${r.count}</span><span class="reg-label">${r.count > 1 ? 'Séances' : 'Séance'}</span></div>
      ${freqRow}
      <div class="reg-row">${regIcon('week')}<span class="reg-value">${num(r.perWeek)}</span><span class="reg-label">Séances par semaine</span></div>
      <div class="reg-row">${regIcon('active')}<span class="reg-value">${r.active}<span class="reg-of"> / ${r.total}</span></span><span class="reg-label">${r.dayMode ? 'Jours actifs' : 'Semaines actives'}</span></div>
      <div class="reg-row">${regIcon('streak')}<span class="reg-value">${r.streak}</span><span class="reg-label">Semaines d’affilée</span></div>
      <div class="reg-row sub">${regIcon('best')}<span class="reg-best">${r.best}</span><span class="reg-label">Ta meilleure série</span></div>
    </div></div>`;
}
