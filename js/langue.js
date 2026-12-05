// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Langue (co-auteur : Claude) : réglage français / anglais, noms d'exercices affichés dans les deux langues, recherche
// en début de mot qui accepte les deux, et pop-up de traduction posé sur le titre du volet « Ajouter un exercice ».
// Le nom du catalogue reste la clé enregistrée (séances, programmes, saisie rapide) : seul l'affichage change.

// identifiant du catalogue : [nom français affiché, nom anglais]
const EXERCISE_NAMES = {
  1: ["Presse à cuisses", "Leg press"],
  2: ["Flexion sur jambes", "Back squat"],
  3: ["Flexion sur jambes haltères", "Dumbbell squat"],
  4: ["Flexion sur jambes gobelet", "Goblet squat"],
  5: ["Flexion bulgare", "Bulgarian split squat"],
  6: ["Flexion sur jambes inclinée", "Hack squat"],
  7: ["Fentes", "Lunges"],
  8: ["Fentes marchées", "Walking lunges"],
  9: ["Montées sur banc", "Step-up"],
  10: ["Soulevé de terre", "Deadlift"],
  11: ["Soulevé de terre roumain", "Romanian deadlift"],
  12: ["Soulevé de terre jambes tendues", "Stiff-leg deadlift"],
  13: ["Relevé de bassin", "Hip thrust"],
  14: ["Relevé de bassin haltères", "Dumbbell hip thrust"],
  15: ["Extension des jambes", "Leg extension"],
  16: ["Extension d’une jambe", "Single-leg extension"],
  17: ["Ischios allongé", "Lying leg curl"],
  18: ["Ischios assis", "Seated leg curl"],
  19: ["Abductions machine", "Hip abduction"],
  20: ["Adductions machine", "Hip adduction"],
  21: ["Mollets machine", "Standing calf raise"],
  22: ["Mollets assis", "Seated calf raise"],
  23: ["Mollets haltères", "Dumbbell calf raise"],
  25: ["Tirage vertical", "Lat pulldown"],
  26: ["Tractions", "Pull-up"],
  27: ["Tractions assistées", "Assisted pull-up"],
  28: ["Tractions prise neutre", "Neutral-grip pull-up"],
  29: ["Tirage penché barre", "Barbell row"],
  30: ["Tirage penché haltères", "Dumbbell row"],
  31: ["Tirage un bras haltère", "One-arm row"],
  32: ["Tirage horizontal", "Seated row"],
  33: ["Tirage poulie basse", "Cable row"],
  34: ["Tirage bras tendus", "Straight-arm pulldown"],
  35: ["Tirage facial", "Face pull"],
  36: ["Passé par-dessus tête", "Pullover"],
  37: ["Haussements d’épaules haltères", "Dumbbell shrugs"],
  38: ["Haussements d’épaules barre", "Barbell shrugs"],
  39: ["Développé couché", "Bench press"],
  40: ["Développé haltères", "Dumbbell bench press"],
  41: ["Développé incliné", "Incline bench press"],
  42: ["Développé incliné haltères", "Incline dumbbell press"],
  43: ["Développé décliné", "Decline bench press"],
  44: ["Poussées sur barres", "Dips"],
  45: ["Pompes", "Push-ups"],
  46: ["Pompes lestées", "Weighted push-ups"],
  47: ["Écarté haltère", "Dumbbell fly"],
  48: ["Écarté incliné haltères", "Incline dumbbell fly"],
  49: ["Écarté poulie", "Cable fly"],
  50: ["Passé par-dessus tête poulie", "Cable pullover"],
  51: ["Militaire haltères", "Dumbbell overhead press"],
  52: ["Développé haltères assis", "Seated dumbbell press"],
  53: ["Développé rotatif haltères", "Arnold press"],
  54: ["Développé épaules machine", "Machine shoulder press"],
  55: ["Élévations latérales", "Lateral raise"],
  56: ["Élévations frontales", "Front raise"],
  57: ["Oiseau", "Reverse fly"],
  58: ["Tirage menton", "Upright row"],
  59: ["Flexion biceps", "Biceps curl"],
  60: ["Flexion biceps barre EZ", "EZ-bar curl"],
  62: ["Flexion biceps incliné", "Incline curl"],
  63: ["Flexion marteau", "Hammer curl"],
  64: ["Flexion biceps poulie", "Cable curl"],
  65: ["Flexion concentrée", "Concentration curl"],
  66: ["Extension triceps", "Triceps pushdown"],
  68: ["Extension triceps haltère", "Dumbbell triceps extension"],
  69: ["Extension triceps couché", "Skull crusher"],
  70: ["Extension triceps en arrière", "Triceps kickback"],
  71: ["Poussées sur banc", "Bench dips"],
  72: ["Relevé de buste", "Crunch"],
  73: ["Enroulement à la poulie", "Cable crunch"],
  74: ["Relevés de jambes suspendu", "Hanging leg raise"],
  75: ["Relevés de jambes au sol", "Lying leg raise"],
  76: ["Planche", "Plank"],
  77: ["Gainage latéral", "Side plank"],
  78: ["Rotation russe", "Russian twist"],
  79: ["Roue abdominale", "Ab wheel"],
  24: ["Corde à sauter", "Jump rope"],
  80: ["Rameur", "Rower"],
  81: ["Vélo", "Stationary bike"],
  82: ["Tapis de course", "Treadmill"],
  85: ["Ski à la machine", "Ski erg"],
  86: ["Vélo elliptique", "Elliptical"],
  87: ["Simulateur d’escalier", "Stair climber"],
  83: ["Grimpeur", "Mountain climbers"],
  84: ["Saut avec appui au sol", "Burpees"]
};

const GROUPS_EN = { Jambes: 'Legs', Dos: 'Back', Pectoraux: 'Chest', 'Épaules': 'Shoulders', Bras: 'Arms', Abdos: 'Abs', Cardio: 'Cardio' };

const LANG_KEY = 'h49_lang';
function getLang() { try { return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'fr'; } catch (e) { return 'fr'; } }

function exLabel(ref, lang) {
  const info = exInfo(ref);
  const n = EXERCISE_NAMES[info.id];
  return n ? n[(lang || getLang()) === 'en' ? 1 : 0] : info.name;
}

// Fiche : le nom dans l'autre langue, sous le titre (rien s'il est identique)
function exOtherLabelHtml(e) {
  const other = getLang() === 'en' ? 'fr' : 'en';
  const name = exLabel(e.id || e.name, other);
  return name === exLabel(e.id || e.name) ? '' : `<p class="exf-alt" lang="${other}">${escapeHtml(name)}</p>`;
}

function searchWords(t) { return normalizeSearch(t).replace(/[-’'()\/]+/g, ' ').replace(/\s+/g, ' ').trim(); }

// Meilleure correspondance d'un exercice : score (0 = aucune) et langue du nom reconnu. La recherche porte sur le
// nom français, le nom anglais et le nom du catalogue (ancien nom français), toujours en début de mot.
function exerciseMatch(e, query) {
  const q = searchWords(query);
  if (!q) return { score: 1, lang: null };
  const n = EXERCISE_NAMES[e.id] || [e.name, e.name];
  let best = { score: 0, lang: null };
  [[n[0], 'fr'], [n[1], 'en'], [e.name, 'fr', true]].forEach(([name, lang, old]) => {
    const s = searchWords(name);
    const score = s === q ? 3 : s.startsWith(q) ? 2 : (' ' + s).includes(' ' + q) ? 1 : 0;
    // à score égal, la langue choisie l'emporte
    if (score > best.score || (!old && score && score === best.score && lang === getLang())) best = { score, lang };
  });
  return best;
}

// Pop-up posé sur le titre : toujours la traduction du nom reconnu, dès 2 lettres ; l'exercice coché en dernier prime.
function updateTranslationPop(items) {
  const head = document.querySelector('#add-search') && document.querySelector('.sheet-head');
  if (!head) return;
  let pop = head.querySelector('.tr-pop');
  const q = searchWords(addSheet.query);
  const picked = Array.from(addSheet.selected).reverse().map(id => items.find(e => e.id === id)).find(Boolean);
  const e = picked || items[0];
  if (q.length < 2 || !e) { if (pop) pop.remove(); return; }
  const to = exerciseMatch(e, q).lang === 'en' ? 'fr' : 'en';
  if (!pop) {
    pop = document.createElement('div');
    pop.className = 'tr-pop';
    pop.setAttribute('role', 'status');
    head.appendChild(pop);
  }
  pop.innerHTML = `<small>${to === 'en' ? 'En anglais' : 'En français'}</small><span lang="${to}">${escapeHtml(exLabel(e.id, to))}</span>`;
}

const FLAGS = {
  fr: '<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><path fill="#fff" d="M0 0h30v20H0z"/><path fill="#002654" d="M0 0h10v20H0z"/><path fill="#ce1126" d="M20 0h10v20H20z"/></svg>',
  en: '<svg class="flag" viewBox="0 0 60 40" aria-hidden="true"><path fill="#012169" d="M0 0h60v40H0z"/><path stroke="#fff" stroke-width="8" d="M0 0l60 40M60 0L0 40"/><path stroke="#c8102e" stroke-width="3" d="M0 0l60 40M60 0L0 40"/><path stroke="#fff" stroke-width="13" d="M30 0v40M0 20h60"/><path stroke="#c8102e" stroke-width="8" d="M30 0v40M0 20h60"/></svg>'
};

function renderLanguageChoice() {
  const lang = getLang();
  document.querySelectorAll('#lang-choice [data-lang-choice]').forEach(b => {
    const on = b.dataset.langChoice === lang;
    if (!b.querySelector('.flag')) b.insertAdjacentHTML('afterbegin', FLAGS[b.dataset.langChoice]);
    b.classList.toggle('active', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
  });
}

function setLanguage(lang) {
  try { localStorage.setItem(LANG_KEY, lang === 'en' ? 'en' : 'fr'); } catch (e) { /* stockage indisponible */ }
  renderLanguageChoice();
}

document.addEventListener('DOMContentLoaded', renderLanguageChoice);
