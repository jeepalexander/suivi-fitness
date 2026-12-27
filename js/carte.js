// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Carte à partager (co-auteur : Claude) : « affiche » 1080 × 1920 d'un record de poids ou de cardio, dessinée sur un canvas, en fin
// de séance ou depuis Progression par exercice. Dessins (dossier carte/) tirés de la maquette de l'autrice ; textes sans accents, à sa demande.

const CARTE_INK = '#101012', CARTE_PAPER = '#F8F7F3';
// 1.8.308 : toutes les cartes donnent la nouvelle adresse de l'app, quelle que soit celle d'où l'on partage
const CARTE_ADRESSE = 'https://app.moncarnetdesalle.fr';
const CARTE_FONTS = [['CarteB', 900, 'barlow-latin-900-normal'], ['CarteC', 700, 'barlow-condensed-latin-700-normal'], ['CarteC', 800, 'barlow-condensed-latin-800-normal'], ['CarteS', 700, 'old-standard-tt-latin-700-normal']];
// Dessin central selon le matériel de l'exercice (maquettes de l'autrice) : place { x, y, l } sur la carte de 1080 × 1920
const CARTE_VISUELS = {
  barre: { x: 118, y: 1057, l: 828 },   // le disque de gauche passe devant le bas de « KG »
  halteres: { x: 170, y: 1045, l: 740 },
  haltere_seul: { x: 170, y: 1045, l: 740 },
  machine: { x: 215, y: 1030, l: 650 },
  poulie: { x: 298, y: 1012, l: 485 },
  // cardio : un dessin par appareil (le ski trainer a le sien, l'elliptique prend le vélo) ; ils mordent sur l'unité,
  // détachés d'elle par leur contour blanc
  velo: { x: 270, y: 1040, l: 548 },
  ski: { x: 215, y: 1050, l: 650 },
  rameur: { x: 175, y: 1040, l: 722 },
  stair: { x: 225, y: 1050, l: 645 },
  tapis: { x: 205, y: 1045, l: 675 },
  corde: { x: 170, y: 1125, l: 740 },
  elliptique: { x: 230, y: 1050, l: 620 },
  // poids du corps : tractions, dips, et le bras pour le reste ; kettlebell pour le tirage menton
  chrono: { x: 320, y: 1085, l: 440 },   // records de durée (gainage, planche)
  traction: { x: 150, y: 1090, l: 780 },
  dips: { x: 210, y: 1075, l: 640 },
  bras: { x: 270, y: 1080, l: 540 },
  kettle: { x: 305, y: 1070, l: 470 },
  // record de volume de la séance : le casque
  casque_volume: { x: 375, y: 1070, l: 330 },
  // trophée de régularité (séances cumulées) : le calendrier gravé, chiffres effacés et réécrits selon le palier
  regularite: { x: 80, y: 900, l: 920 }
};
// Ses 35 cases, de droite à gauche et ligne par ligne comme sur son dessin (« 1 » en haut à droite, la coche en 32e) :
// coins haut gauche, haut droit et bas gauche, en fractions de la largeur du dessin (prep_calendrier.py, assets_carte)
const CARTE_CASES = [[[0.7001,0.0802],[0.761,0.0772],[0.7142,0.1477]],[[0.6258,0.0839],[0.6882,0.0809],[0.6392,0.1529]],[[0.5479,0.0876],[0.6132,0.0839],[0.5612,0.1581]],[[0.4677,0.0913],[0.5353,0.0876],[0.4811,0.1633]],[[0.3846,0.095],[0.4551,0.0921],[0.3979,0.1693]],[[0.2977,0.0995],[0.3712,0.0958],[0.3103,0.1745]],[[0.2086,0.1039],[0.2843,0.1002],[0.2197,0.1804]],[[0.7164,0.1611],[0.778,0.1566],[0.7313,0.2294]],[[0.6422,0.1656],[0.7045,0.1618],[0.6555,0.2353]],[[0.5635,0.1715],[0.6295,0.167],[0.5768,0.242]],[[0.4833,0.1767],[0.5509,0.1722],[0.4967,0.2487]],[[0.4001,0.1826],[0.4707,0.1774],[0.4128,0.2561]],[[0.3125,0.1886],[0.3868,0.1834],[0.3259,0.2635]],[[0.222,0.1945],[0.2992,0.1893],[0.2346,0.271]],[[0.7335,0.242],[0.7958,0.2368],[0.7483,0.3118]],[[0.6578,0.2487],[0.7216,0.2428],[0.6719,0.3192]],[[0.5798,0.2554],[0.6451,0.2494],[0.5939,0.3274]],[[0.4989,0.2628],[0.5672,0.2569],[0.5122,0.3356]],[[0.415,0.2695],[0.4863,0.2635],[0.4284,0.3445]],[[0.3274,0.2769],[0.4016,0.271],[0.3408,0.3534]],[[0.2368,0.2851],[0.3148,0.2784],[0.2494,0.3623]],[[0.7506,0.3244],[0.8137,0.3185],[0.7654,0.3957]],[[0.6748,0.3326],[0.7387,0.3259],[0.6889,0.4046]],[[0.5961,0.3408],[0.6622,0.3341],[0.6102,0.4143]],[[0.5152,0.3497],[0.5835,0.3422],[0.5286,0.4239]],[[0.4306,0.3586],[0.5019,0.3512],[0.4439,0.4343]],[[0.3437,0.3675],[0.4172,0.3601],[0.3563,0.4454]],[[0.2517,0.3771],[0.3296,0.369],[0.265,0.4566]],[[0.7684,0.4091],[0.8315,0.4009],[0.784,0.4826]],[[0.6919,0.418],[0.7558,0.4098],[0.7068,0.4944]],[[0.6132,0.4284],[0.6793,0.4195],[0.6281,0.5063]],[[0.5316,0.4388],[0.5999,0.4298],[0.5464,0.5182]],[[0.4469,0.4484],[0.5182,0.4402],[0.461,0.5308]],[[0.3593,0.4595],[0.4336,0.4506],[0.3734,0.5434]],[[0.2673,0.4714],[0.3452,0.461],[0.2814,0.5575]]];
const CARTE_ROUGE = '#C62828';
const CARTE_POULIE = ['tirage vertical', 'tirage horizontal', 'tirage bras tendus', 'tirage facial', 'extension triceps'];
const CARTE_MACHINE = ['leg extension', 'leg extension unilateral', 'leg curl', 'leg curl assis'];

// Appareil de cardio, d'après le nom puis l'unité de la fiche ; vélo par défaut
function carteAppareil(nom) {
  const k = QuickLogic.norm(nom), unite = exInfo(nom).unit;
  if (/ski/.test(k)) return 'ski';
  if (/elliptique/.test(k)) return 'elliptique';
  if (/rameur/.test(k) || unite === 'pace500') return 'rameur';
  if (/corde/.test(k)) return 'corde';
  if (/stair|escalier/.test(k) || unite === 'floorsmin') return 'stair';
  if (/tapis|course/.test(k) || unite === 'pacekm') return 'tapis';
  return 'velo';
}

// Barre (EZ comprise) par défaut, aussi pour un exercice personnel dont le nom ne dit rien du matériel
function carteVisuel(name) {
  const nom = canonicalExerciseName(name);
  if (exInfo(nom).cardio) return carteAppareil(nom);
  if (exMode(nom) === 'time') return 'chrono';
  const nm = QuickLogic.norm(nom);
  if (exMode(nom) === 'bw') return /traction|suspendu/.test(nm) ? 'traction' : /dips/.test(nm) ? 'dips' : 'bras';
  if (/tirage menton|kettlebell/.test(nm)) return 'kettle';
  if (QuickLogic.isDumbbellExercise(nom)) return QuickLogic.dumbbellCountFor(nom) === 2 ? 'halteres' : 'haltere_seul';
  const k = QuickLogic.norm(nom);
  if (CARTE_POULIE.includes(k) || /poulie|cable|vis-a-vis/.test(k)) return 'poulie';
  if (QuickLogic.isShortBarExercise(nom) || QuickLogic.isBarbellExercise(nom)) return 'barre';
  if (QuickLogic.isPlateMachineExercise(nom) || CARTE_MACHINE.includes(k) || /machine|presse|pec ?deck/.test(k)) return 'machine';
  return 'barre';
}

let carteAssets = null;      // polices et images communes, chargées une fois
const carteDessins = {};     // 1.8.225 : chaque dessin central chargé seulement quand il sert
let carteCourante = null;    // { data, promise } : la carte de la fin de séance affichée

const carteSansAccent = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[  ]/g, ' ');

function carteImage(src) {
  return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error(src)); i.src = src; });
}

// 1.8.225 (co-auteur : Claude) : seules les polices et les cinq images de toutes les affiches ; avant, les 21 dessins
// étaient chargés et décodés d'un coup au premier partage
function carteLoadAssets() {
  if (!carteAssets) {
    carteAssets = Promise.all([
      Promise.all(CARTE_FONTS.map(([family, weight, file]) => new FontFace(family, `url(fonts/${file}.woff2)`, { weight: String(weight) })
        .load().then(f => { document.fonts.add(f); }))),
      Promise.all(['carte/casque.png', 'carte/lion.png', 'carte/calendrier.png', 'carte/kettle.png', 'carte/logo.webp'].map(carteImage))
    ]).then(r => ({ autres: r[1] })).catch(e => { carteAssets = null; throw e; });
  }
  return carteAssets;
}

function carteDessin(nom) {
  if (!CARTE_VISUELS[nom]) nom = 'barre';
  if (!carteDessins[nom]) carteDessins[nom] = carteImage(`carte/${nom}.webp`).catch(e => { delete carteDessins[nom]; throw e; });
  return carteDessins[nom];
}

// Chargées sans attendre un partage, quand le téléphone ne fait rien (onglets Progression et Trophées)
function cartePrecharger() {
  const go = () => carteLoadAssets().catch(() => {});
  if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 3000 }); else setTimeout(go, 500);
}

// Le record montré sur la carte : le plus gros gain en kg, puis le plus lourd ; sans record de poids, le premier record
// de cardio. null sinon.
function carteData(entry, records) {
  const vol = (records || []).find(r => r.volume);
  if (vol) return carteDataVolume(entry, vol.volume.cur, vol.volume.prev);
  const list = (records || []).filter(r => r.kg > 0).sort((a, b) => (b.gain - a.gain) || (b.kg - a.kg));
  if (!list.length) {
    const c = (records || []).find(r => r.cardio);
    if (c) return carteDataCardio(entry, c.name, c.cardio.cur, c.cardio.prev);
    const tm = (records || []).find(r => r.temps);
    if (tm) return carteDataTemps(entry, tm.name, tm.temps.cur, tm.temps.prev);
    const b = (records || []).find(r => r.bw);
    return b ? carteDataBw(entry, b.name, b.bw.cur, b.bw.prev) : null;
  }
  const r = list[0];
  const sets = carteSeries(entry, r.name).filter(isPerformedSet);
  const rm = estimateOneRepMax(sets);
  return Object.assign(carteEntete(entry, r.name), {
    poids: carteNombre(r.kg, 2),
    unite: 'KG',
    plus: r.gain > 0 ? `+${carteNombre(r.gain, 2)} KG` : '',
    milieuTitre: rm ? '1RM' : '',
    milieu: rm ? `${carteNombre(rm, 1)} KG` : '',
    droiteTitre: carteMajuscules('Volume de la séance'),
    droite: `${carteNombre(Math.round(entry.tonnage || 0), 0)} KG`
  });
}

// Affiche du record de volume : tonnage de la séance au-dessus de toutes les autres séances
function carteDataVolume(entry, cur, prev, nom) {
  const ex = mergeExercises(entry.exercises).filter(x => (x.sets || []).some(st => isPerformedSet(st) || isPerformedCardioSet(st)));
  const t = cur >= 1000;   // en tonnes à partir de 1 000 kg
  const series = ex.reduce((n, x) => n + (x.sets || []).filter(st => isPerformedSet(st) || isPerformedCardioSet(st)).length, 0);
  return Object.assign(carteEntete(entry, ''), {
    exercice: carteMajuscules('Volume de la séance'),
    visuel: 'casque_volume',
    poids: t ? carteNombre(cur / 1000, 2) : carteNombre(Math.round(cur), 0),
    unite: t ? carteMajuscules('Tonnes') : 'KG',
    large: t,
    plus: prev > 0 && cur > prev ? (t ? `+${carteNombre((cur - prev) / 1000, 2)} T` : `+${carteNombre(Math.round(cur - prev), 0)} KG`) : '',
    milieuTitre: carteMajuscules('Exercices'),
    milieu: String(ex.length),
    droiteTitre: carteMajuscules('Séries'),
    droite: String(series)
  }, nom ? { mot: 'VOLUME', exercice: nom } : {});   // sans record : « VOLUME » et le nom de la séance
}

// Depuis l'Historique : le volume d'une séance, record ou non (record = au-dessus de toutes les séances d'avant)
function carteDataSeance(h) {
  const cur = parseFloat(h.tonnage) || 0;
  if (cur <= 0) return null;
  const avant = (state.history || []).filter(x => x.id !== h.id && ((new Date(x.date) - new Date(h.date)) || (x.id - h.id)) < 0)
    .map(x => parseFloat(x.tonnage) || 0);
  const prev = avant.length ? Math.max(...avant) : 0;
  const record = prev > 0 && cur > prev && !h.isDeload;
  const nom = record ? '' : carteMajuscules(h.kind === 'libre' ? (historyProgramName(h) || h.sessionName || 'Séance libre') : `Séance ${h.sessionKey || h.type}`);
  return carteDataVolume(h, cur, prev, nom);
}

// 1.8.221 : affiche d'un trophée de régularité (10, 25, 50… séances) : « 50 SÉANCES RÉALISÉES » en texte droit, le
// calendrier gravé avec la case du palier en rouge ; pied : jour du palier, semaines depuis la 1re séance, moyenne par semaine
function carteDataRegularite(n) {
  const dates = (state.history || []).filter(e => e.date).map(e => e.date).sort();
  if (n < 1 || dates.length < n) return null;
  const jours = Math.max(1, dayNumOf(dates[n - 1]) - dayNumOf(dates[0]) + 1), semaines = Math.max(1, Math.ceil(jours / 7));
  return Object.assign(carteEntete({ date: dates[n - 1] }, ''), {
    exercice: carteMajuscules('Trophée de régularité'),
    visuel: 'regularite',
    poids: String(n),
    lignes: [String(n), carteMajuscules('Séances'), carteMajuscules('réalisées')],   // texte droit, sans perspective
    plus: '',
    milieuTitre: carteMajuscules('Semaines'),
    milieu: String(semaines),
    droiteTitre: carteMajuscules('Par semaine'),
    droite: carteNombre(n / semaines, 1)
  });
}

function partagerRegulariteListe(button) {
  const data = carteDataRegularite(Number(button.dataset.n));
  if (!data) return;
  cartePreparer(data);
  openCarte();
}

// Affiche d'un record de cardio : allure, vitesse, rythme ou durée ; distance (ou étages) et durée de la série record
function carteDataCardio(entry, name, cur, prev) {
  const rule = recordRule(name, true);
  const set = rule && carteSeries(entry, name).filter(isPerformedCardioSet).find(s => rule.val(s) === cur);
  if (!set) return null;
  const unit = rule.kind === 'pace' ? cardioUnit(name) : null;
  const etages = Number(set.floors) || 0, metres = Number(set.meters) || 0;
  const gain = prev > 0 ? recordTexts(name, rule, cur, prev).gain : '';
  return Object.assign(carteEntete(entry, name), {
    poids: unit ? unit.fmt(cur) : formatDurationMS(cur),
    unite: carteMajuscules(unit ? unit.suffix : 'min'),
    plus: gain,
    milieuTitre: etages ? carteMajuscules('Étages') : metres ? carteMajuscules('Distance') : '',
    milieu: etages ? carteNombre(etages, 0) : !metres ? '' : distanceInKm(name) ? `${carteNombre(metres / 1000, 2)} KM` : `${carteNombre(metres, 0)} M`,
    droiteTitre: carteMajuscules('Durée'),
    droite: formatDurationMS(set.seconds)
  });
}

// Affiche d'un record de durée tenue (gainage, planche) : le chronomètre
function carteDataTemps(entry, name, cur, prev) {
  const sets = carteSeries(entry, name).filter(st => Number(st.seconds) > 0);
  return Object.assign(carteEntete(entry, name), {
    visuel: 'chrono',
    poids: formatDurationMS(cur),
    unite: 'MIN',
    plus: prev > 0 ? `+${formatDurationMS(cur - prev)}` : '',
    milieuTitre: prev > 0 ? carteMajuscules('Précédent') : '',
    milieu: prev > 0 ? formatDurationMS(prev) : '',
    droiteTitre: carteMajuscules('Séries'),
    droite: String(sets.length || 1)
  });
}

// Affiche d'un record au poids du corps : plus de lest (gros chiffre en kg) ou plus de répétitions au même lest
function carteDataBw(entry, name, cur, prev) {
  const lest = !prev || cur.lest > prev.lest;
  const gain = !prev ? '' : lest ? `+${carteNombre(cur.lest - prev.lest, 2)} KG` : `+${cur.reps - prev.reps} REPS`;
  const sets = carteSeries(entry, name).filter(isPerformedSet);
  return Object.assign(carteEntete(entry, name), {
    poids: lest ? `+${carteNombre(cur.lest, 2)}` : String(cur.reps),
    unite: lest ? 'KG' : 'REPS',
    plus: gain,
    milieuTitre: lest ? carteMajuscules('Répétitions') : carteMajuscules('Lest'),
    milieu: lest ? String(cur.reps) : cur.lest > 0 ? `${carteNombre(cur.lest, 2)} KG` : carteMajuscules('Aucun'),
    droiteTitre: carteMajuscules('Séries'),
    droite: String(sets.length || 1)
  });
}

const carteNombre = (v, d) => fmtNum(v, { maximumFractionDigits: d });
const carteMajuscules = t => translateText(t).toLocaleUpperCase(uiLocale());
const carteSeries = (entry, name) => mergeExercises(entry.exercises).filter(x => sameExercise(x.name, name))
  .reduce((all, x) => all.concat(x.sets || []), []);

// Ce qui ne dépend pas de la sorte de record
function carteEntete(entry, name) {
  const date = new Date(entry.date + 'T12:00:00');
  return {
    nom: userName().toLocaleUpperCase(uiLocale()),
    exercice: exLabel(name).toLocaleUpperCase(uiLocale()),
    visuel: carteVisuel(name),
    jour: date.toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' }).toLocaleUpperCase(uiLocale()),
    annee: String(date.getFullYear()),
    slogan: carteMajuscules('Toujours plus haut !')
  };
}

// Record de charge d'un exercice sur tout l'historique (Progression) : la séance où il a été atteint la première fois,
// avec le gain sur l'ancien meilleur. null sans série faite.
function carteDataHistorique(name) {
  let best = 0, rec = null;
  [...(state.history || [])].sort((a, b) => (new Date(a.date) - new Date(b.date)) || (a.id - b.id)).forEach(h => {
    mergeExercises(h.exercises || []).filter(x => canonicalExerciseName(x.name) === name).forEach(x => {
      const w = Math.max(0, ...(x.sets || []).filter(isPerformedSet).map(s => parseFloat(s.weight) || 0));
      if (w <= best) return;
      rec = { entry: h, record: { name: x.name, kg: w, gain: best ? Math.round((w - best) * 100) / 100 : 0 } };
      best = w;
    });
  });
  return rec ? carteData(rec.entry, [rec.record]) : null;
}

function partagerRecordExercice() {
  const button = document.getElementById('exercise-share');   // porte l'exercice du graphique affiché
  const data = button && carteDataHistorique(button.dataset.ex);
  if (!data) return;
  cartePreparer(data);
  openCarte();
}

// Depuis la liste des records (Trophées) : la première séance de la période qui atteint cette valeur
function carteDataRecord(name, value, gain, cardio, bw, temps) {
  const w = periodWindow();
  const key = canonicalExerciseName(name);
  const rule = cardio ? recordRule(name, true) : null;
  const atteint = s => bw ? false : temps ? Number(s.seconds) === value : cardio ? isPerformedCardioSet(s) && rule.val(s) === value : isPerformedSet(s) && parseFloat(s.weight) === value;
  const entry = [...(state.history || [])].sort((a, b) => (new Date(a.date) - new Date(b.date)) || (a.id - b.id)).find(h => {
    const day = dayNumOf(h.date);
    return day >= w.start && day < w.endEx && mergeExercises(h.exercises || [])
      .some(x => canonicalExerciseName(x.name) === key && (bw ? carteBwAtteint(x.sets, bw) : (x.sets || []).some(atteint)));
  });
  if (!entry) return null;
  if (bw) return carteDataBw(entry, name, { lest: bw.lest, reps: bw.reps }, bw.prev);
  if (temps) return carteDataTemps(entry, name, value, temps.prev);
  if (!cardio) return carteData(entry, [{ name, kg: value, gain }]);
  const data = carteDataCardio(entry, name, value, 0);
  if (data) data.plus = gain;
  return data;
}

function carteBwAtteint(sets, bw) {
  const best = bestBodyweightSet((sets || []).filter(isPerformedSet));
  return !!best && best.lest === bw.lest && best.reps === bw.reps;
}

function partagerRecordListe(button) {
  const d = button.dataset, cardio = d.cardio === '1';
  const bw = d.bw ? JSON.parse(d.bw) : null;
  const temps = d.temps ? { prev: Number(d.temps) } : null;
  const data = carteDataRecord(d.ex, Number(d.kg), cardio ? d.gain : Number(d.gain), cardio, bw, temps);
  if (!data) return;
  cartePreparer(data);
  openCarte();
}

// 1.8.214 : depuis la ligne « Volume record » des Trophées : l'affiche de volume de cette séance
function partagerVolumeListe(button) {
  const h = (state.history || []).find(x => String(x.id) === button.dataset.id);
  const data = h && carteDataSeance(h);
  if (!data) return;
  cartePreparer(data);
  openCarte();
}

// Texte étiré dans un quadrilatère : bords gauche et droit verticaux, haut et bas libres (perspective à un point)
function carteQuad(g, text, font, [tl, tr, br, bl]) {
  text = carteSansAccent(text);
  const s = document.createElement('canvas'), x = s.getContext('2d', { willReadFrequently: true });
  x.font = font;
  const t = x.measureText(text), left = t.actualBoundingBoxLeft, asc = t.actualBoundingBoxAscent;
  s.width = Math.ceil(left + t.actualBoundingBoxRight) + 2;
  s.height = Math.ceil(asc + t.actualBoundingBoxDescent);
  x.font = font; x.fillStyle = CARTE_INK; x.fillText(text, left + 1, asc);
  const W = tr[0] - tl[0], hl = bl[1] - tl[1], hr = br[1] - tr[1];
  for (let i = 0; i < W; i++) {
    const p = i / W, d = p * hr + (1 - p) * hl;
    const y0 = tl[1] + (tr[1] - tl[1]) * p, y1 = bl[1] + (br[1] - bl[1]) * p;
    g.drawImage(s, p * hr / d * s.width, 0, Math.max(1, hl * hr / (d * d) * s.width / W), s.height, tl[0] + i, y0, 1.6, y1 - y0);
  }
}

// Texte droit, avec un espacement des lettres fait à la main (ctx.letterSpacing manque sur iPhone), réduit pour tenir
// dans `max` ; renvoie sa largeur.
function carteTexte(g, text, x, y, size, weight, { align = 'center', space = 0, max = 0, color = CARTE_INK } = {}) {
  text = carteSansAccent(text);
  const chars = [...text];
  const width = () => g.measureText(text).width + space * Math.max(0, chars.length - 1);
  g.font = `${weight} ${size}px CarteC`;
  while (max && size > 12 && width() > max) g.font = `${weight} ${--size}px CarteC`;
  const w = width();
  g.fillStyle = color; g.textAlign = 'left';
  let cx = align === 'center' ? x - w / 2 : x;
  if (!space) g.fillText(text, cx, y);
  else chars.forEach(c => { g.fillText(c, cx, y); cx += g.measureText(c).width + space; });
  return w;
}

function carteTrait(g, x1, y1, x2, y2, w) {
  g.strokeStyle = CARTE_INK; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}

// Coup de pinceau doré, bords irréguliers (toujours les mêmes)
function cartePinceau(g, x0, y0, x1, y1, th) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = 70;
  g.fillStyle = '#BC8D31'; g.beginPath(); g.moveTo(x0 + 70, y0 - th * .38);
  for (let i = 1; i <= 20; i++) g.lineTo(x0 + 70 + (x1 - x0 - 140) * i / 20, y0 - th * .38 + (y1 - y0) * i / 20 + (rnd() - .5) * 12);
  for (let i = 20; i >= 0; i--) g.lineTo(x0 + 60 + (x1 - x0 - 130) * i / 20, y0 + th * .40 + (y1 - y0) * i / 20 + (rnd() - .5) * 14);
  g.fill();
  for (let k = 0; k < n; k++) {
    const v = k / (n - 1) - .5, a = rnd() * .16 * (1 + Math.abs(v) * 2), b = rnd() * .14 * (1 + Math.abs(v) * 2);
    g.strokeStyle = ['#B8862B', '#C79A3A', '#A97A22', '#D2A94C'][k % 4]; g.lineWidth = th / n * 2.2; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a + v * th); g.lineTo(x1 - (x1 - x0) * b, y1 - (y1 - y0) * b + v * th); g.stroke();
  }
}

// Trophée de régularité : lignes droites, chacune à la largeur de l'affiche (880 px), hauteur plafonnée (« 25 »)
function carteLignes(g, lignes) {
  let y = 392;
  lignes.forEach((t, i) => {
    t = carteSansAccent(t);
    g.font = '900 100px CarteB';
    const m = g.measureText(t), k = Math.min(880 / m.width, i ? 2.2 : 2.8);
    const size = Math.floor(100 * k);
    g.font = `900 ${size}px CarteB`;
    const mm = g.measureText(t), haut = mm.actualBoundingBoxAscent;
    g.fillStyle = CARTE_INK; g.textAlign = 'center';
    g.fillText(t, 540, y + haut);
    y += haut + (i ? 26 : 34);
  });
}

// Chiffres du calendrier : 1 à 31 jusqu'au palier de 31 séances, sinon les 31 séances finissant au palier ;
// le palier en blanc sur une case rouge, la coche ensuite. Chaque chiffre suit l'inclinaison de sa case.
function carteCalendrier(g, place, n) {
  const debut = n > 31 ? n - 30 : 1;
  CARTE_CASES.slice(0, 31).forEach(([hg, hd, bg], p) => {
    const v = debut + p, pt = ([x, y]) => [place.x + x * place.l, place.y + y * place.l];
    const [a, b, c] = [pt(hg), pt(hd), pt(bg)];
    g.save();
    g.setTransform((b[0] - a[0]) / 100, (b[1] - a[1]) / 100, (c[0] - a[0]) / 100, (c[1] - a[1]) / 100, a[0], a[1]);
    const t = String(v);
    let size = 60;
    g.font = `700 ${size}px CarteS`;
    while (g.measureText(t).width > 80 && size > 20) g.font = `700 ${--size}px CarteS`;
    if (v === n) { g.fillStyle = CARTE_ROUGE; g.fillRect(4, 4, 92, 92); }   // la case du palier : fond rouge, chiffre blanc
    g.fillStyle = v === n ? '#FFFFFF' : CARTE_INK;
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText(t, 50, 50 + size * .35);
    g.restore();
  });
}

// Dessine la carte et renvoie le canvas
async function carteDessiner(o) {
  const [{ autres: [casque, lion, calendrier, kettle, logo] }, dessin] = await Promise.all([carteLoadAssets(), carteDessin(o.visuel)]);
  const place = CARTE_VISUELS[o.visuel] || CARTE_VISUELS.barre;
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  // 1.8.225 (co-auteur : Claude) : canvas en mémoire (pas sur la carte graphique) : les milliers de fines bandes du
  // texte en perspective y sont rapides ; sur la carte graphique d'un téléphone Android, l'affiche prenait 7 s
  const g = c.getContext('2d', { willReadFrequently: true });
  // un bloc réduit autour de (540, cy) et replacé à la hauteur ny
  const bloc = (k, cy, ny, draw) => { g.save(); g.translate(540, ny); g.scale(k, k); g.translate(-540, -cy); draw(); g.restore(); };
  g.fillStyle = CARTE_PAPER; g.fillRect(0, 0, 1080, 1920);
  bloc(.9, 152, 158, () => {
    g.drawImage(casque, 92, 62, 138, 180);
    if (o.nom) { carteTrait(g, 262, 95, 262, 213, 3); carteTexte(g, o.nom, 402, 178, 66, 800, { max: 250 }); }
    carteTrait(g, 542, 95, 542, 213, 3);
    g.drawImage(logo, 590, 78, 152, 152);
    carteTexte(g, 'MON CARNET', 788, 145, 43, 800, { align: 'left', space: 1 });
    carteTexte(g, 'DE SALLE', 788, 192, 43, 800, { align: 'left', space: 1 });
  });
  bloc(.92, 306, 340, () => {
    const half = carteTexte(g, o.exercice, 540, 315, 58, 800, { space: 4, max: 760 }) / 2 + 28;
    carteTrait(g, 100, 296, 540 - half, 296, 5);
    carteTrait(g, 540 + half, 296, 980, 296, 5);
  });
  const F = '900 300px CarteB';
  if (o.lignes) carteLignes(g, o.lignes);
  else bloc(.9, 348, 394, () => {
    carteQuad(g, o.mot || 'RECORD', F, [[100, 348], [980, 348], [980, 560], [100, 668]]);
    carteQuad(g, o.poids, F, [[100, 676], [980, 568], [980, 975], [100, 917]]);
    // « TONNES » remplit toute la largeur ; le gain passe alors dessous, à droite du casque
    carteQuad(g, o.unite, F, o.large ? [[100, 925], [980, 965], [980, 1120], [100, 1232]] : [[100, 925], [640, 961], [640, 1118], [100, 1232]]);
  });
  g.drawImage(dessin, place.x, place.y, place.l, place.l * dessin.height / dessin.width);
  if (o.visuel === 'regularite') carteCalendrier(g, place, Number(o.poids));
  if (o.plus) bloc(.9, 348, 394, () => {
    const dx = o.large ? 80 : 0, dy = o.large ? 195 : 0;
    cartePinceau(g, 660 + dx, 1052 + dy, 1010, 1020 + dy, 96);
    carteQuad(g, o.plus, '800 200px CarteC', [[708 + dx, 1012 + dy], [950, 990 + dy], [950, 1068 + dy], [708 + dx, 1092 + dy]]);
  });
  bloc(.9, 1740, 1716, () => {
    carteTrait(g, 386, 1605, 386, 1788, 3);
    carteTrait(g, 694, 1590, 694, 1795, 3);
    g.drawImage(calendrier, 170, 1626, 70, 62);
    carteTexte(g, o.jour, 205, 1743, 56, 800, { max: 300 });
    carteTexte(g, o.annee, 205, 1795, 56, 800);
    if (o.milieu) {
      g.drawImage(lion, 487, 1590, 106, 106);
      carteTexte(g, o.milieuTitre, 540, 1735, 40, 700, { max: 280 });
      carteTexte(g, o.milieu, 540, 1793, 62, 800, { max: 280 });
    }
    g.drawImage(kettle, 838, 1602, 63, 86);
    carteTexte(g, o.droiteTitre, 870, 1735, 40, 700, { max: 290 });
    carteTexte(g, o.droite, 870, 1793, 62, 800, { max: 290 });
    carteTexte(g, o.slogan, 540, 1869, 38, 700, { space: 9, max: 560 });
    carteTrait(g, 92, 1855, 240, 1855, 3);
    carteTrait(g, 840, 1855, 988, 1855, 3);
  });
  carteTexte(g, CARTE_ADRESSE.replace('https://', ''), 540, 1888, 29, 700, { space: 2, max: 640, color: '#B8862B' });
  return c;
}

// ---- 1.8.308 (co-auteur : Claude) : carte « Ma progression » (maquette choisie par l'autrice) : le volume de l'année,
// sa courbe et sa tendance sur la photo « barre posée », voilée comme l'onglet Progression en thème sombre
const CARTE_BLANC = '#F2F2F5', CARTE_OR = '#BC8D31', CARTE_OR_CLAIR = '#D2A94C';

// Les chiffres du bloc « Volume cumulé » en vue Année, avec le programme choisi ; null sans poids soulevé cette année
function carteDataProgression() {
  const cal = heroCalendar('year');
  const seances = statsHistory().filter(h => {
    if (!h.date) return false;
    const x = dayNumOf(h.date);
    return x >= cal[0].start && x < cal[cal.length - 1].endEx;
  });
  const kg = cal.map(() => 0);
  seances.forEach(h => { const i = cal.findIndex(b => dayNumOf(h.date) >= b.start && dayNumOf(h.date) < b.endEx); if (i >= 0) kg[i] += parseFloat(h.tonnage) || 0; });
  const total = kg.reduce((t, v) => t + v, 0);
  if (!(total > 0)) return null;
  const trend = heroTrend(cal, kg), tonnes = total >= 1000, minutes = seances.reduce((t, h) => t + sessionMinutes(h), 0);
  const d = dayDate(periodTodayNum());
  return {
    progression: true,
    nom: userName().toLocaleUpperCase(uiLocale()),
    titre: `${carteMajuscules('Ma progression')} ${d.getUTCFullYear()}`,
    total: tonnes ? carteNombre(total / 1000, 1) : carteNombre(Math.round(total), 0),
    unite: tonnes ? carteMajuscules('Tonnes') : 'KG',
    tonnes,
    mois: cal.map(b => String(b.label)),
    kg,
    finis: cal.filter(b => !b.future && !b.current).length,
    courant: cal.findIndex(b => b.current),
    droite: trend.values,
    tendance: trend.pct === null ? '' : `${trend.pct > 0 ? '+' : ''}${trend.pct} %`,
    seances: String(seances.length),
    duree: minutes > 0 ? carteMajuscules(fmtHM(minutes)) : '',
    slogan: carteMajuscules('Toujours plus haut !')
  };
}

// Courbe lissée sans dépassement (comme « monotone » du graphique)
function carteCourbe(g, pts) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (!d[i]) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  g.moveTo(...pts[0]);
  for (let i = 0; i < n - 1; i++) {
    const h = (pts[i + 1][0] - pts[i][0]) / 3;
    g.bezierCurveTo(pts[i][0] + h, pts[i][1] + m[i] * h, pts[i + 1][0] - h, pts[i + 1][1] - m[i + 1] * h, ...pts[i + 1]);
  }
}

async function carteDessinerProgression(o) {
  const [{ autres: [casque, lion, calendrier, kettle, logo] }, fond] = await Promise.all([carteLoadAssets(), carteImage('wallpapers/minimal.jpg')]);
  const toile = () => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const [c, g] = toile();
  const k = Math.max(1080 / fond.width, 1920 / fond.height);
  g.drawImage(fond, (1080 - fond.width * k) / 2, (1920 - fond.height * k) / 2, fond.width * k, fond.height * k);
  const voile = g.createLinearGradient(0, 0, 0, 1920);
  [[0, 1], [.30, .95], [.72, .76], [1, 1]].forEach(([p, a]) => voile.addColorStop(p, `rgba(14,14,17,${a})`));
  g.fillStyle = voile; g.fillRect(0, 0, 1080, 1920);
  const entete = (x, draw) => { x.save(); x.translate(540, 158); x.scale(.9, .9); x.translate(-540, -152); draw(x); x.restore(); };

  // tout ce qui est à l'encre est dessiné sur un calque, puis teinté en blanc d'un coup
  const [calque, l] = toile();
  entete(l, x => {
    if (o.nom) { carteTrait(x, 262, 95, 262, 213, 3); carteTexte(x, o.nom, 402, 178, 66, 800, { max: 250 }); }
    carteTrait(x, 542, 95, 542, 213, 3);
    carteTexte(x, 'MON CARNET', 788, 145, 43, 800, { align: 'left', space: 1 });
    carteTexte(x, 'DE SALLE', 788, 192, 43, 800, { align: 'left', space: 1 });
  });
  const demi = carteTexte(l, o.titre, 540, 348, 54, 800, { space: 4, max: 760 }) / 2 + 28;
  carteTrait(l, 100, 330, 540 - demi, 330, 5);
  carteTrait(l, 540 + demi, 330, 980, 330, 5);
  carteQuad(l, o.total, '900 300px CarteB', [[100, 400], [980, 400], [980, 720], [100, 790]]);
  // « TONNES » remplit la largeur ; « KG » reste à sa taille
  carteQuad(l, o.unite, '900 300px CarteB', o.tonnes ? [[100, 808], [980, 740], [980, 920], [100, 1000]] : [[320, 806], [760, 772], [760, 941], [320, 975]]);
  const pied = [[carteMajuscules('Séances'), o.seances], [carteMajuscules('Entraînement'), o.duree], [carteMajuscules('Tendance'), o.tendance]];
  pied.forEach(([titre, valeur], i) => {
    if (!valeur) return;
    carteTexte(l, titre, [205, 540, 870][i], 1743, 40, 700, { max: 290 });
    carteTexte(l, valeur, [205, 540, 870][i], 1795, 62, 800, { max: 290 });
  });
  carteTrait(l, 386, 1625, 386, 1788, 3);
  carteTrait(l, 694, 1610, 694, 1795, 3);
  carteTexte(l, o.slogan, 540, 1869, 38, 700, { space: 9, max: 560 });
  carteTrait(l, 92, 1855, 240, 1855, 3);
  carteTrait(l, 840, 1855, 988, 1855, 3);
  l.globalCompositeOperation = 'source-in'; l.fillStyle = CARTE_BLANC; l.fillRect(0, 0, 1080, 1920);

  // la courbe : mois terminés reliés, mois en cours isolé derrière un trait pointillé
  const haut = 1070, bas = 1484, max = 1.07 * Math.max(...o.kg, ...(o.droite || []).map(v => v || 0));
  const X = i => 100 + 880 * i / 11, Y = v => bas - (bas - haut) * v / max;
  const pts = o.kg.slice(0, o.finis).map((v, i) => [X(i), Y(v)]);
  g.lineJoin = g.lineCap = 'round';
  if (pts.length > 1) {
    g.beginPath(); carteCourbe(g, pts); g.lineTo(X(o.finis - 1), bas); g.lineTo(X(0), bas); g.closePath();
    g.fillStyle = 'rgba(188,141,49,.30)'; g.fill();
    g.beginPath(); carteCourbe(g, pts); g.strokeStyle = CARTE_BLANC; g.lineWidth = 9; g.stroke();
  }
  if (o.droite) {
    const d = o.droite.map((v, i) => (v === null ? null : [X(i), Y(v)])).filter(Boolean);
    g.setLineDash([22, 18]); g.strokeStyle = CARTE_OR_CLAIR; g.lineWidth = 6.3;
    g.beginPath(); g.moveTo(...d[0]); g.lineTo(...d[d.length - 1]); g.stroke(); g.setLineDash([]);
  }
  o.kg.slice(0, o.finis).forEach((v, i) => { if (v > 0) { g.beginPath(); g.arc(X(i), Y(v), 12, 0, 7); g.fillStyle = CARTE_OR; g.fill(); } });
  if (o.courant >= 0) {
    const x = X(o.courant), v = o.kg[o.courant];
    g.setLineDash([10, 10]); g.strokeStyle = 'rgba(242,242,245,.45)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x, haut); g.lineTo(x, bas); g.stroke(); g.setLineDash([]);
    if (v > 0) { g.beginPath(); g.arc(x, Y(v), 11.7, 0, 7); g.fillStyle = '#141417'; g.fill(); g.lineWidth = 5; g.strokeStyle = CARTE_BLANC; g.stroke(); }
  }
  g.font = '700 30px CarteC'; g.fillStyle = CARTE_BLANC; g.textAlign = 'center';
  o.mois.forEach((t, i) => g.fillText(t, X(i), bas + 46));

  g.drawImage(calque, 0, 0, 1080, 1600, 0, 0, 1080, 1600);
  g.drawImage(calque, 0, 1600, 1080, 320, 0, 1564, 1080, 320);
  g.filter = 'invert(1)';
  entete(g, x => x.drawImage(casque, 92, 62, 138, 180));
  g.drawImage(calendrier, 170, 1590, 70, 62);
  if (o.duree) g.drawImage(lion, 487, 1560, 106, 106);
  if (o.tendance) g.drawImage(kettle, 838, 1566, 63, 86);
  g.filter = 'none';
  entete(g, x => x.drawImage(logo, 590, 78, 152, 152));
  carteTexte(g, CARTE_ADRESSE.replace('https://', ''), 540, 1888, 29, 700, { space: 2, max: 640, color: CARTE_OR_CLAIR });
  if (o.tendance) {
    cartePinceau(g, 130, 1190, 560, 1155, 118);
    g.save(); g.translate(345, 1205); g.rotate(-.075); carteTexte(g, o.tendance, 0, 0, 96, 800); g.restore();
  }
  return c;
}

// Le bouton à droite de « Volume cumulé » : vue Année, « Poids », avec du poids soulevé cette année
function carteProgressionBouton() {
  const b = document.getElementById('hero-share');
  if (!b) return;
  b.hidden = !(statsPeriod === 'year' && heroMode !== 'cardio' && carteDataProgression());
  if (!b.hidden) cartePrecharger();
}

function partagerProgression() {
  const data = carteDataProgression();
  if (!data) return;
  cartePreparer(data);
  openCarte();
}

// Préparée dès la fin de séance : le partage doit partir tout de suite au toucher (règle des navigateurs).
// 1.8.225 (co-auteur : Claude) : l'aperçu montre le canvas lui-même ; le PNG (lent à fabriquer sur téléphone) est
// fait ensuite, en tâche de fond, pour « Envoyer » ; l'image en data: n'est plus faite qu'au téléchargement.
function cartePreparer(data) {
  const promise = (data.bilan ? anneeCarte(data) : data.progression ? carteDessinerProgression(data) : carteDessiner(data)).then(canvas => {
    const carte = { canvas, file: null };
    carte.pret = new Promise((ok, ko) => canvas.toBlob(blob => {
      if (!blob) return ko(new Error('toBlob'));
      carte.file = new File([blob], 'record.png', { type: 'image/png' });
      ok(carte.file);
    }, 'image/png'));
    carte.pret.catch(() => {});
    return carte;
  });
  promise.catch(() => {});
  carteCourante = { data, promise };
}

async function openCarte() {
  if (!carteCourante || document.getElementById('carte-overlay')) return;
  let carte;
  try { carte = await carteCourante.promise; } catch (e) {
    cartePreparer(carteCourante.data);
    showToast('Carte indisponible\nRéessaie dans un instant.');
    return;
  }
  if (document.getElementById('carte-overlay')) return;
  const overlay = document.createElement('div');
  overlay.id = 'carte-overlay';
  overlay.className = 'carte-overlay';
  overlay.innerHTML = `<div class="carte-box" role="dialog" aria-modal="true" aria-label="Carte à partager">
    <button type="button" class="btn carte-send">Envoyer</button>
    <button type="button" class="btn btn-secondary carte-close">Fermer</button></div>`;
  const img = carte.canvas;
  img.className = 'carte-img';
  img.setAttribute('role', 'img');
  img.setAttribute('aria-label', 'Carte à partager');
  overlay.querySelector('.carte-box').prepend(img);
  overlay.querySelector('.carte-send').onclick = () => carteEnvoyer(carte);
  overlay.querySelector('.carte-close').onclick = closeCarte;
  document.body.appendChild(overlay);
  const finish = document.getElementById('finish-overlay');
  if (finish) finish.style.visibility = 'hidden'; // la fin de séance revient avec « Fermer »
}

function closeCarte() {
  const overlay = document.getElementById('carte-overlay');
  if (overlay) overlay.remove();
  const finish = document.getElementById('finish-overlay');
  if (finish) finish.style.visibility = '';
}

// Feuille de partage du téléphone ; sinon l'image est téléchargée
async function carteEnvoyer(carte) {
  // le PNG est presque toujours prêt avant le toucher ; sinon on l'attend (quelques dixièmes de seconde)
  const file = carte.file || await carte.pret.catch(() => null);
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
    // le lien (cliquable) accompagne l'image
    try { await navigator.share({ files: [file], text: CARTE_ADRESSE }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = carte.canvas.toDataURL('image/png');
  a.download = 'record.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast('Image enregistrée\nElle est dans tes téléchargements.');
}
