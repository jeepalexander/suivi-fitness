// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Carte à partager (co-auteur : Claude) : « affiche » 1080 × 1920 d'un record de poids, dessinée sur un canvas, en fin
// de séance ou depuis Progression par exercice. Dessins (dossier carte/) tirés de la maquette de l'autrice ; textes sans accents, à sa demande.

const CARTE_INK = '#101012', CARTE_PAPER = '#F8F7F3';
const CARTE_FONTS = [['CarteB', 900, 'barlow-latin-900-normal'], ['CarteC', 700, 'barlow-condensed-latin-700-normal'], ['CarteC', 800, 'barlow-condensed-latin-800-normal']];
let carteAssets = null;      // polices et dessins, chargés une fois
let carteCourante = null;    // { data, promise } : la carte de la fin de séance affichée

const carteSansAccent = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[  ]/g, ' ');

function carteImage(src) {
  return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error(src)); i.src = src; });
}

function carteLoadAssets() {
  if (!carteAssets) {
    carteAssets = Promise.all([
      Promise.all(CARTE_FONTS.map(([family, weight, file]) => new FontFace(family, `url(fonts/${file}.woff2)`, { weight: String(weight) })
        .load().then(f => { document.fonts.add(f); }))),
      Promise.all(['carte/haltere.png', 'carte/casque.png', 'carte/lion.png', 'carte/calendrier.png', 'carte/kettle.png', 'icons/icon-512.png'].map(carteImage))
    ]).then(r => r[1]).catch(e => { carteAssets = null; throw e; });
  }
  return carteAssets;
}

// Le record montré sur la carte : le plus gros gain en kg, puis le plus lourd. null sans record de poids.
function carteData(entry, records) {
  const list = (records || []).filter(r => r.kg > 0).sort((a, b) => (b.gain - a.gain) || (b.kg - a.kg));
  if (!list.length) return null;
  const r = list[0];
  const nb = (v, d) => fmtNum(v, { maximumFractionDigits: d });
  const sets = mergeExercises(entry.exercises).filter(x => sameExercise(x.name, r.name))
    .reduce((all, x) => all.concat((x.sets || []).filter(isPerformedSet)), []);
  const rm = estimateOneRepMax(sets);
  const date = new Date(entry.date + 'T12:00:00');
  return {
    nom: userName().toLocaleUpperCase(uiLocale()),
    exercice: exLabel(r.name).toLocaleUpperCase(uiLocale()),
    poids: nb(r.kg, 2),
    plus: r.gain > 0 ? `+${nb(r.gain, 2)} KG` : '',
    jour: date.toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' }).toLocaleUpperCase(uiLocale()),
    annee: String(date.getFullYear()),
    rm: rm ? `${nb(rm, 1)} KG` : '',
    volume: `${nb(Math.round(entry.tonnage || 0), 0)} KG`,
    volumeTitre: translateText('Volume de la séance').toLocaleUpperCase(uiLocale()),
    slogan: translateText('Toujours plus haut !').toLocaleUpperCase(uiLocale())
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

// Texte étiré dans un quadrilatère : bords gauche et droit verticaux, haut et bas libres (perspective à un point)
function carteQuad(g, text, font, [tl, tr, br, bl]) {
  text = carteSansAccent(text);
  const s = document.createElement('canvas'), x = s.getContext('2d');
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
function carteTexte(g, text, x, y, size, weight, { align = 'center', space = 0, max = 0 } = {}) {
  text = carteSansAccent(text);
  const chars = [...text];
  const width = () => g.measureText(text).width + space * Math.max(0, chars.length - 1);
  g.font = `${weight} ${size}px CarteC`;
  while (max && size > 12 && width() > max) g.font = `${weight} ${--size}px CarteC`;
  const w = width();
  g.fillStyle = CARTE_INK; g.textAlign = 'left';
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

// Dessine la carte et renvoie le canvas
async function carteDessiner(o) {
  const [haltere, casque, lion, calendrier, kettle, logo] = await carteLoadAssets();
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const g = c.getContext('2d');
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
  bloc(.92, 306, 328, () => {
    const half = carteTexte(g, o.exercice, 540, 315, 58, 800, { space: 4, max: 760 }) / 2 + 28;
    carteTrait(g, 100, 296, 540 - half, 296, 5);
    carteTrait(g, 540 + half, 296, 980, 296, 5);
  });
  const F = '900 300px CarteB';
  bloc(.9, 348, 394, () => {
    carteQuad(g, 'RECORD', F, [[100, 348], [980, 348], [980, 560], [100, 668]]);
    carteQuad(g, o.poids, F, [[100, 676], [980, 568], [980, 975], [100, 917]]);
    carteQuad(g, 'KG', F, [[100, 925], [640, 961], [640, 1118], [100, 1232]]);
  });
  g.drawImage(haltere, 127, 1100, 826, 826 * haltere.height / haltere.width);
  if (o.plus) bloc(.9, 348, 394, () => {
    cartePinceau(g, 660, 1052, 1010, 1020, 96);
    carteQuad(g, o.plus, '800 200px CarteC', [[708, 1012], [950, 990], [950, 1068], [708, 1092]]);
  });
  bloc(.9, 1740, 1748, () => {
    carteTrait(g, 386, 1605, 386, 1788, 3);
    carteTrait(g, 694, 1590, 694, 1795, 3);
    g.drawImage(calendrier, 170, 1626, 70, 62);
    carteTexte(g, o.jour, 205, 1743, 56, 800, { max: 300 });
    carteTexte(g, o.annee, 205, 1795, 56, 800);
    if (o.rm) {
      g.drawImage(lion, 487, 1590, 106, 106);
      carteTexte(g, '1RM', 540, 1735, 40, 700);
      carteTexte(g, o.rm, 540, 1793, 62, 800, { max: 280 });
    }
    g.drawImage(kettle, 838, 1602, 63, 86);
    carteTexte(g, o.volumeTitre, 870, 1735, 40, 700, { max: 290 });
    carteTexte(g, o.volume, 870, 1793, 62, 800, { max: 290 });
    carteTexte(g, o.slogan, 540, 1869, 38, 700, { space: 9, max: 560 });
    carteTrait(g, 92, 1855, 240, 1855, 3);
    carteTrait(g, 840, 1855, 988, 1855, 3);
  });
  return c;
}

// Préparée dès la fin de séance : le partage doit partir tout de suite au toucher (règle des navigateurs)
function cartePreparer(data) {
  const promise = carteDessiner(data).then(c => new Promise((ok, ko) => {
    const url = c.toDataURL('image/png');
    c.toBlob(blob => blob ? ok({ url, file: new File([blob], 'record.png', { type: 'image/png' }) }) : ko(new Error('toBlob')), 'image/png');
  }));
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
    <img class="carte-img" alt="Carte à partager" src="${carte.url}">
    <button type="button" class="btn carte-send">Envoyer</button>
    <button type="button" class="btn btn-secondary carte-close">Fermer</button></div>`;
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
  if (navigator.canShare && navigator.canShare({ files: [carte.file] })) {
    try { await navigator.share({ files: [carte.file] }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = carte.url;
  a.download = 'record.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast('Image enregistrée\nElle est dans tes téléchargements.');
}
