// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Saisie rapide, partie calcul (1.8.92, co-auteur : Claude) : classement des exercices par matériel, calcul des charges
// (barre, barre courte, machine chargée de disques, haltères), bornes, couleurs des haltères et mémoire par exercice.
// Aucun affichage ici : le volet lui-même viendra dans js/quick_input.js. Voir SPEC_SAISIE_RAPIDE.md du projet.
const QuickLogic = (() => {
  const norm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const set = list => new Set(list.map(norm));

  // ── Classement ────────────────────────────────────────────────────────────
  const BARBELL_EXERCISES = ['Squat', 'Soulevé de terre', 'Soulevé de terre roumain', 'Soulevé de terre jambes tendues', 'Hip thrust',
    'Rowing barre', 'Shrugs barre', 'Développé couché', 'Développé incliné', 'Développé décliné'];
  const SHORT_BAR_EXERCISES = ['Curl barre EZ', 'Extension triceps couché'];
  // côtés chargés : 2 = disques de chaque côté, 1 = une seule corne
  const PLATE_MACHINES = { 'presse a cuisses': 2, 'hack squat': 2, 'mollets machine': 2, 'mollets assis': 1,   // 1.8.93 : Mollets machine
    'hip thrust machine': 2, 'squat ground base': 2, 'poussee de traineau': 1, 'tirage de traineau': 1, 'rowing au traineau': 1 };
  const SINGLE_DUMBBELL_EXERCISES = ['Squat goblet', 'Hip thrust haltères', 'Rowing unilatéral', 'Pull-over', 'Curl concentration',
    'Extension triceps haltère', 'Extension triceps en arrière'];
  const PAIR_DUMBBELL_EXERCISES = ['Développé haltères', 'Développé incliné haltères', 'Écarté haltère', 'Écarté incliné haltères',
    'Développé haltères assis', 'Développé rotatif haltères', 'Élévations latérales', 'Élévations frontales', 'Oiseau', 'Curl biceps',
    'Curl incliné', 'Curl marteau', 'Rowing haltères', 'Shrugs haltères', 'Squat haltères', 'Squat bulgare', 'Fentes', 'Fentes marchées',
    'Mollets haltères', 'Montées sur banc', 'Militaire haltères'];
  // 1.8.124 (co-auteur : Claude) : un seul haltère, mais les deux côtés (ou bras) sont faits l'un après l'autre : charge et tonnage × 2.
  const BOTH_SIDES_EXERCISES = ['Rowing unilatéral', 'Curl concentration'];
  const DUMBBELL_EXERCISES = [...SINGLE_DUMBBELL_EXERCISES, ...PAIR_DUMBBELL_EXERCISES];
  const BARBELL = set(BARBELL_EXERCISES), SHORT = set(SHORT_BAR_EXERCISES), DB = set(DUMBBELL_EXERCISES), DB1 = set(SINGLE_DUMBBELL_EXERCISES), BOTH_SIDES = set(BOTH_SIDES_EXERCISES);
  const SINGLE_WORDS = ['unilat', 'concentration', 'goblet', '1 bras', 'un bras', '1 main', 'une main', 'a deux mains'];

  const isShortBarExercise = n => SHORT.has(norm(n));
  const isBarbellExercise = n => {
    const k = norm(n);
    if (SHORT.has(k)) return false;
    return BARBELL.has(k) || (/\bbarre\b/.test(k) && !k.includes('barre ez'));
  };
  const plateMachineSides = n => PLATE_MACHINES[norm(n)] || 0;
  const isPlateMachineExercise = n => plateMachineSides(n) > 0;
  const isDumbbellExercise = n => {
    const k = norm(n);
    if (DB.has(k)) return true;
    return /haltere/.test(k) && !/poulie|machine/.test(k);
  };
  const isSingleDumbbell = n => {
    const k = norm(n);
    return DB1.has(k) || (!DB.has(k) && SINGLE_WORDS.some(w => k.includes(w)));
  };
  // Nombre d'haltères dessinés dans le volet : 2 (le second en quinconce derrière) ou 1.
  const dumbbellCountFor = n => (isDumbbellExercise(n) && !isSingleDumbbell(n) ? 2 : 1);
  // Côtés faits avec un seul haltère, l'un après l'autre (Rowing unilatéral) : 2, sinon 1.
  const bothSidesFor = n => (BOTH_SIDES.has(norm(n)) ? 2 : 1);
  // Nombre d'unités comptées dans la charge de la série : × 2 pour deux haltères ou deux côtés, × 1 sinon.
  const weightMultiplierFor = n => (isDumbbellExercise(n) ? Math.max(dumbbellCountFor(n), bothSidesFor(n)) : 1);

  // Mode du volet d'après le nom et la fiche du catalogue ({ mode, cardio }).
  function quickMode(name, info) {
    const mode = (info && info.mode) || 'weight';
    if (mode === 'bw') return 'bw';
    if (mode === 'reps') return 'reps';
    if (mode === 'time') return 'time';
    if (mode === 'dist' || mode === 'floors') return 'cardio';
    if (isShortBarExercise(name)) return 'shortbar';
    if (isPlateMachineExercise(name)) return 'platemachine';
    if (isDumbbellExercise(name)) return 'dumbbell';
    if (isBarbellExercise(name)) return 'barbell';
    return 'machine';
  }

  // ── Nombres ───────────────────────────────────────────────────────────────
  const LIMITS = { weight: [0, 500], bw: [-150, 200], reps: [0, 999], time: [0, 359999], dist: [0, 999], floors: [0, 9999] };
  const round2 = v => Math.round(v * 100) / 100;
  const clamp = (v, kind) => { const [lo, hi] = LIMITS[kind] || [-Infinity, Infinity]; return Math.min(hi, Math.max(lo, v)); };
  // « 2,5 », « −5 », « +1 » → nombre ; vide ou illisible → null
  function parseQuickNum(s) {
    if (typeof s === 'number') return Number.isFinite(s) ? s : null;
    const t = String(s == null ? '' : s).trim().replace(/[−–—]/g, '-').replace(',', '.').replace(/\s/g, '');
    if (!t || !/^[+-]?\d*\.?\d+$/.test(t)) return null;
    return parseFloat(t);
  }
  const step = (value, delta, kind) => round2(clamp((parseQuickNum(value) || 0) + delta, kind));
  const fmtKg = v => String(round2(v));
  const formatDuration = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function bwLabel(lest) {
    const v = round2(parseQuickNum(lest) || 0);
    return v === 0 ? 'PDC' : v > 0 ? `PDC + ${fmtKg(v)} kg` : `PDC − ${fmtKg(-v)} kg`;
  }

  // ── Barres et disques ─────────────────────────────────────────────────────
  const BAR_WEIGHTS = [{ kg: 10, mm: 25 }, { kg: 15, mm: 25 }, { kg: 20, mm: 28 }, { kg: 25, mm: 32 }];
  const DEFAULT_BAR = 20;
  const SHORT_BARS = [{ id: 'droite', kg: 7, cm: 120 }, { id: 'ez', kg: 8, cm: 120 }, { id: 'ez_olympique', kg: 10, cm: 120 }, { id: 'triceps', kg: 8, cm: 86 }];
  const DEFAULT_SHORT_BAR = 'ez';
  const OLYMPIC_RACK = [1, 2.5, 5, 10, 15, 20, 25];
  const SHORT_RACK = [1, 2.5, 5, 10, 15];
  const MAX_PLATES = 8;
  const rackFor = mode => (mode === 'shortbar' ? SHORT_RACK : OLYMPIC_RACK);
  const shortBar = id => SHORT_BARS.find(b => b.id === id) || SHORT_BARS.find(b => b.id === DEFAULT_SHORT_BAR);

  // Disques posés : gardés dans l'ordre d'ajout (le bouton « retirer » enlève le dernier) ; le dessin suit ce même ordre.
  const addPlate = (plates, p) => (plates.length >= MAX_PLATES ? plates.slice() : [...plates, p]);
  const removeLastPlate = plates => plates.slice(0, -1);
  const removePlateAt = (plates, i) => plates.filter((_, j) => j !== i);
  const sortedPlates = plates => plates.slice().sort((a, b) => b - a);
  const sum = a => a.reduce((s, x) => s + x, 0);
  // Total affiché : barre (ou machine à vide) + côtés × disques d'un côté
  const totalFromBarPlates = (base, plates, sides = 2) => round2((parseQuickNum(base) || 0) + sides * sum(plates));

  // Charge déjà saisie → disques d'un côté (du plus lourd au plus léger). rest > 0 : la charge ne tombe pas juste.
  function computeBarbellLoad(total, base, rack = OLYMPIC_RACK, sides = 2) {
    let side = round2(((parseQuickNum(total) || 0) - (parseQuickNum(base) || 0)) / sides);
    const plates = [];
    if (side < 0) return { plates, rest: side, belowBar: true };
    for (const p of rack.slice().sort((a, b) => b - a)) {
      while (side + 1e-9 >= p && plates.length < MAX_PLATES) { plates.push(p); side = round2(side - p); }
    }
    return { plates, rest: side, belowBar: false };
  }

  // ── Haltères ──────────────────────────────────────────────────────────────
  const DUMBBELL_MAX_KG = 60;
  const RACK_SIZE = 4, RACK_STEP = 2, RACK_SHIFT = 8;
  const evenFloor = v => Math.max(RACK_STEP, Math.floor(v / RACK_STEP) * RACK_STEP);
  // 1.8.129 (co-auteur : Claude, à sa demande : « des haltères de 0,5 et 1 kg ») : râtelier 0,5, 1, puis 2 à 60 kg de 2 en 2.
  const DUMBBELL_RACK = [0.5, 1, ...Array.from({ length: DUMBBELL_MAX_KG / RACK_STEP }, (_, i) => (i + 1) * RACK_STEP)];
  const RACK_LAST = DUMBBELL_RACK.length - RACK_SIZE;
  const rackIndex = v => { let i = 0; DUMBBELL_RACK.forEach((kg, k) => { if (kg <= v + 1e-9) i = k; }); return i; };
  const rackAt = i => DUMBBELL_RACK[Math.min(RACK_LAST, Math.max(0, i))];
  // Râtelier ouvert sur la valeur saisie (ou la dernière charge connue), placée en 2ᵉ position quand c'est possible.
  function computeDumbbellRackStart(value, last) {
    const v = parseQuickNum(value) || parseQuickNum(last) || 0;
    if (v <= 0) return DUMBBELL_RACK[0];
    return rackAt(rackIndex(v) - 1);
  }
  // Chevrons : 4 haltères plus loin (8 kg à partir de 2 kg)
  const shiftDumbbellRackStart = (start, dir) => rackAt(rackIndex(parseQuickNum(start) || 0) + Math.sign(dir) * (RACK_SHIFT / RACK_STEP));
  const buildDumbbellRack = start => { const i = rackIndex(parseQuickNum(start) || 0); return DUMBBELL_RACK.slice(Math.min(i, RACK_LAST), Math.min(i, RACK_LAST) + RACK_SIZE); };
  // Hauteur du dessin selon le poids
  function dumbbellTierFor(kg) {
    const v = parseQuickNum(kg) || 0;
    return v <= 6 ? 44 : v <= 14 ? 56 : v <= 24 ? 70 : 84;
  }
  // Vert (2 kg) → rouge (60 kg), une teinte par poids pair (teinte, saturation 62 %, luminosité 40 %, comme la maquette).
  function dumbbellColorFor(kg) {
    const v = Math.min(DUMBBELL_MAX_KG, Math.max(2, evenFloor(parseQuickNum(kg) || 2)));
    const h = 142 - ((v - 2) / (DUMBBELL_MAX_KG - 2)) * 142, hue = Math.round(h);
    const [r, g, b] = hslToRgb(h, 0.62, 0.40);
    const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const hex = '#' + [r, g, b].map(c => Math.round(c * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
    return { hue, background: hex, text: lum > 0.5 ? '#111114' : '#FFFFFF' };   // maquette : 12 kg = #2CA527, texte blanc
  }
  function hslToRgb(h, s, l) {
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return [f(0), f(8), f(4)];
  }
  const lin = c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

  // Valeur de la série ↔ poids d'un haltère (ou d'une unité)
  const toSetWeightValue = (unit, mult) => round2((parseQuickNum(unit) || 0) * (mult || 1));
  const fromSetWeightValue = (value, mult) => round2((parseQuickNum(value) || 0) / (mult || 1));

  // ── Cardio ────────────────────────────────────────────────────────────────
  const DURATION_STEPS = { time: [30, 15, 5], cardio: [300, 60, 30] };
  function cardioDistanceProfile(name, info) {
    if (info && info.mode === 'floors') return { unit: 'étages', steps: [10, 5, 1], kind: 'floors' };
    const k = norm(name);
    if (/rameur|elliptique|ski/.test(k)) return { unit: 'km', steps: [1, 0.5, 0.25], kind: 'dist', labels: ['1 km', '500 m', '250 m'] };
    return { unit: 'km', steps: [10, 5, 1], kind: 'dist', labels: ['10 km', '5 km', '1 km'] };
  }

  // ── Mémoire par exercice ──────────────────────────────────────────────────
  const BAR_KEY = 'h49_bar_weights', EMPTY_KEY = 'h49_machine_empty';
  const read = (store, key) => { try { return JSON.parse(store.getItem(key) || '{}') || {}; } catch (e) { return {}; } };
  const write = (store, key, obj) => { try { store.setItem(key, JSON.stringify(obj)); } catch (e) { /* stockage plein ou refusé */ } };
  function barWeightFor(store, name) {
    const v = read(store, BAR_KEY)[name];
    if (isShortBarExercise(name)) return shortBar(v).id;
    return BAR_WEIGHTS.some(b => b.kg === v) ? v : DEFAULT_BAR;
  }
  function rememberBarWeight(store, name, v) {
    const ok = isShortBarExercise(name) ? SHORT_BARS.some(b => b.id === v) : BAR_WEIGHTS.some(b => b.kg === v);
    if (!ok) return false;                                    // poids de barre : jamais saisi à la main
    const all = read(store, BAR_KEY); all[name] = v; write(store, BAR_KEY, all); return true;
  }
  function machineEmptyFor(store, name) {
    const v = read(store, EMPTY_KEY)[name];
    return typeof v === 'number' && v >= 0 ? v : null;
  }
  function rememberMachineEmpty(store, name, v) {
    const all = read(store, EMPTY_KEY), n = parseQuickNum(v);
    if (n == null || n < 0) delete all[name]; else all[name] = round2(Math.min(n, LIMITS.weight[1]));
    write(store, EMPTY_KEY, all);
  }
  // Disques posés à la main (1.8.105) : 10 + 5 + 5 doit revenir en 10 + 5 + 5, pas en 20.
  // Par exercice, les dernières compositions (la plus récente d'abord, dans l'ordre d'ajout) ;
  // à la réouverture, la première qui redonne la charge du champ est reprise.
  const PLATES_KEY = 'h49_plates', PLATES_KEPT = 6;
  const samePlates = (a, b) => a.length === b.length && sortedPlates(a).every((p, i) => p === sortedPlates(b)[i]);
  function platesFor(store, name, total, base, sides = 2) {
    const t = parseQuickNum(total);
    if (!(t > 0)) return null;
    const list = read(store, PLATES_KEY)[name];
    if (!Array.isArray(list)) return null;
    const hit = list.find(p => Array.isArray(p) && p.length && p.length <= MAX_PLATES && p.every(x => typeof x === 'number' && x > 0)
      && Math.abs(totalFromBarPlates(base, p, sides) - t) < 0.001);
    return hit ? hit.slice() : null;
  }
  function rememberPlates(store, name, plates) {
    if (!Array.isArray(plates) || !plates.length) return;
    const all = read(store, PLATES_KEY);
    const list = (Array.isArray(all[name]) ? all[name] : []).filter(p => Array.isArray(p) && !samePlates(p, plates));
    all[name] = [plates.slice(), ...list].slice(0, PLATES_KEPT);
    write(store, PLATES_KEY, all);
  }

  // Mode de saisie choisi par exercice (1.8.122) : « pad » = pavé numérique du volet ; absent = pastilles et haltères
  const PAD_KEY = 'h49_quick_pad';
  function padFor(store, name) { return read(store, PAD_KEY)[name] === 'pad'; }
  function rememberPad(store, name, on) {
    const all = read(store, PAD_KEY);
    if (!!all[name] === !!on) return;
    if (on) all[name] = 'pad'; else delete all[name];
    write(store, PAD_KEY, all);
  }

  // ── Piles de plaques à goupille (co-auteur : Claude) ──────────────────────
  // Réglage par exercice : unité écrite sur la machine, première plaque, écart, deux petits poids d'appoint (0 = aucun).
  // La série reste en kg ; une pile en livres est convertie au dixième de kg.
  const STACK_KEY = 'h49_stacks', STACK_PLATES = 30, LB_PER_KG = 2.20462;
  const STACK_DEFAULT = { u: 'kg', first: 5, step: 5, a1: 1.25, a2: 2.5 };
  // Exercices du catalogue à pile : la pile s'ouvre d'office (les autres gardent les boutons, la pile reste au choix)
  const STACKS = set(['Leg extension', 'Leg extension unilatéral', 'Leg curl', 'Leg curl assis', 'Abductions machine', 'Adductions machine',
    'Tirage vertical', 'Tirage horizontal', 'Rowing poulie basse', 'Tirage bras tendus', 'Tirage facial', 'Écarté poulie', 'Kickback à la poulie',
    'Pull-over poulie', 'Développé épaules machine', 'Tirage menton', 'Curl poulie', 'Extension triceps', 'Crunch à la poulie']);
  function stackFor(store, name) {
    const v = read(store, STACK_KEY)[name] || {}, ok = (x, min, def) => (typeof x === 'number' && x >= min && x <= 500 ? x : def);
    return { u: v.u === 'lb' ? 'lb' : 'kg', first: ok(v.first, 0.1, STACK_DEFAULT.first), step: ok(v.step, 0.1, STACK_DEFAULT.step),
      a1: ok(v.a1, 0, STACK_DEFAULT.a1), a2: ok(v.a2, 0, STACK_DEFAULT.a2) };
  }
  function rememberStack(store, name, cfg) { const all = read(store, STACK_KEY); all[name] = cfg; write(store, STACK_KEY, all); }
  const stackPlate = (cfg, n) => round2(cfg.first + (n - 1) * cfg.step);          // dans l'unité de la machine
  const stackTotal = (cfg, n, adds = []) => {
    const v = stackPlate(cfg, n) + adds.reduce((s, k) => s + (cfg[k] || 0), 0);
    return cfg.u === 'lb' ? Math.round(v / LB_PER_KG * 10) / 10 : round2(v);
  };
  // Charge d'une série (kg) → plaque et appoints (le moins d'appoints possible) ; sinon plaque la plus proche, exact = false
  function stackLocate(cfg, kg) {
    const t = parseQuickNum(kg) || 0;
    for (const adds of [[], ['a1'], ['a2'], ['a1', 'a2']]) {
      if (adds.some(k => !cfg[k])) continue;
      for (let n = 1; n <= STACK_PLATES; n++) if (Math.abs(stackTotal(cfg, n, adds) - t) < 0.001) return { n, adds, exact: true };
    }
    let best = 1;
    for (let n = 2; n <= STACK_PLATES; n++) if (Math.abs(stackTotal(cfg, n) - t) < Math.abs(stackTotal(cfg, best) - t)) best = n;
    return { n: best, adds: [], exact: false };
  }
  // Machines chargées de disques qui existent aussi avec une pile à goupille selon la salle : la pile est au choix
  const ALSO_STACK = set(['Mollets machine']);
  const hasStackToo = name => ALSO_STACK.has(norm(name));
  // Exercices à pile qui existent aussi en machine chargée de disques selon la salle : les disques sont au choix
  // (côtés chargés, comme PLATE_MACHINES ; la pile ou les boutons restent proposés d'office)
  const ALSO_PLATES = { 'tirage vertical': 2 };
  const hasPlatesToo = name => Object.prototype.hasOwnProperty.call(ALSO_PLATES, norm(name));
  const loadedSides = n => plateMachineSides(n) || (hasPlatesToo(n) ? ALSO_PLATES[norm(n)] : 0);
  // Façon de saisir un exercice à pile : 'pile', 'keys' (boutons ±, ou disques), 'plates' (disques au choix) ou 'pad' (pavé)
  const defaultStackMode = name => (STACKS.has(norm(name)) ? 'pile' : 'keys');
  function stackModeFor(store, name) {
    const v = read(store, PAD_KEY)[name];
    return v === 'pad' || v === 'keys' || v === 'pile' || (v === 'plates' && hasPlatesToo(name)) ? v : defaultStackMode(name);
  }
  function rememberStackMode(store, name, mode) {
    const all = read(store, PAD_KEY);
    if (mode === defaultStackMode(name)) delete all[name]; else all[name] = mode;
    write(store, PAD_KEY, all);
  }

  // Mémoire de la saisie rapide dans la sauvegarde (1.8.107) : barre choisie, poids à vide des machines et disques
  // posés vont dans state.quickMemory (sauvegarde téléphone et Drive) et sont recopiés dans localStorage.
  // adoptMemory : au démarrage et après une restauration, complète state.quickMemory avec ce que le téléphone
  // savait déjà (anciennes versions, ou sauvegarde qui n'en a pas) et recopie dans le téléphone ce qu'elle apporte.
  const MEMORY_KEYS = [BAR_KEY, EMPTY_KEY, PLATES_KEY, PAD_KEY, STACK_KEY];
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  function adoptMemory(s, store) {
    if (!isObj(s)) return;
    const q = isObj(s.quickMemory) ? s.quickMemory : {};
    MEMORY_KEYS.forEach(k => {
      if (isObj(q[k])) write(store, k, q[k]);
      else { delete q[k]; const v = read(store, k); if (isObj(v) && Object.keys(v).length) q[k] = v; }
    });
    if (Object.keys(q).length) s.quickMemory = q; else delete s.quickMemory;
  }
  // « store » pour les fonctions ci-dessus : lit dans l'état, écrit dans l'état (puis onSave) et dans le téléphone
  function memoryStore(getState, mirror, onSave) {
    return {
      getItem(k) {
        const s = getState(), q = s && s.quickMemory;
        return q && isObj(q[k]) ? JSON.stringify(q[k]) : mirror.getItem(k);
      },
      setItem(k, v) {
        mirror.setItem(k, v);
        const s = getState();
        if (!isObj(s)) return;
        if (!isObj(s.quickMemory)) s.quickMemory = {};
        s.quickMemory[k] = JSON.parse(v);
        if (onSave) onSave();
      },
    };
  }

  // Poids de base sous les disques : barre olympique, barre courte ou machine à vide
  function baseWeightFor(store, name, mode) {
    if (mode === 'shortbar') return shortBar(barWeightFor(store, name)).kg;
    if (mode === 'platemachine') return machineEmptyFor(store, name) || 0;
    return barWeightFor(store, name);
  }

  return {
    norm, BARBELL_EXERCISES, SHORT_BAR_EXERCISES, DUMBBELL_EXERCISES, SINGLE_DUMBBELL_EXERCISES,
    isBarbellExercise, isShortBarExercise, isPlateMachineExercise, plateMachineSides, isDumbbellExercise, isSingleDumbbell, dumbbellCountFor, bothSidesFor,
    weightMultiplierFor, quickMode, LIMITS, clamp, parseQuickNum, step, fmtKg, formatDuration, bwLabel,
    BAR_WEIGHTS, DEFAULT_BAR, SHORT_BARS, DEFAULT_SHORT_BAR, OLYMPIC_RACK, SHORT_RACK, MAX_PLATES, rackFor, shortBar,
    addPlate, removeLastPlate, removePlateAt, sortedPlates, totalFromBarPlates, computeBarbellLoad,
    DUMBBELL_MAX_KG, DUMBBELL_RACK, computeDumbbellRackStart, shiftDumbbellRackStart, buildDumbbellRack, dumbbellTierFor, dumbbellColorFor,
    toSetWeightValue, fromSetWeightValue, DURATION_STEPS, cardioDistanceProfile,
    BAR_KEY, EMPTY_KEY, barWeightFor, rememberBarWeight, machineEmptyFor, rememberMachineEmpty, baseWeightFor,
    STACK_KEY, STACK_PLATES, LB_PER_KG, stackFor, rememberStack, stackPlate, stackTotal, stackLocate, stackModeFor, rememberStackMode, hasStackToo, hasPlatesToo, loadedSides,
    PLATES_KEY, platesFor, rememberPlates, PAD_KEY, padFor, rememberPad, MEMORY_KEYS, adoptMemory, memoryStore,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = QuickLogic;
