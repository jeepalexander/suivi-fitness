// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Méta-analyse (1.8.220, co-auteur : Claude) : choix « Méta-analyse » de « Voir les statistiques de » (Progression).
// Une page à part, tous programmes confondus depuis la 1re séance, sans période :
//   1. Force globale : pour chaque exercice fait au moins 6 fois (hors décharge), 1RM estimé (ou répétitions au poids
//      du corps) rapporté à la valeur typique de ses 3 premières séances ; chaque semaine, meilleure des 3 dernières
//      séances de l'exercice ; point de la semaine = l'exercice du milieu (médiane). Courbe verte (progression) / ambre (palier).
//   2. Parcours : palier = moins de +3 % sur 3 semaines ; une phase de moins de 2 semaines rejoint la précédente.
//      1.8.284 : une semaine pas encore finie, ou avec une séance de décharge, n'est pas jugée (elle prolonge la phase en
//      cours) ; une reprise s'appelle « Redécollage » 3 semaines, puis « Ascension ».
//   3. Niveau : choix Homme / Femme et année de naissance (state.profil, sur le téléphone). Âge de forme = plus jeune
//      tranche d'âge dont on dépasse la moyenne (normes de la population générale du Cooper Institute : développé couché
//      et presse à cuisses). Barres : repères de pratiquants (1RM ÷ poids), ajustés à l'âge (coefficients McCulloch après
//      40 ans, Foster avant 23 ans), trait bleu = moyenne des pratiquants du même âge.
//   4. Cardio : allure aux 500 m par machine ; test de 12 minutes facultatif (test de Cooper, state.cardioTests).
//   5. Ta force (1.8.284) : les 3 plus gros gains des 2 dernières semaines (force estimée : au moins +10 %), sinon rien.
//   6. « À ce rythme… » : tendance des charges soulevées (répétitions au poids du corps) des 6 dernières séances d'un exercice pratiqué depuis moins de 3 semaines et proche
//      de son record ; date à laquelle la tendance dépasse le record. Le record affiché est la série la plus lourde
//      réellement faite (comme les Trophées), jamais un 1RM estimé ; même règle pour les bonds.
// Textes : français dans le code ; l'anglais passe par L(fr, en) (les textes changent avec les nombres).
(function () {
  'use strict';

  const L = (fr, en) => (typeof getLang === 'function' && getLang() === 'en' ? en : fr);
  const MOIS_FR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const MOIS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MOIS_LONG_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const MOIS_LONG_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ddate = n => new Date(n * 86400000);
  const court = n => { const d = ddate(n), j = d.getUTCDate(); return L(`${j === 1 ? '1er' : j} ${MOIS_FR[d.getUTCMonth()]}`, `${j} ${MOIS_EN[d.getUTCMonth()]}`); };
  const vers = n => {
    const d = ddate(n), j = d.getUTCDate(), m = d.getUTCMonth();
    if (getLang && getLang() === 'en') return `${j <= 10 ? 'early' : j <= 20 ? 'mid' : 'late'} ${MOIS_LONG_EN[m]}`;
    return j <= 10 ? `début ${MOIS_LONG_FR[m]}` : j <= 20 ? `mi-${MOIS_LONG_FR[m]}` : `fin ${MOIS_LONG_FR[m]}`;
  };
  const med = a => { const s = a.slice().sort((x, y) => x - y), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
  const pct = v => `${v >= 0 ? '+' : '−'}${fmtNum(Math.abs(Math.round(v * 100)))} %`;
  const mmss = x => `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, '0')}`;
  const esc = s => escapeHtml(String(s));

  // --- Repères de pratiquants (1RM ÷ poids du corps ; tractions : répétitions), début de chaque niveau ---
  // Gain de force par mois jugé normal : novice, intermédiaire, avancé (choix de l'app, voir metaAnalysis)
  const RYTHME_ATTENDU = [[0.03, 0.10], [0.015, 0.05], [0.005, 0.02]];
  const NIVEAUX = [['Débutant', 'Beginner'], ['Novice', 'Novice'], ['Intermédiaire', 'Intermediate'], ['Avancé', 'Advanced'], ['Élite', 'Elite']];
  const REPERES = {
    h: { 'Développé couché': [0.5, 0.75, 1.25, 1.75, 2.0], 'Squat': [0.75, 1.25, 1.5, 2.25, 2.75], 'Soulevé de terre': [1.0, 1.5, 2.0, 2.5, 3.0], 'Tractions': [0, 6, 13, 22, 31] },
    f: { 'Développé couché': [0.25, 0.5, 0.75, 1.0, 1.5], 'Squat': [0.5, 0.75, 1.25, 1.5, 2.0], 'Soulevé de terre': [0.5, 1.0, 1.25, 1.75, 2.5], 'Tractions': [0, 1, 5, 10, 15] }
  };
  // Coefficients d'âge : les repères sont divisés par ce nombre (McCulloch après 40 ans, Foster avant 23 ans)
  const AGE_COEF = { 14: 1.23, 15: 1.18, 16: 1.13, 17: 1.08, 18: 1.06, 19: 1.04, 20: 1.03, 21: 1.02, 22: 1.01, 41: 1.01, 42: 1.02, 43: 1.031, 44: 1.043, 45: 1.055, 46: 1.068, 47: 1.081, 48: 1.095, 49: 1.109, 50: 1.123, 51: 1.136, 52: 1.149, 53: 1.162, 54: 1.175, 55: 1.188, 56: 1.201, 57: 1.214, 58: 1.228, 59: 1.244, 60: 1.26, 65: 1.36, 70: 1.48, 75: 1.62, 80: 1.78 };
  function ageCoef(a) {
    if (!a) return 1;
    a = Math.max(14, Math.min(80, a));
    if (a >= 23 && a <= 40) return 1;
    let k = a; while (AGE_COEF[k] === undefined) k--;
    return AGE_COEF[k];
  }
  // --- Population générale (The Cooper Institute ; ACSM, ACE) : 1RM ÷ poids, par tranche 20-29 … 60+ ---
  const TRANCHES = ['20-29', '30-39', '40-49', '50-59', '60+'];
  const COOPER = {
    'Développé couché': { pc: [5, 20, 40, 60, 80, 95],
      h: [[0.72, 0.88, 0.99, 1.14, 1.32, 1.63], [0.65, 0.78, 0.88, 0.98, 1.12, 1.35], [0.59, 0.72, 0.80, 0.88, 1.00, 1.20], [0.53, 0.63, 0.71, 0.79, 0.90, 1.05], [0.49, 0.57, 0.66, 0.72, 0.82, 0.94]],
      f: [[0.44, 0.51, 0.59, 0.70, 0.80, 1.01], [0.39, 0.47, 0.53, 0.60, 0.70, 0.82], [0.35, 0.43, 0.50, 0.54, 0.62, 0.77], [0.31, 0.39, 0.44, 0.48, 0.55, 0.68], [0.26, 0.38, 0.43, 0.47, 0.54, 0.72]] },
    'Presse à cuisses': { pc: [10, 50, 90],
      h: [[1.51, 1.91, 2.27], [1.39, 1.71, 2.07], [1.32, 1.62, 1.92], [1.22, 1.52, 1.80], [1.18, 1.43, 1.73]],
      f: [[1.27, 1.44, 1.82], [1.08, 1.27, 1.61], [1.02, 1.18, 1.48], [0.86, 1.05, 1.37], [0.85, 0.99, 1.32]] }
  };
  const tranche = a => (a < 30 ? 0 : a < 40 ? 1 : a < 50 ? 2 : a < 60 ? 3 : 4);
  const moyenne = (t, pc) => { const i = pc.indexOf(50); return i >= 0 ? t[i] : (t[2] + t[3]) / 2; };
  function centile(t, pc, r) {
    if (r <= t[0]) return { v: pc[0], moins: true };
    if (r >= t[t.length - 1]) return { v: pc[pc.length - 1], plus: true };
    let i = 0; while (r >= t[i + 1]) i++;
    return { v: Math.round(pc[i] + (pc[i + 1] - pc[i]) * (r - t[i]) / (t[i + 1] - t[i])) };
  }
  // --- Test de Cooper (12 min) : seuils Sous la moyenne / Moyenne / Au-dessus / Excellent (Cooper 1968) ---
  const T12 = ['20-29', '30-39', '40-49', '50+'];
  const COOPER12 = {
    h: [[1600, 2200, 2400, 2800], [1500, 1900, 2300, 2700], [1400, 1700, 2100, 2500], [1300, 1600, 2000, 2400]],
    f: [[1500, 1800, 2200, 2700], [1400, 1700, 2000, 2500], [1200, 1500, 1900, 2300], [1100, 1400, 1700, 2200]]
  };
  const CAT12 = [['Faible', 'Poor'], ['Sous la moyenne', 'Below average'], ['Dans la moyenne', 'Average'], ['Au-dessus de la moyenne', 'Above average'], ['Excellent', 'Excellent']];

  // --- Profil (sur le téléphone, dans l'état : suit les sauvegardes) ---
  function profil() {
    const p = (state && state.profil && typeof state.profil === 'object') ? state.profil : {};
    const y = parseInt(p.naissance, 10), now = new Date().getFullYear();
    return { sexe: p.sexe === 'h' || p.sexe === 'f' ? p.sexe : null, naissance: y >= now - 100 && y <= now - 10 ? y : null };
  }
  function setProfil(k, v) {
    state.profil = Object.assign({}, state.profil && typeof state.profil === 'object' ? state.profil : {}, { [k]: v });
    saveState();
  }
  function cardioTests() {
    return (Array.isArray(state.cardioTests) ? state.cardioTests : [])
      .filter(t => t && /^\d{4}-\d{2}-\d{2}$/.test(t.date) && (parseFloat(t.m) || 0) > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  // ------------------------------------------------------------------------------------------------------------------
  // Calcul
  // ------------------------------------------------------------------------------------------------------------------
  function metaAnalysis() {
    const all = (state.history || []).filter(h => h && h.date).slice()
      .sort(compareSessions);
    if (!all.length) return null;
    // 1.8.284 (choix de l'autrice) : d'une séance de décharge, seuls comptent les exercices qui battent leur record
    const hist = all.filter(h => Array.isArray(h.exercises));
    const ser = {}, reel = {}, lourd = {}, cardio = {}, allure = {};
    hist.forEach(h => {
      const day = dayNumOf(h.date);
      mergeExercises(h.exercises).forEach(ex => {
        const n = canonicalExerciseName(ex.name || '');
        if (!n) return;
        if (ex.cardio) {
          (ex.sets || []).forEach(t => {
            const sec = parseFloat(t.seconds) || 0, m = parseFloat(t.meters) || 0;
            if (!(sec > 0 && m > 0)) return;
            const pace = sec / m * 500, mieux = allure[n] !== undefined && pace < allure[n];
            if (allure[n] === undefined || mieux) allure[n] = pace;
            if (!h.isDeload || mieux) (cardio[n] = cardio[n] || []).push({ n: day, pace });
          });
          return;
        }
        if (h.isDeload && !beatsRecordIn(h, n)) return;
        const sets = (ex.sets || []).filter(isPerformedSet), mode = exMode(n);
        let v = null;
        if (mode === 'bw') { const b = bestBodyweightSet(sets); v = b ? b.reps : null; }
        else if (mode === 'weight') v = estimateOneRepMax(sets);
        if (v) (ser[n] = ser[n] || []).push({ n: day, v });
        // Record réellement fait : la série la plus lourde (au poids du corps : plus fort lest, puis répétitions)
        const top = topSetOf({ exercises: [ex] }, n);
        if (top && beatsTopSet(top, reel[n])) reel[n] = top;
        if (top && mode === 'weight') (lourd[n] = lourd[n] || []).push({ n: day, v: top.w });
      });
    });
    const first = dayNumOf(all[0].date), last = dayNumOf(all[all.length - 1].date), today = periodTodayNum();

    // 1. Force globale, semaine par semaine (du lundi au dimanche)
    const base = {};
    Object.keys(ser).forEach(n => { if (ser[n].length >= 6) base[n] = med(ser[n].slice(0, 3).map(p => p.v)); });
    const weeks = [];
    for (let w = mondayNum(first); w <= last; w += 7) {
      const rs = [];
      Object.keys(base).forEach(n => {
        const pts = ser[n].filter(p => p.n < w + 7).map(p => p.v);
        if (pts.length >= 3) rs.push(Math.max(...pts.slice(-3)) / base[n]);
      });
      const nonJugee = w + 6 >= today || all.some(h => { const d = dayNumOf(h.date); return h.isDeload && d >= w && d < w + 7; });
      weeks.push({ w, idx: rs.length ? 100 * med(rs) : null, nonJugee });
    }
    let prev = 100; weeks.forEach(x => { if (x.idx === null) x.idx = prev; prev = x.idx; });

    // 2. Phases
    weeks.forEach((x, i) => { x.k = i < 2 ? 'up' : (x.idx / weeks[Math.max(0, i - 3)].idx - 1 >= 0.03 ? 'up' : 'flat'); });
    let runs = [];
    weeks.forEach(x => { const r = runs[runs.length - 1]; if (r && x.nonJugee) r.to = x; else if (r && r.k === x.k) { r.to = x; r.n++; } else runs.push({ k: x.k, from: x, to: x, n: 1 }); });
    runs = runs.reduce((o, r) => { const p = o[o.length - 1]; if (p && r.n < 2) p.to = r.to; else o.push(r); return o; }, []);
    runs = runs.reduce((o, r) => { const p = o[o.length - 1]; if (p && p.k === r.k) p.to = r.to; else o.push(r); return o; }, []);
    // Reprise de plus de 3 semaines : « Redécollage » les 3 premières, « Ascension » ensuite
    runs = runs.flatMap((r, i) => {
      const a = weeks.indexOf(r.from), z = weeks.indexOf(r.to);
      return r.k === 'up' && i && z - a >= 3 ? [{ k: 'up', from: r.from, to: weeks[a + 2] }, { k: 'up', asc: true, from: weeks[a + 3], to: r.to }] : [r];
    });
    const phases = runs.map((r, i) => {
      const before = i ? runs[i - 1].to.idx : 100;
      const nom = r.k === 'flat' ? (i === runs.length - 1 ? L('Stabilisation', 'Levelling off') : L('Palier', 'Plateau')) : r.asc ? L('Ascension', 'Climb') : i === 0 ? L('Démarrage', 'Start') : L('Redécollage', 'Take-off');
      return { k: r.k, nom, from: r.from.w, to: r.to.w + 6, gain: r.to.idx / before - 1, sem: Math.round((r.to.w - r.from.w) / 7) + 1, enCours: i === runs.length - 1 };
    });

    // 3. Niveau
    const P = profil(), bw = latestBodyWeight();
    const age = P.naissance ? new Date().getFullYear() - P.naissance : null, coef = ageCoef(age);
    const TABLE = REPERES[P.sexe || 'h'];
    // 1.8.247 (son choix, 15 déc.) : si le soulevé de terre roumain est celui de la routine actuelle (fait plus récemment
    // que le classique), il prend sa place, avec les repères du classique abaissés de 25 % (écart moyen de charge entre les deux)
    const RDL = 'Soulevé de terre roumain', SDT_CORR = 0.75;
    const niveaux = !bw ? [] : Object.keys(TABLE).map(cle => {
      const roumain = cle === 'Soulevé de terre' && ser[RDL] && (!ser[cle] || ser[RDL][ser[RDL].length - 1].n > ser[cle][ser[cle].length - 1].n);
      return { cle, n: roumain ? RDL : cle, k: roumain ? SDT_CORR : 1 };
    }).filter(x => ser[x.n]).map(({ cle, n, k }) => {
      const s = ser[n], best = Math.max(...s.slice(-6).map(p => p.v)), tractions = n === 'Tractions';
      const rep = TABLE[cle].map(t => (tractions ? Math.round(t / coef) : t * k / coef));
      const ratio = tractions ? best : best / bw;
      let lv = 0; rep.forEach((t, i) => { if (ratio >= t) lv = i; });
      const pos = lv >= 4 ? 1 : (ratio - rep[lv]) / ((rep[lv + 1] - rep[lv]) || 1);
      const l6 = s.slice(-6).map(p => p.v), stable = Math.max(...l6.slice(-3)) <= Math.max(...l6.slice(0, 3)) * 1.02;
      const moy = tractions ? rep[2] : Math.round(rep[2] * bw / 2.5) * 2.5;
      return { n, best, ratio, lv, pos: Math.max(0, Math.min(1, pos)), stable, moy, seances: s.length, reel: reel[n], longues: !!(reel[n] && reel[n].r > 12), transpose: k !== 1 };
    });
    let pop = null;
    if (P.sexe && age && bw) {
      const tr = tranche(age);
      const tests = Object.keys(COOPER).filter(n => ser[n] && ser[n].length >= 6).map(n => {
        const N = COOPER[n], tab = N[P.sexe], r = Math.max(...ser[n].slice(-6).map(p => p.v)) / bw;
        let jeune = TRANCHES.length; for (let k = 0; k < TRANCHES.length; k++) if (r >= moyenne(tab[k], N.pc)) { jeune = k; break; }
        return { n, c: centile(tab[tr], N.pc, r), jeune };
      });
      if (tests.length) pop = { tr, tests, jeune: Math.max(...tests.map(t => t.jeune)) };
    }

    // 4. Cardio
    const cardioList = Object.keys(cardio).filter(n => cardio[n].length >= 3).map(n => {
      const c = cardio[n], d0 = med(c.slice(0, 3).map(p => p.pace)), best = Math.min(...c.map(p => p.pace));
      return { n, nb: c.length, d0, best, gain: 1 - best / d0 };
    }).sort((a, b) => b.nb - a.nb);
    const tests12 = cardioTests(), t12 = tests12[tests12.length - 1];
    let test = null;
    if (t12) {
      test = { d: parseFloat(t12.m), date: t12.date, vo2: Math.round((parseFloat(t12.m) - 504.9) / 44.73) };
      if (P.sexe && age) {
        const tr = age < 30 ? 0 : age < 40 ? 1 : age < 50 ? 2 : 3, tab = COOPER12[P.sexe];
        let cat = 0; tab[tr].forEach((t, i) => { if (test.d >= t) cat = i + 1; });
        let jeune = 4; for (let k = 0; k < 4; k++) if (test.d >= (tab[k][1] + tab[k][2]) / 2) { jeune = k; break; }
        Object.assign(test, { tr, cat, jeune });
      }
    }

    // 5. Projections : d'après les seules charges réellement soulevées (répétitions au poids du corps)
    const proj = [];
    Object.keys(ser).forEach(n => {
      const bw = exMode(n) === 'bw', s = bw ? ser[n] : lourd[n]; if (!s || s.length < 5 || today - s[s.length - 1].n > 21 || !reel[n]) return;
      const pts = s.slice(-6), mx = pts.reduce((a, p) => a + p.n, 0) / pts.length, my = pts.reduce((a, p) => a + p.v, 0) / pts.length;
      const sxx = pts.reduce((a, p) => a + (p.n - mx) ** 2, 0);
      const b = sxx ? pts.reduce((a, p) => a + (p.n - mx) * (p.v - my), 0) / sxx : 0;
      const rec = bw ? reel[n].r : reel[n].w;
      if (b <= 0 || s[s.length - 1].v < rec * 0.95) return;
      let when = Math.round(((bw ? rec + 1 : rec + 2.5) - my) / b + mx); if (when < today + 7) when = today + 7;
      if (when - today <= 120) proj.push({ n, rec: reel[n], when, bw });
    });
    proj.sort((a, b) => a.when - b.when);
    const lastIdx = weeks[weeks.length - 1].idx, w8 = weeks[Math.max(0, weeks.length - 9)].idx;
    const mois = Math.max(1, (weeks.length - 1 - Math.max(0, weeks.length - 9)) / 4.35);
    const rythmeMois = (lastIdx / w8 - 1) / mois;

    // 6. Vitesse et régularité (1.8.229) : vitesse comparée au niveau médian des 4 grands exercices (sinon à
    // l'ancienneté depuis la 1re séance : < 6 mois novice, < 2 ans intermédiaire) ; fourchettes par mois choisies dans
    // l'ordre des gains de l'ACSM (≈ 40 % non entraînés, 20 % moyennement entraînés, 10 % avancés, Kraemer et Ratamess 2004)
    let vitesse = null, regularite = null;
    if (weeks.length >= 6) {
      const lvs = niveaux.map(x => x.lv).sort((a, b) => a - b);
      const lvMed = lvs.length ? lvs[Math.floor((lvs.length - 1) / 2)] : null;
      const anc = (today - first) / 30.4;
      const cl = lvMed !== null ? (lvMed <= 1 ? 0 : lvMed === 2 ? 1 : 2) : (anc < 6 ? 0 : anc < 24 ? 1 : 2);
      const [bas, haut] = RYTHME_ATTENDU[cl];
      vitesse = { v: rythmeMois, cl, bas, haut, parNiveau: lvMed !== null, k: rythmeMois < bas ? 0 : rythmeMois > haut ? 2 : 1 };
      const xs = weeks.map((_, i) => i), ys = weeks.map(x => x.idx), mx2 = (xs.length - 1) / 2, my2 = ys.reduce((a, v) => a + v, 0) / ys.length;
      const sxx2 = xs.reduce((a, x) => a + (x - mx2) ** 2, 0), b2 = xs.reduce((a, x, i) => a + (x - mx2) * (ys[i] - my2), 0) / sxx2;
      const sst = ys.reduce((a, v) => a + (v - my2) ** 2, 0), sse = ys.reduce((a, v, i) => a + (v - (my2 + b2 * (i - mx2))) ** 2, 0);
      const r2 = sst ? 1 - sse / sst : 0, paliers = phases.filter(p => p.k === 'flat').length;
      const hausses = weeks.slice(1).filter((x, i) => x.idx > weeks[i].idx + 0.05).length;
      regularite = { r2, paliers, hausses, sur: weeks.length - 1, k: r2 < 0.75 ? 2 : paliers >= 2 ? 1 : 0 };
    }
    // Bond brutal : charge soulevée qui dépasse de plus de 10 % le meilleur des séances précédentes (au moins 4), ces 4 dernières
    // semaines ; une séance faible suivie d'une normale ne compte pas
    const bonds = [];
    Object.keys(lourd).forEach(n => {
      const s = lourd[n];
      for (let i = s.length - 1; i >= 4 && today - s[i].n <= 28; i--) {
        const rec = Math.max(...s.slice(0, i).map(p => p.v));
        if (s[i].v > rec * 1.1) { bonds.push({ n, gain: s[i].v / rec - 1, j: s[i].n }); break; }
      }
    });
    // 7. Ta force : par exercice, record des 2 dernières semaines face au record d'avant (sinon à sa première séance)
    const debut = today - 13, avant = {}, recent = {};
    hist.forEach(h => {
      const j = dayNumOf(h.date);
      new Set(h.exercises.map(x => canonicalExerciseName(x.name || ''))).forEach(n => {
        if (!n || exMode(n) !== 'weight') return;
        const t = topSetOf(h, n);
        if (!t) return;
        if (j < debut || !avant[n]) { if (beatsTopSet(t, avant[n])) avant[n] = t; return; }
        if (beatsTopSet(t, recent[n] || avant[n])) recent[n] = Object.assign({ j }, t);
      });
    });
    const rm = t => estimateOneRepMax([{ weight: t.w, reps: t.r }]);
    const gains = Object.keys(recent).map(n => ({ n, cur: recent[n], avant: avant[n], force: rm(recent[n]) / rm(avant[n]) - 1 }))
      .filter(g => g.force >= 0.1).sort((a, b) => b.force - a.force).slice(0, 3);
    return { gains, first, last, nb: all.length, weeks, phases, niveaux, pop, cardioList, test, proj, bw, age, coef, sexe: P.sexe, naissance: P.naissance,
      total: lastIdx / 100 - 1, rythmeMois, vitesse, regularite, bonds };
  }

  // ------------------------------------------------------------------------------------------------------------------
  // Affichage
  // ------------------------------------------------------------------------------------------------------------------
  const META_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17l5-5 4 3 7-8"/><path d="M15 7h4v4"/><path d="M3 21h18"/></svg>';
  const PEN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
  const TIMER_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>';

  function chartSvg(m, W) {
    const H = 210, Lm = 9, R = 62, T = 24, B = 26; // bord à bord ; R : place des graduations
    const x0 = m.weeks[0].w + 3, x1 = Math.max(x0 + 1, m.weeks[m.weeks.length - 1].w + 3);
    const y0 = Math.min(95, Math.floor(Math.min(...m.weeks.map(x => x.idx)) / 10) * 10 - 5);
    const y1 = Math.max(110, Math.ceil(Math.max(...m.weeks.map(x => x.idx)) / 10) * 10 + 5);
    const X = n => Lm + (n - x0) / Math.max(1, x1 - x0) * (W - Lm - R), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
    const px = x => X(x.w + 3), py = x => Y(x.idx);
    const step = y1 - y0 > 80 ? 20 : 10;
    const grid = [];
    for (let v = Math.ceil(y0 / step) * step; v < y1; v += step) {
      grid.push(`<line x1="0" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" class="mg"/><text x="${W - 13}" y="${Y(v) - 4}" class="mt" text-anchor="end">${v === 100 ? L('départ', 'start') : (v > 100 ? '+' : '−') + Math.abs(v - 100) + ' %'}</text>`);
    }
    const mois = [];
    const span = x1 - x0;
    for (let n = x0; n <= x1; n++) {
      const d = ddate(n);
      // au-delà d'un an, un mois sur deux, puis janvier (écrit comme l'année) et juillet
      if (d.getUTCDate() !== 1 || (span >= 300 && d.getUTCMonth() % (span < 400 ? 2 : 6) !== 0)) continue;
      const nom = span >= 400 && d.getUTCMonth() === 0 ? d.getUTCFullYear() : L(MOIS_FR, MOIS_EN)[d.getUTCMonth()].replace('.', '');
      mois.push(`<text x="${Math.max(17, X(n))}" y="${H - 6}" class="mt" text-anchor="middle">${nom}</text>`);
    }
    const segs = m.phases.map(p => ({ p, w: m.weeks.filter(x => x.w >= p.from - 7 && x.w <= p.to) })).filter(s => s.w.length > 1);
    const pts = w => w.map(x => `${px(x).toFixed(1)},${py(x).toFixed(1)}`).join(' ');
    const area = s => `<polygon points="${px(s.w[0])},${Y(y0)} ${pts(s.w)} ${px(s.w[s.w.length - 1])},${Y(y0)}" class="ma ${s.p.k}"/>`;
    // étiquettes des phases d'au moins 4 semaines ; sur une longue histoire, les plus longues d'abord et jamais l'une sur l'autre
    const labels = () => {
      const placed = [];
      return segs.filter(s => s.p.sem >= 4).sort((a, b) => b.p.sem - a.p.sem).map(s => {
        const mid = s.w[Math.floor(s.w.length / 2)], top = Math.min(...s.w.map(py));
        const text = s.p.k === 'flat' ? L('palier', 'plateau') : pct(s.p.gain);
        const half = text.length * 4.2, x = Math.min(W - R - half, Math.max(half + 4, px(mid))), y = Math.max(12, top - 9);
        if (placed.some(o => Math.abs(o.x - x) < o.half + half + 4 && Math.abs(o.y - y) < 16)) return '';
        placed.push({ x, y, half });
        return `<text x="${x.toFixed(1)}" y="${y}" class="ml-lab ${s.p.k}" text-anchor="middle">${text}</text>`;
      }).join('');
    };
    const lastp = m.weeks[m.weeks.length - 1], lastK = m.phases.length ? m.phases[m.phases.length - 1].k : 'up';
    const one = m.weeks.length === 1 ? `<circle cx="${px(lastp)}" cy="${py(lastp)}" r="5" class="md up"/>` : '';
    // dégradé sous la courbe, et un point au départ, bien visible au bord gauche
    const grad = (k, a, b) => `<linearGradient id="mg-${k}" gradientUnits="userSpaceOnUse" x1="0" y1="${T}" x2="0" y2="${H - B}"><stop offset="0" class="s-${k}" stop-opacity="${a}"/><stop offset=".5" class="s-${k}" stop-opacity="${b}"/><stop offset="1" class="s-${k}" stop-opacity="0"/></linearGradient>`;
    const start = segs.length ? `<circle cx="${px(segs[0].w[0])}" cy="${py(segs[0].w[0])}" r="5" class="md ${segs[0].p.k}"/>` : '';
    return `<svg class="meta-chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${L('Courbe de ta force globale', 'Your overall strength curve')}"><defs>${grad('up', 0.6, 0.3)}${grad('flat', 0.75, 0.4)}</defs>${grid.join('')}${mois.join('')}`
      + segs.map(area).join('') + segs.map(s => `<polyline points="${pts(s.w)}" class="ml ${s.p.k}"/>`).join('')
      + start + labels() + (one || `<circle cx="${px(lastp)}" cy="${py(lastp)}" r="5" class="md ${lastK}"/>`) + '</svg>';
  }

  function phasesHtml(m) {
    return m.phases.map(p => {
      const titre = p.enCours ? (p.k === 'flat' ? L('Palier en cours', 'Ongoing plateau') : L(`${p.nom} en cours`, `${p.nom} in progress`)) : p.nom;
      const quand = p.enCours ? L(`depuis le ${court(p.from)}`, `since ${court(p.from)}`) : `${court(p.from)} → ${court(Math.min(p.to, m.last))}`;
      return `<div class="meta-phase ${p.k}"><span class="meta-dot"></span><span class="meta-ph-text"><b>${titre}</b><span>${quand} · ${p.sem} ${L('sem.', 'wk')}</span></span><span class="meta-ph-val">${pct(p.gain)}</span></div>`;
    }).join('');
  }

  function niveauHtml(m) {
    const sexe = m.sexe, an = m.naissance;
    let html = `<div class="filter-group seg-group meta-sexe" role="radiogroup" aria-label="${L('Repères', 'Benchmarks')}">
        <button type="button" class="filter-btn${sexe === 'h' ? ' active' : ''}" role="radio" aria-checked="${sexe === 'h'}" data-onclick="setMetaSexe('h')">${L('Homme', 'Man')}</button>
        <button type="button" class="filter-btn${sexe === 'f' ? ' active' : ''}" role="radio" aria-checked="${sexe === 'f'}" data-onclick="setMetaSexe('f')">${L('Femme', 'Woman')}</button>
      </div>
      <label class="ed-field meta-age"><input id="meta-naissance" type="number" inputmode="numeric" min="1920" max="${new Date().getFullYear() - 10}" placeholder="${L('Ton année de naissance', 'Your year of birth')}" value="${an || ''}" aria-label="${L('Ton année de naissance', 'Your year of birth')}" data-onchange="setMetaNaissance(this.value)"><span class="meta-age-txt">${m.age ? m.age + L(' ans', ' y/o') : ''}</span><span class="ed-pen">${PEN_SVG}</span></label>`;
    if (!m.bw) return html + `<p class="meta-ask">${L('Ajoute ta pesée dans « Poids corporel » (Progression) pour comparer ta force à ton poids.', 'Add your weight under “Body weight” (Progress) to compare your strength with your weight.')}</p>`;
    if (!sexe) return html + `<p class="meta-ask">${L('Choisis « Homme » ou « Femme » pour comparer ta force aux repères qui te correspondent.', 'Choose “Man” or “Woman” to compare your strength with the right benchmarks.')}</p>`;
    if (m.pop) {
      const p = m.pop, gens = sexe === 'f' ? L('femmes', 'women') : L('hommes', 'men');
      const tr = TRANCHES[p.tr];
      const ageTxt = p.jeune === 0 ? '< 30' + L(' ans', '') : p.jeune >= 5 ? '> 60' + L(' ans', '') : TRANCHES[p.jeune] + L(' ans', '');
      const compare = p.jeune < p.tr ? `<b class="ok">${L(`plus jeune que tes ${m.age} ans`, `younger than your ${m.age}`)}</b>` : p.jeune > p.tr ? `<b class="warn">${L(`au-dessus de tes ${m.age} ans`, `older than your ${m.age}`)}</b>` : L(`comme tes ${m.age} ans`, `in line with your ${m.age}`);
      html += `<div class="meta-forme">
          <div><span class="meta-forme-lab">${L('Âge de forme', 'Fitness age')}</span><span class="meta-forme-big">${ageTxt}</span><span class="meta-forme-sub">${compare}</span></div>
          <div class="meta-pop">${p.tests.map(t => `<span class="meta-forme-lab">${esc(exLabel(t.n))}</span><span class="meta-pop-val">${t.c.moins ? L('moins de ', 'below ') : L('mieux que ', 'better than ')}${t.c.v} %</span>`).join('')}<span class="meta-forme-sub">${L(`des ${gens} de ${tr.replace('+', ' ans et plus')}${p.tr < 4 ? ' ans' : ''}`, `of ${gens} aged ${tr}`)}</span></div>
        </div>`;
    }
    if (m.niveaux.length) {
      html += `<h3 class="meta-h4">${L('Face aux pratiquants qui s’entraînent', 'Compared with people who train')}</h3><div class="meta-lvls">` + m.niveaux.map(x => {
        const tractions = x.n === 'Tractions', ok = x.lv >= 2;
        const val = tractions ? `${x.best} ${L('rép.', 'reps')}` : `${fmtNum(x.best)} kg<small> ${L('estimés', 'est.')}</small>`;
        const ratio = tractions ? L('au poids du corps', 'bodyweight') : `× ${fmtNum(Math.round(x.ratio * 100) / 100)} ${L('ton poids', 'your weight')}`;
        const seg = NIVEAUX.map((_, i) => `<i class="${i < x.lv ? 'f' : i === x.lv ? 'c' : ''}"${i === x.lv ? ` style="--p:${Math.round(x.pos * 100)}%"` : ''}></i>`).join('');
        const etat = ok ? (x.stable ? L(' · stabilisé, satisfaisant', ' · levelled off, good') : L(' · satisfaisant', ' · good'))
          : (x.seances < 6 ? L(' · à confirmer', ' · to be confirmed') : x.stable ? L(' · en palier', ' · plateau') : L(' · en progression', ' · improving'));
        const moy = `${L('moy.', 'avg')}${m.age ? ' ' + m.age + L(' ans', '') : ''} : ${tractions ? x.moy + ' ' + L('rép.', 'reps') : fmtNum(x.moy) + ' kg'}`;
        const reelTxt = x.reel ? `<div class="meta-lvl-reel">${L('en séance', 'in workouts')} : ${fmtNum(x.reel.w)} kg × ${x.reel.r}${x.longues ? ` · <span class="warn">${L('séries longues, estimation basse', 'long sets, low estimate')}</span>` : ''}</div>` : '';
        return `<div class="meta-lvl">
          <div class="meta-lvl-top"><span class="meta-lvl-name">${esc(exLabel(x.n))}</span><span class="meta-lvl-val">${val}</span></div>${reelTxt}
          <div class="meta-lvl-barw"><div class="meta-lvl-bar">${seg}</div><span class="meta-moy"><span>${moy}</span></span></div>
          <div class="meta-lvl-bot"><span class="meta-badge${ok ? ' ok' : ''}">${L(...NIVEAUX[x.lv])}${etat}</span><span>${ratio}</span></div>
        </div>`;
      }).join('') + '</div>';
    }
    if (m.pop) html += `<p class="analysis-note">${L('Âge de forme : la plus jeune tranche d’âge dont tu dépasses la moyenne, au développé couché et à la presse (normes de la population générale du Cooper Institute, mesurées sur machine guidée).', 'Fitness age: the youngest age group whose average you beat, on bench press and leg press (general-population norms from the Cooper Institute, measured on a guided machine).')}</p>`;
    const ajust = m.coef !== 1 ? L(`, ajustés à ${m.age} ans (${m.coef > 1 ? '−' : '+'}${fmtNum(Math.round(Math.abs(1 - 1 / m.coef) * 100))} %)`, `, adjusted to age ${m.age} (${m.coef > 1 ? '−' : '+'}${fmtNum(Math.round(Math.abs(1 - 1 / m.coef) * 100))} %)`) : '';
    if (m.niveaux.length) html += `<p class="analysis-note">${L(`Barres : repères moyens de pratiquants ${sexe === 'f' ? 'femmes' : 'hommes'} de ton poids${ajust}, comparés à ta charge maximale estimée (1RM) ; le trait bleu marque leur moyenne.${m.niveaux.some(x => x.transpose) ? ' Soulevé de terre roumain : repères du soulevé classique abaissés de 25 %, car c’est celui de ta routine actuelle.' : ''} « Satisfaisant » : intermédiaire ou plus. Ces deux réponses restent sur ton téléphone.`, `Bars: average benchmarks of ${sexe === 'f' ? 'women' : 'men'} who train, at your weight${ajust}, compared with your estimated one-rep max (1RM); the blue line marks their average.${m.niveaux.some(x => x.transpose) ? ' Romanian deadlift: conventional deadlift benchmarks lowered by 25 %, as it is the one in your current routine.' : ''} “Good”: intermediate or better. These two answers stay on your phone.`)}</p>`;
    return html;
  }

  function cardioHtml(m) {
    let html = '';
    if (m.cardioList.length) html += '<div class="meta-cardio">' + m.cardioList.map(c => `
      <div class="meta-lvl-top"><span class="meta-lvl-name">${esc(exLabel(c.n))}</span><span class="meta-lvl-val">${mmss(c.best)}<small> /500 m</small></span></div>
      <div class="meta-lvl-reel">${c.nb} ${L('séances', 'workouts')} · ${L('au début', 'at first')} ${mmss(c.d0)} /500 m · ${c.gain >= 0.01 ? `<b class="ok">${fmtNum(Math.round(c.gain * 100))} % ${L('plus rapide', 'faster')}</b>` : L('stable', 'steady')}</div>`).join('') + '</div>';
    const t = m.test;
    let inner;
    if (!t) inner = `<p class="meta-ask">${L('Pas encore de test. Cours (ou marche vite) le plus loin possible en 12 minutes sur le tapis, puis note la distance ici. Tu sauras alors ton âge de forme cardio.', 'No test yet. Run (or walk fast) as far as you can in 12 minutes on the treadmill, then enter the distance here. You will then know your cardio fitness age.')}</p>`;
    else if (t.cat === undefined) inner = `<p class="meta-ask">${fmtNum(t.d)} m ${L('le', 'on')} ${court(dayNumOf(t.date))} · VO₂max ${L('estimée', 'estimate')} ${t.vo2}. ${L('Choisis « Homme » ou « Femme » et ton année de naissance pour le comparer à ton âge.', 'Choose “Man” or “Woman” and your year of birth to compare it with your age.')}</p>`;
    else {
      const ageTxt = t.jeune === 0 ? '< 30' + L(' ans', '') : t.jeune >= 4 ? '> 50' + L(' ans', '') : T12[t.jeune] + L(' ans', '');
      const compare = t.jeune < t.tr ? `<b class="ok">${L(`plus jeune que tes ${m.age} ans`, `younger than your ${m.age}`)}</b>` : t.jeune > t.tr ? `<b class="warn">${L(`au-dessus de tes ${m.age} ans`, `older than your ${m.age}`)}</b>` : L(`comme tes ${m.age} ans`, `in line with your ${m.age}`);
      inner = `<div class="meta-forme">
          <div><span class="meta-forme-lab">${L('Âge de forme cardio', 'Cardio fitness age')}</span><span class="meta-forme-big">${ageTxt}</span><span class="meta-forme-sub">${compare}</span></div>
          <div class="meta-pop"><span class="meta-forme-lab">${fmtNum(t.d)} m ${L('le', 'on')} ${court(dayNumOf(t.date))}</span><span class="meta-pop-val">${L(...CAT12[t.cat])}</span><span class="meta-forme-sub">${L(`pour ${m.sexe === 'f' ? 'une femme' : 'un homme'} de ${T12[t.tr].replace('+', ' ans et plus')}${t.tr < 3 ? ' ans' : ''}`, `for a ${m.sexe === 'f' ? 'woman' : 'man'} aged ${T12[t.tr]}`)} · VO₂max ${L('estimée', 'estimate')} ${t.vo2}</span></div>
        </div>`;
    }
    html += `<div class="meta-test">
        <div class="meta-test-head"><span class="meta-test-ico">${TIMER_SVG}</span><b>${L('Test de 12 minutes', '12-minute test')}</b></div>
        ${inner}
        <button type="button" class="btn btn-secondary meta-test-btn" data-onclick="openCardioTestSheet()">${t ? L('Noter un nouveau test', 'Enter a new test') : L('Noter mon test', 'Enter my test')}</button>
      </div>
      <p class="analysis-note">${L('Tes séances de cardio servent à suivre ton allure ; seul le test, fait à fond, est comparé aux normes de ton âge (test de Cooper, population générale). Refais-le tous les 2 ou 3 mois.', 'Your cardio workouts track your pace; only the all-out test is compared with norms for your age (Cooper test, general population). Repeat it every 2 or 3 months.')}</p>`;
    return html;
  }

  // 1.8.284 (co-auteur : Claude) : « Ta force », les plus gros gains récents ; pas de carte s'il n'y en a pas
  function forceHtml(m) {
    if (!m.gains.length) return '';
    return `<div class="card meta-force">
        <h2 class="analysis-section-title">${L('Ta force', 'Your strength')}</h2>
        <p class="meta-hero-sub">${L('Tes gains notables des 2 dernières semaines', 'Your notable gains over the last 2 weeks')}</p>
        <div class="meta-phases">${m.gains.map(g => {
          const gain = g.cur.w > g.avant.w ? pct(g.cur.w / g.avant.w - 1) : `+${g.cur.r - g.avant.r} ${L('rép.', 'reps')}`;
          return `<div class="meta-phase"><span class="meta-ph-text"><b>${esc(exLabel(g.n))}</b><span>${court(g.cur.j)} · ${L('avant :', 'before:')} ${fmtNum(g.avant.w)} kg × ${g.avant.r}</span></span><span class="meta-ph-val">${fmtNum(g.cur.w)} kg × ${g.cur.r}<span class="ok">${gain}</span></span></div>`;
        }).join('')}</div>
      </div>`;
  }

  // « 140 kg » ; au poids du corps « 8 rép. », ou « PDC +5 kg × 6 » avec du lest
  function recordReel(p) {
    if (!p.bw) return `${fmtNum(p.rec.w)} kg`;
    return p.rec.w ? `${lestText(p.rec.w)} × ${p.rec.r}` : `${p.rec.r} ${L('rép.', 'reps')}`;
  }

  function rythmeHtml(m) {
    let html = '';
    const v = m.vitesse, r = m.regularite;
    if (v && r) {
      const VIT = [['Lente', 'Slow'], ['Normale', 'Normal'], ['Rapide', 'Fast']];
      const REG = [['Régulière', 'Steady'], ['Par paliers', 'In steps'], ['Irrégulière', 'Uneven']];
      const NIV3 = [['un novice', 'a novice'], ['un intermédiaire', 'an intermediate'], ['un avancé', 'an advanced lifter']];
      const fourchette = `${fmtNum(Math.round(v.bas * 1000) / 10)} ${L('à', 'to')} ${fmtNum(Math.round(v.haut * 1000) / 10)} %`;
      const pal = r.paliers === 0 ? L('sans palier', 'no plateau') : r.paliers === 1 ? L('un seul palier', 'one plateau') : L(`${r.paliers} paliers`, `${r.paliers} plateaus`);
      html += `<div class="meta-forme meta-vitesse">
          <div><span class="meta-forme-lab">${L('Progression', 'Progress')}</span><span class="meta-forme-big">${L(...VIT[v.k])}</span><span class="meta-forme-sub"><b class="${v.v >= 0 ? 'ok' : 'warn'}">${L(`${pct(v.v)} par mois`, `${pct(v.v)} a month`)}</b> ; ${L(`attendu pour ${NIV3[v.cl][0]} : ${fourchette}`, `expected for ${NIV3[v.cl][1]}: ${fourchette}`)}</span></div>
          <div><span class="meta-forme-lab">${L('Régularité', 'Consistency')}</span><span class="meta-forme-big">${L(...REG[r.k])}</span><span class="meta-forme-sub">${L(`en hausse ${r.hausses} semaines sur ${r.sur}, ${pal}`, `up ${r.hausses} weeks out of ${r.sur}, ${pal}`)}</span></div>
        </div>`;
      m.bonds.forEach(b => { html += `<p class="meta-bond">${L(`${esc(exLabel(b.n))} : ${pct(b.gain)} d’un coup sur ton record, le ${court(b.j).replace(/\.$/, '')}. Vérifie la saisie, ou garde cette charge quelques séances.`, `${esc(exLabel(b.n))}: ${pct(b.gain)} above your record in one go, on ${court(b.j).replace(/\.$/, '')}. Check the entry, or keep this load for a few workouts.`)}</p>`; });
      html += `<p class="analysis-note">${L(`Progression : gain des 8 dernières semaines, comparé à ${v.parNiveau ? 'ton niveau sur les grands exercices (« Ton niveau »)' : 'ton ancienneté depuis ta 1re séance'}. Les gains ralentissent avec le niveau : environ 40 % chez qui débute, 20 % chez qui s’entraîne depuis quelques mois, 10 % chez les avancés (ACSM). Un exercice qui dépasse d’un coup son record de plus de 10 % est signalé.`, `Progress: gain over the last 8 weeks, compared with ${v.parNiveau ? 'your level on the main lifts (“Your level”)' : 'how long you have trained since your first workout'}. Gains slow down with level: about 40 % for beginners, 20 % after a few months, 10 % for advanced lifters (ACSM). An exercise that suddenly beats its record by more than 10 % is flagged.`)}</p>`;
    } else html += `<p class="meta-rythme">${L(`Ta force globale gagne environ <b>${pct(m.rythmeMois)} par mois</b> en ce moment.`, `Your overall strength is gaining about <b>${pct(m.rythmeMois)} a month</b> right now.`)}</p>`;
    if (m.proj.length) {
      html += `<p class="meta-sub">${L('Tu vas probablement battre ton record de :', 'You will probably beat your record on:')}</p><div class="records-list meta-records">`
        + m.proj.slice(0, 4).map(p => `<div class="record-item"><span class="record-exercise">${esc(exLabel(p.n))}<small>${L('record', 'record')} ${recordReel(p)}</small></span><span class="record-value">${vers(p.when)}</span></div>`).join('') + '</div>';
    } else html += `<p class="meta-ask">${L('Pas de record en vue pour l’instant : il faut quelques séances qui montent sur un exercice proche de son record.', 'No record in sight yet: it takes a few rising workouts on an exercise close to its record.')}</p>`;
    html += `<p class="analysis-note">${L('Le record est la charge la plus lourde que tu as réellement soulevée. La date vient des charges de tes 6 dernières séances de chaque exercice ; elle bouge à chaque séance.', 'The record is the heaviest load you actually lifted. The date comes from the loads of your last 6 workouts of each exercise; it changes with every workout.')}</p>`;
    return html;
  }

  function renderMeta() {
    const tab = document.getElementById('tab-progression');
    if (!tab) return;
    let v = document.getElementById('meta-view');
    if (!v) { v = document.createElement('div'); v.id = 'meta-view'; tab.appendChild(v); }
    const m = metaAnalysis();
    if (!m) { v.innerHTML = `<p class="meta-ask">${L('Pas encore de séance : la méta-analyse commence avec ta 1re séance.', 'No workout yet: the meta-analysis starts with your first workout.')}</p>`; return; }
    const W = Math.max(240, Math.round(tab.clientWidth || document.documentElement.clientWidth));
    v.innerHTML = `
      <div class="card meta-hero">
        <h2 class="analysis-section-title">${L('Force globale', 'Overall strength')} : ${pct(m.total)}</h2>
        <p class="meta-hero-sub">${L(`depuis ta 1re séance, le ${court(m.first)}`, `since your first workout on ${court(m.first)}`)}</p>
        ${m.weeks.length >= 2 ? chartSvg(m, W) : ''}
        <div class="meta-legend"><span><i class="up"></i>${L('progression', 'progress')}</span><span><i class="flat"></i>${L('palier', 'plateau')}</span></div>
      </div>
      <div class="card">
        <h2 class="analysis-section-title">${L('Ton parcours', 'Your journey')}</h2>
        <div class="meta-phases">${phasesHtml(m)}</div>
        <p class="analysis-note">${L('Un palier, c’est au moins 2 semaines sans gagner 3 % ; un redécollage, la reprise qui suit ; au-delà de 3 semaines, c’est une ascension. C’est normal : le corps progresse par marches.', 'A plateau is at least 2 weeks without gaining 3 %; a take-off is the recovery that follows; beyond 3 weeks, it becomes a climb. That is normal: the body progresses in steps.')}</p>
      </div>
      <div class="card meta-niveau">
        <h2 class="analysis-section-title">${m.bw ? L(`Ton niveau pour ${fmtNum(m.bw)} kg`, `Your level at ${fmtNum(m.bw)} kg`) : L('Ton niveau', 'Your level')}</h2>
        ${niveauHtml(m)}
      </div>
      <div class="card meta-cardio-card">
        <h2 class="analysis-section-title">${L('Ton cardio', 'Your cardio')}</h2>
        ${cardioHtml(m)}
      </div>
      ${forceHtml(m)}
      <div class="card">
        <h2 class="analysis-section-title">${L('À ce rythme…', 'At this rate…')}</h2>
        ${rythmeHtml(m)}
      </div>`;
  }

  function renderMetaScopeButton(btn) {
    const all = (state.history || []).filter(h => h && h.date).map(h => h.date).sort();
    const sub = all.length ? L(`${all.length} séances depuis le ${court(dayNumOf(all[0]))}`, `${all.length} workouts since ${court(dayNumOf(all[0]))}`) : L('Tout depuis ta 1re séance', 'Everything since your first workout');
    btn.innerHTML = `<span class="mem-ico grid meta-ico">${META_SVG}</span><span class="scope-text"><span class="scope-name">${L('Méta-analyse', 'Meta-analysis')}</span><span class="scope-sub">${sub}</span></span><span class="scope-chevron">${CHEVRON_SVG}</span>`;
  }
  // 1.8.232 (son choix, 14 déc.) : la Méta-analyse s'ouvre après 6 semaines depuis la 1re séance ET un exercice suivi sur
  // 6 séances (hors décharge) ; avant, la ligne du volet est grisée avec ce qui manque (« Encore 3 semaines », puis séances)
  function metaPret() {
    const all = (state.history || []).filter(h => h && h.date);
    if (!all.length) return { ok: false, semaines: 6, seances: 6 };
    const first = Math.min(...all.map(h => dayNumOf(h.date))), today = periodTodayNum();
    const nb = {};
    all.filter(h => !h.isDeload && Array.isArray(h.exercises)).forEach(h => {
      const vus = new Set();
      mergeExercises(h.exercises).forEach(ex => {
        if (ex.cardio || !(ex.sets || []).some(isPerformedSet)) return;
        const n = canonicalExerciseName(ex.name || '');
        if (n && !vus.has(n)) { vus.add(n); nb[n] = (nb[n] || 0) + 1; }
      });
    });
    const semaines = Math.max(0, Math.ceil((first + 42 - today) / 7));
    const seances = Math.max(0, 6 - Math.max(0, ...Object.values(nb)));
    return { ok: !semaines && !seances, semaines, seances };
  }
  function metaScopeRowHtml(on) {
    const p = metaPret();
    const quand = p.ok ? L('Tout depuis ta 1re séance', 'Everything since your first workout')
      : p.semaines ? (p.semaines > 1 ? L(`Encore ${p.semaines} semaines`, `${p.semaines} more weeks`) : L('Encore 1 semaine', '1 more week'))
      : (p.seances > 1 ? L(`Encore ${p.seances} séances`, `${p.seances} more workouts`) : L('Encore 1 séance', '1 more workout'));
    return `
      <button type="button" class="restore-item scope-item meta-item${on ? ' on' : ''}" ${p.ok ? '' : 'disabled '}data-onclick="setStatsScope('meta')">
        <span class="mem-ico grid meta-ico">${META_SVG}</span>
        <span class="restore-text"><span class="restore-name"><b>${L('Méta-analyse', 'Meta-analysis')}</b></span><span class="restore-when">${quand}</span></span>
        <span class="restore-box round">${on ? CHECK_SVG : ''}</span>
      </button>`;
  }

  // --- Actions ---
  function setMetaSexe(s) { if (s !== 'h' && s !== 'f') return; setProfil('sexe', s); renderMeta(); }
  function setMetaNaissance(v) {
    const y = parseInt(v, 10), now = new Date().getFullYear();
    setProfil('naissance', y >= now - 100 && y <= now - 10 ? y : null);
    renderMeta();
  }
  function openCardioTestSheet() {
    openSheet(`<h2 class="sheet-title">${L('Test de 12 minutes', '12-minute test')}</h2>
      <p class="sheet-text">${L('Après un bon échauffement, cours (ou marche vite) le plus loin possible en 12 minutes sur le tapis, sans pente. Note la distance affichée à la fin.', 'After a good warm-up, run (or walk fast) as far as you can in 12 minutes on the treadmill, with no incline. Enter the distance shown at the end.')}</p>
      <label class="ed-field meta-test-field"><input id="meta-test-m" type="number" inputmode="numeric" min="300" max="6000" placeholder="${L('Distance en mètres', 'Distance in metres')}" aria-label="${L('Distance en mètres', 'Distance in metres')}"><span class="meta-age-txt">m</span></label>
      <p id="meta-test-err" class="sheet-text small meta-test-err" hidden>${L('Entre une distance entre 300 et 6 000 m.', 'Enter a distance between 300 and 6,000 m.')}</p>
      <button type="button" class="btn" data-onclick="saveCardioTest()">${L('Enregistrer', 'Save')}</button>
      <button type="button" class="btn btn-secondary" data-onclick="closeSheet()">${L('Annuler', 'Cancel')}</button>`);
  }
  function saveCardioTest() {
    const inp = document.getElementById('meta-test-m'), m = parseFloat(inp && inp.value);
    if (!(m >= 300 && m <= 6000)) { const e = document.getElementById('meta-test-err'); if (e) e.hidden = false; return; }
    const date = dayKeyOf(periodTodayNum());
    const list = (Array.isArray(state.cardioTests) ? state.cardioTests : []).filter(t => t && t.date !== date);
    list.push({ date, m: Math.round(m) });
    state.cardioTests = list;
    saveState();
    closeSheet();
    renderMeta();
  }

  Object.assign(window, { metaAnalysis, metaPret, renderMeta, renderMetaScopeButton, metaScopeRowHtml, setMetaSexe, setMetaNaissance, openCardioTestSheet, saveCardioTest });
})();
