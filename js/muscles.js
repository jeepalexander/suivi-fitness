// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Carte « Muscles travaillés » de Progression (co-auteur : Claude) : deux silhouettes (3/4 face et dos) dont les
// zones se colorent selon les séries faites sur la période et le programme choisis en haut de la page.
//   Compte : 1 par série faite pour un muscle principal, 0,5 pour un muscle secondaire ; moyenne par semaine
//   depuis la première séance de la période (une semaine au moins). Jaune (léger) : moins de 5, orange (moyen) : 5 à
//   moins de 10, rouge (fort) : 10 à moins de 15, rouge sombre (intense) : 15 et plus. Cardio non compté ; un exercice
//   créé compte ses muscles choisis sur la silhouette (js/exercices_perso.js), chacun pour 1.
// Images : muscles/<femme|homme>/<clair|sombre>/ (fond du corps, puis un calque par muscle et par niveau).
const MUSCLE_SILHOUETTE_KEY = 'h49_silhouette';   // 'homme' ; sinon femme

// Ordre des calques : les adducteurs après les quadriceps et les ischios
const MUSCLE_VUES = {
  avant: ['pectoraux', 'deltoides_avant', 'biceps', 'abdominaux', 'fessiers', 'quadriceps', 'mollets', 'avant_bras', 'trapezes', 'adducteurs'],
  arriere: ['triceps', 'deltoides_arriere', 'grand_dorsal', 'lombaires', 'fessiers', 'ischio', 'mollets', 'avant_bras', 'trapezes', 'adducteurs'],
};

const MUSCLES_PAR_EXERCICE = {
  "Presse à cuisses": { fessiers: 1, quadriceps: 1, ischio: 0.5, adducteurs: 0.5 },
  "Squat": { lombaires: 0.5, fessiers: 1, quadriceps: 1, adducteurs: 0.5 },
  "Squat haltères": { fessiers: 1, quadriceps: 1, adducteurs: 0.5 },
  "Squat goblet": { abdominaux: 0.5, fessiers: 1, quadriceps: 1, adducteurs: 0.5 },
  "Squat élastique": { fessiers: 1, quadriceps: 1, adducteurs: 0.5 },
  "Squat sur Bosu": { fessiers: 1, quadriceps: 1, adducteurs: 0.5 },
  "Squat bulgare": { fessiers: 1, quadriceps: 1, adducteurs: 0.5 },
  "Hack squat": { fessiers: 0.5, quadriceps: 1, adducteurs: 0.5 },
  "Squat Ground Base": { fessiers: 1, quadriceps: 1, adducteurs: 0.5 },
  "Fentes": { fessiers: 1, quadriceps: 1, ischio: 0.5, adducteurs: 0.5 },
  "Fente arrière sur Bosu": { fessiers: 1, quadriceps: 1, ischio: 0.5, adducteurs: 0.5 },
  "Poussée de traîneau": { fessiers: 1, quadriceps: 1, mollets: 0.5 },
  "Tirage de traîneau": { quadriceps: 1, fessiers: 1, ischio: 0.5 },
  "Fentes marchées": { fessiers: 1, quadriceps: 1, ischio: 0.5, adducteurs: 0.5 },
  "Montées sur banc": { fessiers: 1, quadriceps: 1 },
  "Soulevé de terre": { grand_dorsal: 0.5, lombaires: 1, fessiers: 1, quadriceps: 0.5, ischio: 1, avant_bras: 0.5, trapezes: 0.5, adducteurs: 0.5 },
  "Soulevé de terre roumain": { lombaires: 0.5, fessiers: 1, ischio: 1 },
  "Soulevé de terre jambes tendues": { lombaires: 0.5, fessiers: 1, ischio: 1 },
  "Hip thrust": { fessiers: 1, ischio: 0.5 },
  "Hip thrust haltères": { fessiers: 1, ischio: 0.5 },
  "Hip thrust machine": { fessiers: 1, ischio: 0.5 },
  "Hip thrust élastique": { fessiers: 1, ischio: 0.5 },
  "Leg extension": { quadriceps: 1 },
  "Leg extension unilatéral": { quadriceps: 1 },
  "Leg curl": { ischio: 1, mollets: 0.5 },
  "Leg curl assis": { ischio: 1 },
  "Abductions machine": { fessiers: 1 },
  "Monster walk": { fessiers: 1, quadriceps: 0.5 },
  "Kickback à la poulie": { fessiers: 1, ischio: 0.5 },
  "Adductions machine": { adducteurs: 1 },
  "Mollets machine": { mollets: 1 },
  "Mollets assis": { mollets: 1 },
  "Mollets haltères": { mollets: 1 },
  "Tirage vertical": { biceps: 0.5, deltoides_arriere: 0.5, grand_dorsal: 1, avant_bras: 0.5 },
  "Tractions": { biceps: 0.5, grand_dorsal: 1, avant_bras: 0.5, trapezes: 0.5 },
  "Tractions assistées": { biceps: 0.5, grand_dorsal: 1 },
  "Tractions prise neutre": { biceps: 0.5, grand_dorsal: 1, avant_bras: 0.5 },
  "Rowing barre": { biceps: 0.5, deltoides_arriere: 0.5, grand_dorsal: 1, lombaires: 0.5, trapezes: 1 },
  "Rowing haltères": { biceps: 0.5, deltoides_arriere: 0.5, grand_dorsal: 1, trapezes: 1 },
  "Rowing unilatéral": { biceps: 0.5, deltoides_arriere: 0.5, grand_dorsal: 1, trapezes: 0.5 },
  "Tirage horizontal": { biceps: 0.5, deltoides_arriere: 0.5, grand_dorsal: 1, trapezes: 1 },
  "Rowing poulie basse": { biceps: 0.5, deltoides_arriere: 0.5, grand_dorsal: 1, trapezes: 1 },
  "Rowing au traîneau": { grand_dorsal: 1, trapezes: 1, biceps: 0.5, deltoides_arriere: 0.5, quadriceps: 0.5 },
  "Tirage bras tendus": { grand_dorsal: 1 },
  "Tirage facial": { deltoides_arriere: 1, trapezes: 0.5 },
  "Tirage facial élastique": { deltoides_arriere: 1, trapezes: 0.5 },
  "Pull-over": { pectoraux: 0.5, grand_dorsal: 1 },
  "Shrugs haltères": { avant_bras: 0.5, trapezes: 1 },
  "Shrugs barre": { avant_bras: 0.5, trapezes: 1 },
  "Développé couché": { pectoraux: 1, deltoides_avant: 0.5, triceps: 0.5 },
  "Développé haltères": { pectoraux: 1, deltoides_avant: 0.5, triceps: 0.5 },
  "Développé incliné": { pectoraux: 1, deltoides_avant: 0.5, triceps: 0.5 },
  "Développé incliné haltères": { pectoraux: 1, deltoides_avant: 0.5, triceps: 0.5 },
  "Développé décliné": { pectoraux: 1, triceps: 0.5 },
  "Dips": { pectoraux: 1, deltoides_avant: 0.5, triceps: 1 },
  "Pompes": { pectoraux: 1, deltoides_avant: 0.5, triceps: 0.5, abdominaux: 0.5 },
  "Pompes lestées": { pectoraux: 1, deltoides_avant: 0.5, triceps: 0.5, abdominaux: 0.5 },
  "Pompes sur Bosu": { pectoraux: 1, deltoides_avant: 0.5, triceps: 0.5, abdominaux: 0.5 },
  "Écarté haltère": { pectoraux: 1 },
  "Écarté incliné haltères": { pectoraux: 1, deltoides_avant: 0.5 },
  "Écarté poulie": { pectoraux: 1 },
  "Pull-over poulie": { pectoraux: 1, grand_dorsal: 0.5 },
  "Militaire haltères": { pectoraux: 0.5, deltoides_avant: 1, triceps: 0.5, trapezes: 0.5 },
  "Développé haltères assis": { deltoides_avant: 1, triceps: 0.5 },
  "Développé rotatif haltères": { deltoides_avant: 1, triceps: 0.5 },
  "Développé épaules machine": { deltoides_avant: 1, triceps: 0.5 },
  "Élévations latérales": { deltoides_avant: 1, deltoides_arriere: 0.5, trapezes: 0.5 },
  "Élévations frontales": { deltoides_avant: 1 },
  "Oiseau": { deltoides_arriere: 1, trapezes: 0.5 },
  "Tirage menton": { deltoides_avant: 1, biceps: 0.5, deltoides_arriere: 0.5, trapezes: 1 },
  "Curl biceps": { biceps: 1, avant_bras: 0.5 },
  "Curl barre EZ": { biceps: 1, avant_bras: 0.5 },
  "Curl incliné": { biceps: 1 },
  "Curl marteau": { biceps: 1, avant_bras: 1 },
  "Curl poulie": { biceps: 1 },
  "Curl concentration": { biceps: 1 },
  "Extension triceps": { triceps: 1 },
  "Extension triceps haltère": { triceps: 1 },
  "Extension triceps couché": { triceps: 1 },
  "Extension triceps en arrière": { triceps: 1 },
  "Dips triceps": { pectoraux: 0.5, deltoides_avant: 0.5, triceps: 1 },
  "Relevé de buste": { abdominaux: 1 },
  "Crunch à la poulie": { abdominaux: 1 },
  "Relevés de jambes suspendu": { abdominaux: 1, quadriceps: 0.5, avant_bras: 0.5 },
  "Relevés de jambes au sol": { abdominaux: 1, quadriceps: 0.5 },
  "Planche": { abdominaux: 1 },
  "Gainage latéral": { abdominaux: 1 },
  "Rotation russe": { abdominaux: 1 },
  "Pallof press": { abdominaux: 1 },
  "Montée de genou au sol": { abdominaux: 1, quadriceps: 0.5 },
  "Abdos fly": { abdominaux: 1 },
  "V-up": { abdominaux: 1, quadriceps: 0.5 },
  "Ab wheel": { grand_dorsal: 0.5, abdominaux: 1 }
};

function muscleSilhouette() {
  try { return localStorage.getItem(MUSCLE_SILHOUETTE_KEY) === 'homme' ? 'homme' : 'femme'; } catch (e) { return 'femme'; }
}
function syncSilhouetteChoice() {
  const cur = muscleSilhouette();
  document.querySelectorAll('#silhouette-choice [data-sil-choice]').forEach(btn => {
    const sel = btn.dataset.silChoice === cur;
    btn.classList.toggle('active', sel);
    btn.setAttribute('aria-checked', sel ? 'true' : 'false');
  });
}
function setSilhouettePreference(v) {
  try { localStorage.setItem(MUSCLE_SILHOUETTE_KEY, v === 'homme' ? 'homme' : 'femme'); } catch (e) {}
  syncSilhouetteChoice();
  renderMuscleCard();
}

function muscleParts(name) {
  const known = MUSCLES_PAR_EXERCICE[name];
  if (known) return known;
  const chosen = exInfo(name).muscles;
  return chosen ? Object.fromEntries(chosen.map(m => [m, 1])) : null;
}

// Séries par muscle et par semaine, d'après les filtres de la page
function muscleWeeklySets() {
  const hist = statsHistory().filter(h => periodContains(h.date));
  const total = {};
  hist.forEach(h => (h.exercises || []).forEach(ex => {
    const parts = muscleParts(canonicalExerciseName(ex.name));
    if (!parts || !Array.isArray(ex.sets)) return;
    const done = ex.sets.filter(isPerformedSet).length;
    Object.keys(parts).forEach(m => { total[m] = (total[m] || 0) + parts[m] * done; });
  }));
  if (!hist.length) return total;
  const first = Math.min(...hist.map(h => dayNumOf(h.date)));
  const weeks = Math.max(1, (periodTodayNum() - first + 1) / 7);
  Object.keys(total).forEach(m => { total[m] /= weeks; });
  return total;
}
function muscleLevel(n) {
  return n >= 15 ? 'max' : n >= 10 ? 'intense' : n >= 5 ? 'normal' : n > 0 ? 'un_peu' : null;
}
// Fin de séance : séries de cette seule séance, avec leurs propres seuils (3 / 6 / 9 séries)
function muscleSessionSets(entry) {
  const total = {};
  (entry.exercises || []).forEach(ex => {
    const parts = muscleParts(canonicalExerciseName(ex.name));
    if (!parts || !Array.isArray(ex.sets)) return;
    const done = ex.sets.filter(isPerformedSet).length;
    Object.keys(parts).forEach(m => { total[m] = (total[m] || 0) + parts[m] * done; });
  });
  return total;
}
function muscleSessionLevel(n) {
  return n >= 9 ? 'max' : n >= 6 ? 'intense' : n >= 3 ? 'normal' : n > 0 ? 'un_peu' : null;
}
function muscleFiguresHtml(sets, levelOf) {
  const dir = muscleImagesDir();
  const img = src => `<img src="${src}" alt="" width="300" height="750" loading="lazy" decoding="async">`;
  return Object.keys(MUSCLE_VUES).map(v => `<div class="muscle-fig" data-vue="${v}" role="img" aria-label="${v === 'avant' ? 'Silhouette de face' : 'Silhouette de dos'}">${
    img(`${dir}${v}_base.webp`)}${MUSCLE_VUES[v].map(m => {
      const level = levelOf(sets[m] || 0);
      return level ? muscleLayer(dir, v, m, level) : '';
    }).join('')}</div>`).join('');
}
// Les silhouettes et la légende de la fenêtre de fin de séance ; rien si aucun muscle n'est compté (cardio seul)
function muscleFinishHtml(entry) {
  const sets = muscleSessionSets(entry);
  if (!Object.values(sets).some(n => n > 0)) return '';
  const legend = document.querySelector('#muscle-card .muscle-legend');
  return `<div class="finish-sep" aria-hidden="true"></div>
    <div class="muscle-figs finish-figs">${muscleFiguresHtml(sets, muscleSessionLevel)}</div>
    ${legend ? legend.outerHTML : ''}`;
}

// Le niveau « max » reprend le calque « intense », assombri (classe muscle-max, style.css)
function muscleLayer(dir, vue, m, level) {
  return `<img src="${dir}${vue}/${m}_${level === 'max' ? 'intense' : level}.webp"${level === 'max' ? ' class="muscle-max"' : ''} alt="" width="300" height="750" loading="lazy" decoding="async">`;
}
function muscleImagesDir() {
  const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'sombre' : 'clair';
  return `muscles/${muscleSilhouette()}/${theme}/`;
}

function renderMuscleCard() {
  const box = document.getElementById('muscle-figures');
  if (!box) return;
  box.innerHTML = muscleFiguresHtml(muscleWeeklySets(), muscleLevel);
}
syncSilhouetteChoice();
