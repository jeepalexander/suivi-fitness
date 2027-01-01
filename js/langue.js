// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Langue (co-auteur : Claude) : réglage français / anglais, noms d'exercices affichés dans les deux langues, recherche
// en début de mot qui accepte les deux, et pop-up de traduction posé sur le titre du volet « Ajouter un exercice ».
// Le nom du catalogue reste la clé enregistrée (séances, programmes, saisie rapide) : seul l'affichage change.

// identifiant du catalogue : [nom français affiché, nom anglais]
const EXERCISE_NAMES = {
  1: ["Presse à cuisses", "Leg press"],
  2: ["Squat", "Back squat"],
  3: ["Squat haltères", "Dumbbell squat"],
  4: ["Squat goblet", "Goblet squat"],
  96: ["Squat élastique", "Banded squat"],
  100: ["Squat sur Bosu", "Bosu squat"],
  5: ["Fente bulgare", "Bulgarian split squat"],
  6: ["Hack squat", "Hack squat"],
  99: ["Squat Ground Base", "Ground Base squat"],
  7: ["Fentes", "Lunges"],
  101: ["Fente arrière sur Bosu", "Bosu reverse lunge"],
  104: ["Poussée de traîneau", "Sled push"],
  105: ["Tirage de traîneau", "Sled pull"],
  8: ["Fentes marchées", "Walking lunges"],
  9: ["Montées sur banc", "Step-up"],
  10: ["Soulevé de terre", "Deadlift"],
  11: ["Soulevé de terre roumain", "Romanian deadlift"],
  12: ["SDT jambes tendues", "Stiff-leg deadlift"],
  13: ["Relevé de bassin", "Hip thrust"],
  14: ["Relevé de bassin haltères", "Dumbbell hip thrust"],
  94: ["Hip thrust machine", "Machine hip thrust"],
  95: ["Hip thrust élastique", "Banded hip thrust"],
  15: ["Extension des jambes", "Leg extension"],
  16: ["Extension d’une jambe", "Single-leg extension"],
  17: ["Flexion jambes allongées", "Lying leg curl"],
  18: ["Flexion jambes assises", "Seated leg curl"],
  19: ["Abductions machine", "Hip abduction"],
  97: ["Monster walk", "Monster walk"],
  98: ["Kickback à la poulie", "Cable kickback"],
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
  103: ["Rowing au traîneau", "Sled row"],
  34: ["Tirage bras tendus", "Straight-arm pulldown"],
  35: ["Tirage facial", "Face pull"],
  102: ["Tirage facial élastique", "Banded face pull"],
  36: ["Pull-over", "Pullover"],
  37: ["Haussements épaules haltères", "Dumbbell shrugs"],
  38: ["Haussements d’épaules barre", "Barbell shrugs"],
  39: ["Développé couché", "Bench press"],
  40: ["Développé haltères", "Dumbbell bench press"],
  41: ["Développé incliné", "Incline bench press"],
  42: ["Développé incliné haltères", "Incline dumbbell press"],
  43: ["Développé décliné", "Decline bench press"],
  44: ["Poussées sur barres", "Dips"],
  45: ["Pompes", "Push-ups"],
  46: ["Pompes lestées", "Weighted push-ups"],
  106: ["Pompes sur Bosu", "Bosu push-up"],
  47: ["Écarté haltère", "Dumbbell fly"],
  48: ["Écarté incliné haltères", "Incline dumbbell fly"],
  49: ["Écarté poulie", "Cable fly"],
  50: ["Pull-over poulie", "Cable pullover"],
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
  107: ["Pallof press", "Pallof press"],
  108: ["Montée de genou au sol", "Floor knee drive"],
  109: ["Abdos fly", "Abs fly"],
  110: ["V-up", "V-up"],
  79: ["Roue abdominale", "Ab wheel"],
  24: ["Corde à sauter", "Jump rope"],
  112: ["Cordes ondulatoires", "Battle ropes"],
  80: ["Rameur", "Rower"],
  81: ["Vélo", "Stationary bike"],
  82: ["Tapis de course", "Treadmill"],
  85: ["Ski à la machine", "Ski erg"],
  86: ["Vélo elliptique", "Elliptical"],
  87: ["Simulateur d’escalier", "Stair climber"],
  83: ["Grimpeur", "Mountain climbers"],
  111: ["Montées de genoux sur Bosu", "Bosu mountain climbers"],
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
  if (q.length < 2 || !e || e.custom) { if (pop) pop.remove(); return; }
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

// Changement de langue : l'app se recharge (la séance en cours est gardée, 1.8.137).
// 1.8.226 : on retient la hauteur de défilement des Réglages ; au rechargement, l'app rouvre Réglages à la même place
// (au lieu de Programmes), sans l'animation d'ouverture (js/demarrage.js).
const LANG_RETURN_KEY = 'h49_lang_retour';
function setLanguage(lang) {
  const next = lang === 'en' ? 'en' : 'fr';
  if (next === getLang()) return;
  try { localStorage.setItem(LANG_KEY, next); } catch (e) { return; }
  try {
    const sc = document.getElementById('app-scroll');
    sessionStorage.setItem(LANG_RETURN_KEY, String(sc ? Math.round(sc.scrollTop) : 0));
  } catch (e) { /* on reviendra simplement sur Programmes */ }
  location.reload();
}

// Au démarrage (initApp) : hauteur de défilement à retrouver dans Réglages, ou null si la langue n'a pas changé
function takeLanguageReturn() {
  try {
    const v = sessionStorage.getItem(LANG_RETURN_KEY);
    if (v === null) return null;
    sessionStorage.removeItem(LANG_RETURN_KEY);
    return Math.max(0, Number(v) || 0);
  } catch (e) { return null; }
}

// ---------- Remplacement des textes à l'écran ----------
// Noms d'exercices (dans les deux langues) puis, en anglais, textes de js/textes_en.js. Les données enregistrées ne
// changent jamais : seuls les textes et libellés affichés sont remplacés, jamais la valeur d'un champ.
const TR_SKIP = 'script,style,svg,textarea,.tr-pop,[lang]:not(html)';
const TR_ATTRS = ['placeholder', 'aria-label', 'title'];

function nameOnScreen(s) { return CATALOGUE_BY_NAME[s] ? exLabel(s) : s; }

function translateText(s) {
  if (CATALOGUE_BY_NAME[s]) return exLabel(s);
  if (getLang() !== 'en') return s;
  if (Object.prototype.hasOwnProperty.call(TEXTES_EN, s)) return TEXTES_EN[s];
  for (const [re, fn] of MOTIFS_EN) {
    const m = s.match(re);
    if (m) return datesEn(fn(m, translateText, nameOnScreen));
  }
  return datesEn(s);
}

function translateKeepingSpaces(raw) {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (!s) return raw;
  const out = translateText(s);
  return out === s ? raw : raw.match(/^\s*/)[0] + out + raw.match(/\s*$/)[0];
}

function translateNode(node) {
  if (node.nodeType === 3) {
    if (!node.parentElement || node.parentElement.closest(TR_SKIP)) return;
    const out = translateKeepingSpaces(node.nodeValue);
    if (out !== node.nodeValue) node.nodeValue = out;
    return;
  }
  if (node.nodeType !== 1) return;
  if (!node.closest('script,style,svg,[lang]:not(html)')) TR_ATTRS.forEach(a => {
    const v = node.getAttribute(a);
    if (!v) return;
    const out = translateKeepingSpaces(v);
    if (out !== v) node.setAttribute(a, out);
  });
  node.childNodes.forEach(translateNode);
}

// Nombres : format de la langue choisie
function uiLocale() { return getLang() === 'en' ? 'en-GB' : 'fr-FR'; }
// 1.8.140 : nombres affichés avec le point décimal dans toutes les langues (84.1 T, 57.5 kg), séparateur des milliers de la langue
function fmtNum(v, opts) {
  return new Intl.NumberFormat(uiLocale(), opts).formatToParts(Number(v) || 0).map(p => (p.type === 'decimal' ? '.' : p.value)).join('');
}

// Graphiques : le texte dessiné sur le canvas (axes, légendes, bulles) est traduit au moment du dessin
function translateCanvas() {
  if (getLang() !== 'en' || typeof CanvasRenderingContext2D === 'undefined') return;
  ['fillText', 'measureText'].forEach(name => {
    const draw = CanvasRenderingContext2D.prototype[name];
    CanvasRenderingContext2D.prototype[name] = function (text, ...rest) {
      return draw.call(this, typeof text === 'string' ? translateKeepingSpaces(text) : text, ...rest);
    };
  });
}
translateCanvas();

function startTranslation() {
  document.documentElement.lang = getLang();
  translateNode(document.body);
  new MutationObserver(list => list.forEach(m => {
    if (m.type === 'childList') m.addedNodes.forEach(translateNode);
    else if (m.type === 'characterData') translateNode(m.target);
    else {
      const v = m.target.getAttribute(m.attributeName);
      if (v && !m.target.closest('[lang]:not(html)')) {
        const out = translateKeepingSpaces(v);
        if (out !== v) m.target.setAttribute(m.attributeName, out);
      }
    }
  })).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: TR_ATTRS });
}

document.addEventListener('DOMContentLoaded', () => { renderLanguageChoice(); startTranslation(); });
