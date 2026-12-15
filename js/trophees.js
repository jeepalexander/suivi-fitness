// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Onglet Trophées (1.8.177, co-auteur : Claude) : total des trophées de la période (records battus + paliers de séances),
// graphique, liste des records et suivi vers le prochain palier. La période est celle de l'en-tête ; tous programmes confondus (pas de choix de programme).

const SESSION_MILESTONES = [10, 25, 50, 100, 150, 200, 300, 400, 500, 750, 1000];

// 1.8.214 (co-auteur : Claude) : trophée « Volume record » : une séance dont le tonnage dépasse celui de toutes les séances
// d'avant (même règle que la fin de séance, js/seance.js, et l'affiche de js/carte.js : les séances de décharge ne le gagnent pas)
function volumeRecordsIn(hist, start, endEx) {
  const H = (hist || []).filter(h => h.date).slice().sort((a, b) => a.date.localeCompare(b.date) || ((a.id || 0) - (b.id || 0)));
  const out = [];
  let max = 0;
  H.forEach(h => {
    const t = parseFloat(h.tonnage) || 0, x = dayNumOf(h.date);
    if (t > max && max > 0 && !h.isDeload && x >= start && x < endEx) out.push({ id: h.id, date: h.date, cur: t, prev: max });
    if (t > max) max = t;
  });
  return out;
}

// Paliers de régularité : séances cumulées, tous programmes confondus
function sessionTrophies(history = state.history) {
  const dates = (history || []).filter(e => e.date).map(e => e.date).sort();
  const earned = SESSION_MILESTONES.filter(m => m <= dates.length).map(m => ({ n: m, date: dates[m - 1] }));
  const next = SESSION_MILESTONES.find(m => m > dates.length) || null;
  return { count: dates.length, earned, next, previous: earned.length ? earned[earned.length - 1].n : 0 };
}

// Une colonne par jour, semaine ou mois de la période. Un record compte dans chaque colonne où il est battu ;
// le total, le graphique et la liste (« ×2 ») partent du même compte.
function periodTrophies(hist = state.history) {
  const w = periodWindow();
  const milestones = sessionTrophies().earned.filter(e => periodContains(e.date));
  const cols = [], times = new Map();
  for (let s = w.start; s < w.endEx; s = bucketNextNum(s, w.unit)) {
    const b = { start: s, endEx: bucketNextNum(s, w.unit) };
    const records = periodRecordsIn(hist, b.start, b.endEx);
    records.forEach(r => times.set(r.name, (times.get(r.name) || 0) + 1));
    const paliers = milestones.filter(e => { const x = dayNumOf(e.date); return x >= b.start && x < b.endEx; }).length
      + volumeRecordsIn(hist, b.start, b.endEx).length;
    const tick = w.unit === 'month' && w.n > 7 ? bucketTick(b, 'month', false) : bucketShort(b, w.unit);
    cols.push({ key: dayKeyOf(s).slice(0, w.unit === 'month' ? 7 : 10), label: Array.isArray(tick) ? tick[0] : tick, count: records.length + paliers });
  }
  const records = periodRecordsList(hist).map(r => Object.assign(r, { times: times.get(r.exercise) || 1 }));
  return { cols, records, milestones: milestones.slice().reverse(), volume: volumeRecordsIn(hist, w.start, w.endEx), total: cols.reduce((n, c) => n + c.count, 0) };
}

function trophyChartHtml(t) {
  const max = Math.max(1, ...t.cols.map(c => c.count));
  const aria = 'Trophées par période : ' + t.cols.map(c => `${c.label} ${c.count}`).join(', ');
  const cols = t.cols.map(c => `<div class="trophy-col${c.count ? '' : ' zero'}" data-key="${c.key}"><div class="trophy-bar">
      <span class="trophy-n">${c.count}</span>
      ${c.count ? `<span class="trophy-ico">${TROPHY_SVG}</span>` : '<span class="trophy-dot"></span>'}
      <span class="trophy-stem" style="height:${c.count ? Math.round(84 * c.count / max) : 0}px"></span></div><span class="trophy-month">${c.label}</span></div>`).join('');
  return `<div class="card trophy-card"><h2 class="analysis-section-title">Trophées</h2>
    <div class="weight-current"><span class="weight-value" id="trophy-total">${t.total}</span><span class="weight-unit" id="trophy-period">sur les ${periodPhrase()}</span></div>
    <div class="trophy-chart" role="img" aria-label="${escapeHtml(aria)}"><div class="trophy-grid" aria-hidden="true"><span></span><span></span><span></span></div>
    <div class="trophy-cols${t.cols.length > 7 ? ' many' : ''}">${cols}</div></div></div>`;
}

// Icônes de la liste : poids (haltère), cardio (pouls), régularité (calendrier coché) ; mêmes dessins que les gélules de Progression
const RECORD_ICONS = {
  weight: '<path transform="rotate(-45 12 12)" d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  cardio: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  volume: '<rect x="3" y="15.5" width="18" height="5" rx="1.5"/><rect x="5.5" y="9.5" width="13" height="5" rx="1.5"/><rect x="8" y="3.5" width="8" height="5" rx="1.5"/>',   // disques empilés (1.8.214)
  streak: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/>'
};
// Carte à partager (js/carte.js) : records de charge et de cardio (ni poids du corps, ni gainage) ; icône SHARE_SVG de js/partage.js
const recordShare = r => {
  const cardio = !!r.cardio && exInfo(r.exercise).cardio;
  const temps = r.temps != null ? ` data-temps="${Math.round(r.temps)}"` : '';
  if (!cardio && !r.bw && r.temps == null && (r.cardio || r.valueText)) return '';
  const gain = cardio ? r.improvementText : Math.round(r.improvement * 100) / 100;
  const bw = r.bw ? ` data-bw="${escapeHtml(JSON.stringify(r.bw))}"` : '';
  return `<button type="button" class="record-share" aria-label="Partager le record" data-ex="${escapeHtml(r.exercise)}" data-kg="${r.newMax}" data-gain="${escapeHtml(String(gain))}" data-cardio="${cardio ? 1 : 0}"${bw}${temps} data-onclick="partagerRecordListe(this)">${SHARE_SVG}</button>`;
};
const recordIcon = k => `<span class="record-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${RECORD_ICONS[k]}</svg></span>`;

// Trois blocs de couleur : régularité (ambre), force (vert), cardio (bleu) ; un bloc sans ligne n'est pas affiché
function trophyListHtml(t) {
  const line = r => `<div class="record-item">
      <span class="record-exercise">${recordIcon(r.cardio ? 'cardio' : 'weight')}<span>${escapeHtml(r.exercise)}</span>${r.times > 1 ? ` <span class="record-times">×${r.times}</span>` : ''}</span>
      <span class="record-value">${r.valueText || fmtNum(r.newMax, { maximumFractionDigits: 2 }) + ' kg'}</span>
      <span class="record-improvement">${r.improvementText || '+' + fmtNum(r.improvement, { maximumFractionDigits: 2 }) + ' kg'}</span>${recordShare(r)}</div>`;
  const block = (kind, rows) => rows ? `<div class="records-list records-${kind}">${rows}</div>` : '';
  // 1.8.214 : « Volume record » en tête du bloc ambre (trophées de séance) : le dernier tonnage record de la période, « ×N » s'il a été battu plusieurs fois
  const v = (t.volume || [])[t.volume ? t.volume.length - 1 : 0];
  const volume = v ? `<div class="record-item record-volume">
      <span class="record-exercise">${recordIcon('volume')}<span>Volume record</span>${t.volume.length > 1 ? ` <span class="record-times">×${t.volume.length}</span>` : ''}</span>
      <span class="record-value">${fmtNum(v.cur / 1000, { maximumFractionDigits: 2 })} t</span>
      <button type="button" class="record-share" aria-label="Partager le record" data-id="${escapeHtml(String(v.id))}" data-onclick="partagerVolumeListe(this)">${SHARE_SVG}</button></div>` : '';
  const streak = volume + t.milestones.map(e => `<div class="record-item record-milestone">
      <span class="record-exercise">${recordIcon('streak')}<span>Trophée de régularité</span></span><span class="record-value">${e.n} séances</span>
      <button type="button" class="record-share" aria-label="Partager le record" data-n="${e.n}" data-onclick="partagerRegulariteListe(this)">${SHARE_SVG}</button></div>`).join('');
  const strength = t.records.filter(r => !r.cardio).map(line).join('');
  const cardio = t.records.filter(r => r.cardio).map(line).join('');
  const html = block('streak', streak) + block('strength', strength) + block('cardio', cardio);
  return `<div class="records-blocks" id="records-card" aria-label="Records des ${periodPhrase()}">${html || '<p class="analysis-none">Aucun record sur cette période</p>'}</div>`;
}

function sessionTrophiesHtml() {
  const t = sessionTrophies();
  const n = (state.history || []).filter(h => h.date && periodContains(h.date)).length;
  const next = t.next ? `<div class="reg-next"><div class="reg-next-head"><span class="reg-label">Prochain trophée</span><span class="reg-value">${t.next}<span class="reg-of"> séances</span></span></div>
      <div class="bar-track"><div class="bar-fill current" style="width:${Math.round(100 * (t.count - t.previous) / (t.next - t.previous))}%"></div></div>
      <p class="reg-remaining"><span class="reg-remaining-n">${t.next - t.count}</span> <span class="reg-remaining-t">${t.next - t.count > 1 ? 'séances à faire' : 'séance à faire'}</span> <span class="reg-total">· ${t.count} au total</span></p></div>` : '';
  return `<div class="card sessions-trophy-card"><h2 class="analysis-section-title">Trophées de régularité</h2>
    <div class="weight-current"><span class="weight-value">${n}</span><span class="weight-unit">${n > 1 ? 'séances' : 'séance'} sur les ${periodPhrase()}</span></div>${next}</div>`;
}

function renderTrophies() {
  const box = document.getElementById('trophies');
  if (!box) return;
  if (!(state.history || []).length) {
    box.innerHTML = `<div class="card analysis-empty"><p>Aucune donnée disponible.</p><p class="analysis-empty-hint">Enregistre des séances pour gagner des trophées !</p></div>`;
    return;
  }
  const t = periodTrophies();
  box.innerHTML = trophyChartHtml(t) + trophyListHtml(t) + sessionTrophiesHtml();
  cartePrecharger();   // 1.8.225 : polices et images des affiches prêtes avant le toucher
}
