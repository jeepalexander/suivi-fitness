// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// ============================================================
// RECORDS ET DURÉES
// (1.8.152 : les bilans du mois ont été retirés ; ce fichier garde la règle des records, commune à la liste « Records »
// et aux Trophées de Progression, et le format des durées. Renommé en 1.8.166 : bilanRecordsIn → recordsBeatenIn, bilanRecordCountIn → recordsBeatenCountIn, bilanHM → fmtHM.)
// ============================================================
// Records du mois : exercices dont la meilleure valeur du mois bat tout l'historique antérieur
// (même règle que la fenêtre de fin de séance : charge, ou durée pour le cardio et les exercices au temps)
// 1.7.68 : même règle, sur un historique donné (graphique Trophées de Progression)
function recordsBeatenCountIn(H, key) { return recordsBeatenIn(H, key).length; }

// 1.7.69 (1.7.89 : allure ou vitesse pour le cardio, recordRule dans app.js) : le détail des records d'un mois, règle commune aux bilans, aux trophées et à la liste « Records battus
// ce mois-ci » : pour un exercice déjà fait avant, meilleure charge, meilleur temps (cardio, exercices au temps) ou,
// au poids du corps, meilleure série (plus de lest, ou plus de répétitions au même lest) qui bat tout l'historique précédent
// 1.8.148 : range { lo, hiEx } (« AAAA-MM-JJ ») = records d'une période quelconque (jour, semaine, 4 semaines…) au lieu d'un mois
function recordsBeatenIn(H, key, range) {
  const before = H.filter(h => (h.date || '') < (range ? range.lo : key + '-01'));
  const betterBw = (x, y) => !y || x.lest > y.lest || (x.lest === y.lest && x.reps > y.reps);
  const bwOf = sets => (typeof bestBodyweightSet === 'function'
    ? bestBodyweightSet((sets || []).filter(st => typeof isPerformedSet !== 'function' || isPerformedSet(st))) : null);
  const inRange = H.filter(h => range ? (h.date || '') >= range.lo && (h.date || '') < range.hiEx : (h.date || '').startsWith(key))
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  // 1.8.161 : un record est possible dès la 2e séance. Si l'exercice n'a rien avant la période, il est comparé à sa
  // première séance dans la période (sets de ce jour-là).
  const firstInRange = same => {
    let day = null, sets = [];
    inRange.forEach(h => (h.exercises || []).forEach(x => {
      if (!same(x) || (day !== null && h.date !== day)) return;
      day = h.date; sets = sets.concat(x.sets || []);
    }));
    return { day, sets };
  };
  const best = {};
  H.filter(h => range ? (h.date || '') >= range.lo && (h.date || '') < range.hiEx : (h.date || '').startsWith(key)).forEach(h => (h.exercises || []).forEach(ex => {
    const mode = exMode(ex.name);
    if (mode === 'bw' && !ex.cardio) {
      const c = bwOf(ex.sets);
      if (c && (!best[ex.name] || betterBw(c, best[ex.name].bw))) best[ex.name] = { bw: c, exId: ex.exId };
      return;
    }
    const rule = recordRule(ex.name, ex.cardio);   // 1.7.89 : charge, durée, ou allure / vitesse pour le cardio
    if (!rule) return;
    const v = recordBest(rule, ex.sets);
    if (v > 0 && (!best[ex.name] || (best[ex.name].rule && (rule.lower ? v < best[ex.name].v : v > best[ex.name].v)))) best[ex.name] = { v, rule, exId: ex.exId };
  }));
  const out = [];
  Object.keys(best).forEach(name => {
    const b = best[name];
    const same = x => x.name === name || (b.exId && x.exId === b.exId);
    if (b.bw) {
      let prev = null;
      before.forEach(h => (h.exercises || []).forEach(x => {
        if (!same(x)) return;
        const p = bwOf(x.sets);
        if (p && betterBw(p, prev)) prev = p;
      }));
      if (!prev) {
        const f = firstInRange(same);
        prev = bwOf(f.sets);
      }
      if (prev && betterBw(b.bw, prev)) out.push({ name, bw: true, cur: b.bw, prevBw: prev });
      return;
    }
    let prevSets = [], seen = false;
    before.forEach(h => (h.exercises || []).forEach(x => {
      if (!same(x)) return;
      seen = true;
      prevSets = prevSets.concat(x.sets || []);
    }));
    if (!seen) {
      const f = firstInRange(same);
      if (f.day !== null) { prevSets = f.sets; seen = true; }
    }
    const prev = recordBest(b.rule, prevSets);
    if (seen && recordBeats(b.rule, b.v, prev)) out.push({ name, value: b.v, prev, rule: b.rule, byTime: b.rule.kind !== 'weight' });
  });
  return out;
}

function fmtHM(min) { const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`; }
