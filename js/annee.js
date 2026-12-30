// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Bilan de l'année (co-auteur : Claude) : au 1er janvier, l'année écoulée en 5 écrans puis une carte à partager (maquettes
// validées par l'autrice). Montré sur l'accueil en janvier, puis dans Progression (vue Année). Tout est calculé sur le
// téléphone. La version de test le montre tout de suite, avec l'année en cours.

const ANNEE_ENCRE = '#F2F2F5', ANNEE_OR = '#D2A94C', ANNEE_GRIS = 'rgba(242,242,245,.62)', ANNEE_ECRANS = 5;
let anneeVue = null;   // { b, i, images, overlay }

const anneeL = (fr, en) => (getLang() === 'en' ? en : fr);
const anneeMaj = s => String(s).toLocaleUpperCase(uiLocale());
const anneeDate = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
const anneeJour = key => anneeDate(key).toLocaleDateString(uiLocale(), { day: 'numeric', month: 'long' });
const anneeMois = (m, long = true) => new Date(2026, m, 1).toLocaleDateString(uiLocale(), { month: long ? 'long' : 'short' });

// L'année racontée : l'année passée ; la version de test montre dès maintenant l'année en cours
function anneeDuBilan(now = new Date()) {
  return isTestVersion() && now.getMonth() > 0 ? now.getFullYear() : now.getFullYear() - 1;
}

function anneeSeances(annee) {
  return ((state && state.history) || []).filter(h => h && String(h.date || '').startsWith(annee + '-'))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Pas de bilan à 5 séances ou moins (choix de l'autrice), ni sans poids soulevé
function anneeDisponible(annee = anneeDuBilan()) {
  const s = anneeSeances(annee);
  return s.length > 5 && s.some(h => parseFloat(h.tonnage) > 0);
}

function anneeCalcul(annee = anneeDuBilan()) {
  const seances = anneeSeances(annee);
  const b = { annee, seances: seances.length, dates: [...new Set(seances.map(h => h.date))], premier: seances[0].date,
    tonnage: 0, meilleure: 0, series: 0, reps: 0, minutes: 0, metres: 0, secondes: 0 };
  const mois = Array.from({ length: 12 }, () => ({ n: 0, kg: 0 }));
  const exos = new Map(), machines = new Map();
  seances.forEach(h => {
    const t = parseFloat(h.tonnage) || 0, m = mois[Number(h.date.slice(5, 7)) - 1];
    b.tonnage += t; b.meilleure = Math.max(b.meilleure, t); b.minutes += sessionMinutes(h);
    m.n++; m.kg += t;
    const vus = new Set();
    (h.exercises || []).forEach(ex => {
      const nom = canonicalExerciseName(ex.name), cardio = ex.cardio || exInfo(nom).cardio;
      const faites = (ex.sets || []).filter(cardio ? isPerformedCardioSet : isPerformedSet);
      if (!faites.length) return;
      if (cardio) {
        faites.forEach(s => { b.metres += Number(s.meters) || 0; b.secondes += Number(s.seconds) || 0; });
        if (!vus.has(nom)) machines.set(nom, (machines.get(nom) || 0) + 1);
      } else {
        b.series += faites.length;
        faites.forEach(s => { b.reps += Number(s.reps) || 0; });
        if (!exos.has(nom)) exos.set(nom, { nom, n: 0, maxis: [] });
        const e = exos.get(nom);
        if (!vus.has(nom)) e.n++;
        const max = Math.max(0, ...faites.map(s => Number(s.weight) || 0));
        if (max > 0) e.maxis.push(max);
      }
      vus.add(nom);
    });
  });
  b.mois = mois;
  b.beauMois = mois.reduce((best, m, i) => (m.n > mois[best].n || (m.n === mois[best].n && m.kg > mois[best].kg) ? i : best), 0);
  // plus longue suite de semaines (du lundi au dimanche) avec au moins une séance
  const semaines = [...new Set(b.dates.map(d => Math.floor((dayNumOf(d) + 3) / 7)))].sort((x, y) => x - y);
  let debut = 0, serie = { n: 0, de: 0, a: 0 };
  semaines.forEach((s, i) => {
    if (i && s !== semaines[i - 1] + 1) debut = i;
    if (i - debut + 1 > serie.n) serie = { n: i - debut + 1, de: debut, a: i };
  });
  const datesDe = w => b.dates.filter(d => Math.floor((dayNumOf(d) + 3) / 7) === w);
  b.serie = serie.n;
  b.serieEntiere = serie.n === semaines.length;
  b.serieDe = datesDe(semaines[serie.de])[0];
  b.serieA = datesDe(semaines[serie.a]).pop();
  b.fideles = [...exos.values()].sort((x, y) => y.n - x.n).slice(0, 3);
  b.cardio = [...machines.entries()].sort((x, y) => y[1] - x[1])[0] || null;
  // Bonds : de la meilleure charge des 3 premières séances (un premier essai trop léger ne compte pas seul) au record ;
  // ni le poids du corps, ni l'assistance (où moins est mieux), et au moins 4 séances
  const gains = [...exos.values()].filter(e => e.maxis.length >= 4 && exMode(e.nom) !== 'bw' && exMode(e.nom) !== 'time' && !/assist/i.test(e.nom))
    .map(e => ({ nom: e.nom, de: Math.max(...e.maxis.slice(0, 3)), a: Math.max(...e.maxis) }))
    .filter(e => e.a > e.de).map(e => ({ ...e, pct: Math.round((e.a / e.de - 1) * 100) }));
  b.bonds = [...gains].sort((x, y) => y.pct - x.pct).slice(0, 3);
  b.grosGain = [...gains].sort((x, y) => (y.a - y.de) - (x.a - x.de))[0] || null;   // sur la carte : en kilos
  return b;
}

// ---- Dessin (1080 × 1920, le style des cartes à partager) --------------------------------------------------------
const anneeT = (g, t, x, y, taille, graisse = 800, o = {}) => carteTexte(g, t, x, y, taille, graisse, { color: ANNEE_ENCRE, ...o });
const anneeNombre = v => carteNombre(v, 0);
const anneeKg = v => carteNombre(v, Number.isInteger(v) ? 0 : 1);

function anneeTrait(g, x1, y1, x2, y2, w = 3, c = ANNEE_ENCRE) {
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}
function anneeTitre(g, t, y) {
  const demi = anneeT(g, t, 540, y, 54, 800, { space: 4, max: 760 }) / 2 + 28;
  anneeTrait(g, 100, y - 18, 540 - demi, y - 18, 5); anneeTrait(g, 540 + demi, y - 18, 980, y - 18, 5);
}
// Image ou texte à l'encre, repeint en blanc (le filtre « invert » manque sur iPhone)
function anneeBlanc(dessiner, w = 1080, h = 1920) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  dessiner(x);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = ANNEE_ENCRE; x.fillRect(0, 0, w, h);
  return c;
}
const anneeQuad = (g, texte, points) => g.drawImage(anneeBlanc(x => carteQuad(x, texte, '900 300px CarteB', points)), 0, 0);
function anneePinceau(g, x0, y0, x1, y1, th) { g.save(); cartePinceau(g, x0, y0, x1, y1, th); g.restore(); }
function anneeImage(g, img, x, y, w) { g.drawImage(img, x, y, w, w * img.height / img.width); }
function anneePied(g, t) {
  const demi = anneeT(g, t, 540, 1808, 38, 700, { space: 9, max: 620 }) / 2 + 30;
  anneeTrait(g, 92, 1794, 540 - demi, 1794); anneeTrait(g, 540 + demi, 1794, 988, 1794);
}
const anneeLien = g => anneeT(g, CARTE_ADRESSE.replace('https://', ''), 540, 1884, 30, 700, { space: 2, color: ANNEE_OR });

function anneeFond(fond, n) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const g = c.getContext('2d', { willReadFrequently: true });
  const k = Math.max(1080 / fond.width, 1920 / fond.height);
  g.drawImage(fond, (1080 - fond.width * k) / 2, (1920 - fond.height * k) / 2, fond.width * k, fond.height * k);
  const v = g.createLinearGradient(0, 0, 0, 1920);
  [[0, 1], [.30, .95], [.72, .8], [1, 1]].forEach(([p, a]) => v.addColorStop(p, `rgba(14,14,17,${a})`));
  g.fillStyle = v; g.fillRect(0, 0, 1080, 1920);
  if (n) {   // l'avancement, façon « story » ; la croix est un vrai bouton, posé par-dessus
    for (let i = 0; i <= ANNEE_ECRANS; i++) { g.fillStyle = i < n ? ANNEE_ENCRE : 'rgba(242,242,245,.25)'; g.beginPath(); g.rect(60 + i * 162, 48, 150, 9); g.fill(); }
  }
  return [c, g];
}

// Les écrans d'une année : ouverture, régularité, tonnage, exercices et cardio, bonds (sauté s'il n'y en a pas)
function anneeListe(b) { return [1, 2, 3, 4, ...(b.bonds.length ? [5] : [])]; }

async function anneeEcran(b, ecran) {
  const [{ autres: [casque, , , kettle] }, fond] = await Promise.all([carteLoadAssets(), carteImage('wallpapers/minimal.jpg')]);
  const [c, g] = anneeFond(fond, anneeListe(b).indexOf(ecran) + 1);
  anneeT(g, anneeMaj(anneeL(`Mon année ${b.annee}`, `My ${b.annee}`)), 60, 122, 38, 800, { align: 'left', space: 4, color: ANNEE_GRIS });
  const nom = anneeMaj(userName());
  if (ecran === 1) {
    g.drawImage(anneeBlanc(x => x.drawImage(casque, 0, 0, 230, 300), 230, 300), 425, 250);
    const la = anneeL(`${b.annee + 1} EST LÀ.`, `${b.annee + 1} IS HERE.`);
    anneeT(g, nom ? `${nom}, ${la}` : la, 540, 650, 58, 700, { space: 8, max: 940 });
    anneeT(g, anneeL('C’EST LE MOMENT DE REVOIR ET PARTAGER', 'TIME TO LOOK BACK AND SHARE'), 540, 732, 44, 700, { space: 3, color: ANNEE_GRIS, max: 940 });
    anneeQuad(g, String(b.annee), [[110, 780], [970, 780], [970, 1150], [110, 1210]]);
    anneePinceau(g, 200, 1330, 880, 1290, 150);
    anneeT(g, anneeL('EN CHIFFRES !', 'IN NUMBERS!'), 540, 1335, 66, 800, { color: CARTE_INK, max: 560 });
    anneeImage(g, await carteDessin('barre'), 270, 1400, 540);
    anneePied(g, anneeL('TOUCHE POUR CONTINUER', 'TAP TO CONTINUE'));
  } else if (ecran === 2) {
    anneeTitre(g, anneeL('TA RÉGULARITÉ', 'YOUR CONSISTENCY'), 250);
    anneeQuad(g, String(b.seances), [[260, 310], [820, 310], [820, 640], [260, 690]]);
    anneeT(g, anneeL('SÉANCES', 'WORKOUTS'), 540, 800, 92, 800, { space: 10 });
    const faites = new Set(b.dates), premier = Number(b.premier.slice(5, 7)) - 1;
    // du premier mois d'entraînement à décembre, trois par ligne ; au-delà de 6 mois, des cases plus petites
    const debut = Math.min(premier, 9), rangs = Math.ceil((12 - debut) / 3);
    const pas = rangs > 2 ? 23 : 38, haut = rangs > 2 ? 900 : 940, ecart = rangs > 2 ? 182 : 330;
    for (let m = debut; m < 12; m++) {
      const k = m - debut, ox = 95 + (k % 3) * 315 + (38 - pas) * 3.5, oy = haut + Math.floor(k / 3) * ecart;
      anneeT(g, anneeMaj(anneeMois(m)), ox + pas * 3.5 - 3, oy, rangs > 2 ? 28 : 36, 800, { space: 3, color: m === b.beauMois ? ANNEE_OR : ANNEE_ENCRE, max: 260 });
      const decal = (new Date(b.annee, m, 1).getDay() + 6) % 7, jours = new Date(b.annee, m + 1, 0).getDate();
      for (let d = 1; d <= jours; d++) {
        const i = decal + d - 1, iso = `${b.annee}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        g.fillStyle = faites.has(iso) ? ANNEE_OR : 'rgba(242,242,245,.14)';
        g.fillRect(ox + (i % 7) * pas, oy + pas * .7 + Math.floor(i / 7) * pas, pas - 7, pas - 7);
      }
    }
    if (b.serie > 1) {
      anneeT(g, anneeL(`${b.serie} SEMAINES D'AFFILÉE`, `${b.serie} WEEKS IN A ROW`), 540, 1650, 68, 800, { max: 900 });
      anneeT(g, b.serieEntiere
        ? anneeL(`Pas une semaine sans séance depuis le ${anneeJour(b.premier)}`, `Not a week without a workout since ${anneeJour(b.premier)}`)
        : anneeL(`Du ${anneeJour(b.serieDe)} au ${anneeJour(b.serieA)}`, `From ${anneeJour(b.serieDe)} to ${anneeJour(b.serieA)}`),
      540, 1710, 38, 700, { color: ANNEE_GRIS, max: 900 });
    }
    anneePied(g, anneeMaj(anneeL('Ton plus beau mois : ', 'Your best month: ') + anneeMois(b.beauMois)));
  } else if (ecran === 3) {
    anneeTitre(g, anneeL('TU AS SOULEVÉ', 'YOU LIFTED'), 250);
    const t = b.tonnage / 1000, tonnes = b.tonnage >= 1000;
    anneeQuad(g, tonnes ? carteNombre(t, t < 100 ? 1 : 0) : anneeNombre(Math.round(b.tonnage)), [[100, 320], [980, 320], [980, 660], [100, 730]]);
    anneeQuad(g, tonnes ? 'TONNES' : 'KG', tonnes ? [[100, 750], [980, 685], [980, 875], [100, 955]] : [[320, 748], [760, 718], [760, 890], [320, 920]]);
    // 1.8 : une seule comparaison, toujours un animal, avec son image (dessins : Noto Emoji, licence OFL).
    // [poids en tonnes, à partir de, image, singulier, pluriel, singulier anglais, pluriel anglais]
    const [poids, , image, un, des, one, many] = [
      [150, 150, 'baleine', 'BALEINE BLEUE', 'BALEINES BLEUES', 'BLUE WHALE', 'BLUE WHALES'],
      [6, 12, 'elephant', 'ÉLÉPHANT', 'ÉLÉPHANTS', 'ELEPHANT', 'ELEPHANTS'],
      [2, 4, 'rhinoceros', 'RHINOCÉROS', 'RHINOCÉROS', 'RHINO', 'RHINOS'],
      [.5, 1, 'cheval', 'CHEVAL', 'CHEVAUX', 'HORSE', 'HORSES'],
      [.17, 0, 'gorille', 'GORILLE', 'GORILLES', 'GORILLA', 'GORILLAS'],
    ].find(a => t >= a[1]);
    const n = image === 'baleine' ? Math.floor(t / poids) : Math.round(t / poids);
    if (n >= 1) {
      anneePinceau(g, 150, 1090, 930, 1050, 160);
      anneeT(g, `= ${anneeNombre(n)} ${anneeL(n > 1 ? des : un, n > 1 ? many : one)}`, 540, 1095, 76, 800, { color: CARTE_INK, max: 660 });
      const dessin = await carteImage(`carte/${image}.webp`);
      const k = Math.min(420 / dessin.width, 210 / dessin.height);
      g.drawImage(dessin, 540 - dessin.width * k / 2, 1180, dessin.width * k, dessin.height * k);
    }
    [[anneeNombre(b.series), anneeL('SÉRIES', 'SETS')], [anneeNombre(b.reps), anneeL('RÉPÉTITIONS', 'REPS')],
      [b.meilleure >= 1000 ? `${anneeNombre(Math.round(b.meilleure / 1000))} T` : `${anneeNombre(Math.round(b.meilleure))} KG`, anneeL('MEILLEURE SÉANCE', 'BEST WORKOUT')]]
      .forEach(([v, l], i) => { const x = [230, 540, 850][i]; anneeT(g, v, x, 1500, 84, 800, { max: 270 }); anneeT(g, l, x, 1555, 34, 700, { max: 290, color: ANNEE_GRIS }); });
    anneeTrait(g, 386, 1430, 386, 1570); anneeTrait(g, 694, 1430, 694, 1570);
    anneePied(g, anneeL('TOUJOURS PLUS LOURD', 'EVER HEAVIER'));
  } else if (ecran === 4) {
    const [un, ...autres] = b.fideles;
    const fois = n => anneeL(`${n} séances`, `${n} workouts`);
    if (un) {
      anneeTitre(g, anneeL('TON PLUS FIDÈLE', 'YOUR FAVOURITE'), 250);
      anneeT(g, anneeMaj(exLabel(un.nom, getLang())), 540, 400, 104, 800, { max: 900 });
      anneeT(g, anneeL(`${un.n} séances sur ${b.seances}`, `${un.n} workouts out of ${b.seances}`), 540, 470, 46, 700, { color: ANNEE_OR });
      const dessin = await carteDessin(carteVisuel(un.nom));
      const k = Math.min(600 / dessin.width, 520 / dessin.height);
      g.drawImage(dessin, 540 - dessin.width * k / 2, 500, dessin.width * k, dessin.height * k);
      autres.forEach((e, i) => {
        const y = 1110 + i * 80;
        anneeT(g, `${i + 2}.  ${anneeMaj(exLabel(e.nom, getLang()))}`, 110, y, 52, 800, { align: 'left', max: 600 });
        anneeT(g, fois(e.n), 850, y, 44, 700, { color: ANNEE_GRIS, max: 230 });
      });
    }
    if (b.cardio) {
      anneeTitre(g, anneeL('CÔTÉ CARDIO', 'CARDIO'), 1330);
      const dessin = await carteDessin(carteVisuel(b.cardio[0]));
      const k = Math.min(430 / dessin.width, 340 / dessin.height);
      g.drawImage(dessin, 60, 1400, dessin.width * k, dessin.height * k);
      const duree = anneeMaj(fmtHM(Math.round(b.secondes / 60)));
      anneeT(g, b.metres >= 1000 ? `${anneeNombre(Math.round(b.metres / 1000))} KM` : duree, 760, 1490, 130, 800, { max: 440 });
      if (b.metres >= 1000 && b.secondes >= 60) anneeT(g, anneeL(`${duree} de cardio`, `${duree} of cardio`), 760, 1565, 48, 700, { color: ANNEE_OR });
      anneeT(g, `${b.cardio[1]} × ${exLabel(b.cardio[0], getLang())}`, 760, 1625, 42, 700, { color: ANNEE_GRIS, max: 440 });
    }
  } else {
    anneeTitre(g, anneeL('TES PLUS BEAUX BONDS', 'YOUR BIGGEST GAINS'), 250);
    b.bonds.forEach((e, i) => {
      const y = 380 + i * 330;
      anneeT(g, anneeMaj(exLabel(e.nom, getLang())), 100, y, 62, 800, { align: 'left', max: 600 });
      const w = anneeT(g, `${anneeKg(e.de)} KG`, 100, y + 120, 62, 700, { align: 'left', color: ANNEE_GRIS });
      anneeTrait(g, 130 + w, y + 100, 190 + w, y + 100, 5, ANNEE_GRIS); anneeTrait(g, 190 + w, y + 100, 174 + w, y + 86, 5, ANNEE_GRIS); anneeTrait(g, 190 + w, y + 100, 174 + w, y + 114, 5, ANNEE_GRIS);
      anneeT(g, `${anneeKg(e.a)} KG`, 225 + w, y + 130, 112, 800, { align: 'left' });
      anneePinceau(g, 740, y + 20, 1010, y + 2, 100);
      anneeT(g, `+${e.pct} %`, 875, y + 36, 66, 800, { color: CARTE_INK, max: 200 });
      anneeTrait(g, 100, y + 195, 980, y + 195, 2, 'rgba(242,242,245,.25)');
    });
    anneeT(g, anneeL('De ton meilleur poids des 3 premières séances à ton record', 'From your best of the first 3 workouts to your record'), 540, 1420, 32, 700, { color: ANNEE_GRIS, max: 900 });
    g.drawImage(anneeBlanc(x => x.drawImage(kettle, 0, 0, 100, 137), 100, 137), 490, 1500);
    anneeT(g, anneeL(`ET EN ${b.annee + 1} ?`, `WHAT ABOUT ${b.annee + 1}?`), 540, 1720, 66, 800, { space: 6 });
  }
  anneeLien(g);
  return c;
}

// La carte à partager, montrée après les écrans avec « Envoyer » (js/carte.js)
async function anneeCarte({ b }) {
  const [{ autres: [casque, lion, , , logo] }, fond] = await Promise.all([carteLoadAssets(), carteImage('wallpapers/minimal.jpg')]);
  const [c, g] = anneeFond(fond, 0);
  g.save(); g.translate(540, 158); g.scale(.9, .9); g.translate(-540, -152);
  g.drawImage(anneeBlanc(x => x.drawImage(casque, 0, 0, 138, 180), 138, 180), 92, 62);
  const nom = anneeMaj(userName());
  if (nom) { anneeTrait(g, 262, 95, 262, 213); anneeT(g, nom, 402, 178, 66, 800, { max: 250 }); }
  anneeTrait(g, 542, 95, 542, 213); g.drawImage(logo, 590, 78, 152, 152);
  anneeT(g, 'MON CARNET', 788, 145, 43, 800, { align: 'left', space: 1 });
  anneeT(g, 'DE SALLE', 788, 192, 43, 800, { align: 'left', space: 1 });
  g.restore();
  anneeTitre(g, anneeL(`MON ANNÉE ${b.annee} EN RÉSUMÉ`, `MY ${b.annee} IN SHORT`), 348);
  const t = b.tonnage / 1000, tonnes = b.tonnage >= 1000;
  anneeQuad(g, tonnes ? carteNombre(t, t < 100 ? 1 : 0) : anneeNombre(Math.round(b.tonnage)), [[100, 400], [980, 400], [980, 720], [100, 790]]);
  anneeQuad(g, tonnes ? 'TONNES' : 'KG', tonnes ? [[100, 808], [980, 740], [980, 920], [100, 1000]] : [[320, 806], [760, 772], [760, 941], [320, 975]]);
  const blocs = [[String(b.seances), anneeL('SÉANCES', 'WORKOUTS')],
    b.serie > 1 ? [String(b.serie), anneeL('SEMAINES D\'AFFILÉE', 'WEEKS IN A ROW')] : null,
    b.minutes > 0 ? [anneeMaj(fmtHM(b.minutes)), anneeL('D\'ENTRAÎNEMENT', 'OF TRAINING')] : null,
    b.metres >= 1000 ? [`${anneeNombre(Math.round(b.metres / 1000))} KM`, anneeL('DE CARDIO', 'OF CARDIO')] : null].filter(Boolean);
  blocs.forEach(([v, l], i) => {
    const x = i % 2 ? 790 : 290, y = 1140 + Math.floor(i / 2) * 190;
    anneeT(g, v, x, y, 100, 800, { max: 400 }); anneeT(g, l, x, y + 54, 36, 700, { color: ANNEE_OR, max: 400, space: 2 });
  });
  if (blocs.length > 1) anneeTrait(g, 540, 1060, 540, blocs.length > 2 ? 1385 : 1200);
  if (blocs.length > 2) anneeTrait(g, 150, 1225, 930, 1225);
  const bond = b.grosGain;
  if (bond) {
    anneePinceau(g, 120, 1530, 960, 1485, 190);
    anneeT(g, anneeMaj(exLabel(bond.nom, getLang())), 540, 1495, 54, 800, { color: CARTE_INK, max: 700 });
    anneeT(g, `${anneeKg(bond.de)} → ${anneeKg(bond.a)} KG`, 540, 1565, 76, 800, { color: CARTE_INK });
  }
  g.drawImage(anneeBlanc(x => x.drawImage(lion, 0, 0, 100, 100), 100, 100), 490, 1640);
  anneePied(g, anneeMaj(anneeL('Toujours plus haut !', 'Ever higher!')));
  anneeLien(g);
  return c;
}

// ---- Les écrans à faire défiler ----------------------------------------------------------------------------------
async function anneeOuvrir() {
  if (anneeVue || !anneeDisponible()) return;
  const b = anneeCalcul();
  const overlay = document.createElement('div');
  overlay.id = 'annee-overlay';
  overlay.className = 'annee-overlay';
  overlay.innerHTML = `<div class="annee-box" role="dialog" aria-modal="true" aria-label="${anneeL(`Mon année ${b.annee}`, `My ${b.annee}`)}">
    <div class="annee-image"></div>
    <button type="button" class="annee-zone annee-avant" aria-label="${anneeL('Écran précédent', 'Previous screen')}"></button>
    <button type="button" class="annee-zone annee-apres" aria-label="${anneeL('Écran suivant', 'Next screen')}"></button>
    <button type="button" class="annee-fermer" aria-label="${anneeL('Fermer', 'Close')}">✕</button></div>`;
  anneeVue = { b, i: 0, images: {}, overlay };
  overlay.querySelector('.annee-avant').onclick = () => anneeAller(-1);
  overlay.querySelector('.annee-apres').onclick = () => anneeAller(1);
  overlay.querySelector('.annee-fermer').onclick = anneeFermer;
  overlay.addEventListener('keydown', e => {
    if (e.key === 'Escape') anneeFermer(); else if (e.key === 'ArrowRight') anneeAller(1); else if (e.key === 'ArrowLeft') anneeAller(-1);
  });
  document.body.appendChild(overlay);
  overlay.querySelector('.annee-apres').focus();
  await anneeMontrer();
}

async function anneeMontrer() {
  const vue = anneeVue, ecran = anneeListe(vue.b)[vue.i];
  let image;
  try { image = await (vue.images[ecran] || (vue.images[ecran] = anneeEcran(vue.b, ecran))); } catch (e) {
    delete vue.images[ecran];
    if (anneeVue === vue) { anneeFermer(); showToast(anneeL('Bilan indisponible\nRéessaie dans un instant.', 'Summary unavailable\nTry again in a moment.')); }
    return;
  }
  if (anneeVue !== vue || anneeListe(vue.b)[vue.i] !== ecran) return;
  image.setAttribute('role', 'img');
  image.setAttribute('aria-label', anneeL(`Écran ${vue.i + 1}`, `Screen ${vue.i + 1}`));
  vue.overlay.querySelector('.annee-image').replaceChildren(image);
}

// Après le dernier écran : la carte à partager
function anneeAller(pas) {
  if (!anneeVue) return;
  const i = anneeVue.i + pas;
  if (i >= anneeListe(anneeVue.b).length) {
    const b = anneeVue.b;
    anneeFermer();
    cartePreparer({ bilan: true, b });
    openCarte();
    return;
  }
  if (i < 0) return;
  anneeVue.i = i;
  anneeMontrer();
}

function anneeFermer() {
  if (anneeVue) anneeVue.overlay.remove();
  anneeVue = null;
}

// ---- Les deux entrées ----------------------------------------------------------------------------------------------
function anneeBoutonHtml() {
  const a = anneeDuBilan();
  return `<button type="button" class="annee-bandeau" data-onclick="anneeOuvrir()"><span class="annee-bandeau-texte"><b>${anneeL(`Ton année ${a}`, `Your ${a}`)}</b><br>${anneeL('Découvre ton résumé', 'See your summary')}</span><span aria-hidden="true">›</span></button>`;
}
// Accueil : un post-it sur fond de feux d'artifice, en janvier (et tout de suite dans la version de test)
function anneePostitHtml(a) {
  // trois gerbes : des traits en étoile et un point au bout
  const gerbe = (x, y, r, couleur, n) => Array.from({ length: n }, (_, i) => {
    const t = i * 2 * Math.PI / n, p = k => `${(x + Math.cos(t) * r * k).toFixed(1)} ${(y + Math.sin(t) * r * k).toFixed(1)}`;
    return `<path d="M${p(.4)}L${p(.8)}M${p(1)}l.1 0" stroke="${couleur}"/>`;
  }).join('');
  return `<button type="button" class="annee-postit" data-onclick="anneeOuvrir()" aria-label="${anneeL(`Bilan ${a}`, `${a} in review`)}">
    <svg viewBox="0 0 160 120" aria-hidden="true">${gerbe(38, 34, 30, '#D9442F', 12)}${gerbe(124, 30, 24, '#2F62D9', 10)}${gerbe(112, 92, 26, '#B8862B', 12)}</svg>
    <span>${anneeL('Bilan', 'Review')}<br>${a}</span></button>`;
}
function anneeAccueilHtml(now = new Date()) {
  const a = anneeDuBilan(now);
  return (now.getMonth() === 0 || isTestVersion()) && anneeDisponible(a) ? anneePostitHtml(a) : '';
}
// Progression, vue Année : toute l'année. La zone n'existe que quand il y a un bilan à montrer.
function anneeProgressionMaj() {
  const suite = document.getElementById('muscle-card');
  let zone = document.getElementById('annee-progression');
  if (!suite || !(statsPeriod === 'year' && anneeDisponible())) { if (zone) zone.remove(); return; }
  if (!zone) { zone = document.createElement('div'); zone.id = 'annee-progression'; suite.before(zone); }
  zone.innerHTML = anneeBoutonHtml();
}
