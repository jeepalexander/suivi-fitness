// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Suivi Fitness : onglet Programme (programmes sur mesure et séances libres, écrans 1 à 21 de la maquette).
// Co-auteur : Claude. Chargé après app.js : utilise ses fonctions et son état global (state, saveState, switchTab…).
//
// SOMMAIRE
//   1. ÉTAT DE L'ÉCRAN
//   2. ACCUEIL : ÉLÉMENT ACTIF ET « EN MÉMOIRE »
//   3. ACTIVATION
//   4. CHOIX : PROGRAMME OU SÉANCE LIBRE
//   5. ÉDITEUR (création et modification)
//   6. AJOUTER UN EXERCICE
//   7. SUPPRIMER
//   8. RESTAURER DES PROGRAMMES DEPUIS GOOGLE DRIVE
//   9. APPUI LONG ET FEUILLES DU BAS

// ============================================================
// 1. ÉTAT DE L'ÉCRAN
// ============================================================
// view : 'home' (accueil), 'choose' (écran 4), 'editor' (écrans 5, 6, 9, 17, 20)
let programView = 'home';
let programDetailOpen = false;
let programDetailId = null;    // 1.8.198 : programme montré dans le détail (null = le programme actif)
let programDetailFull = false; // 1.8.198 : « + de détail » des séances, replié à chaque ouverture
let programGreetKind = ''; // 1.8.113 : situation du message d'accueil (« faite », « deload »…), lue par le petit bonhomme
let memListOpen = false; // 1.8.97 : liste « En mémoire » repliée à chaque ouverture de l'app, la flèche la déplie ; 1.8.118 : se replie seule (MEM_FOLD_MS)
// Brouillon de l'éditeur : { id (null = création), kind, name, sessions: [{ key, name, exercises: [{ exId, sets }] }], idx, start }
let programDraft = null;

const SWAP_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 2l3 3-3 3"/><path d="M20 5H8a5 5 0 0 0-5 5"/><path d="M7 22l-3-3 3-3"/><path d="M4 19h12a5 5 0 0 0 5-5"/></svg>';
const BACK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const PEN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const ARROW_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const DOTS_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>';
const TRASH_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
const CLOSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const SEARCH_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
const CLOUD_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18"/><path d="M12 12v8M9 17l3 3 3-3"/></svg>';
const PAUSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>';
// 1.8.95 (co-auteur : Claude) : mise en mémoire = boîte d'archive (la pause faisait croire qu'on arrêtait le chrono)
const ARCHIVE_SVG = '<svg class="archive-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V9"/><path d="M10 13h4"/></svg>';
// 1.8.114 : haltère penché à 45°, devant « Programme actif » (même dessin que l'onglet Programmes du menu)
const PROG_WEIGHT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path transform="rotate(-45 12 12)" d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>';
const INFO_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.4"/></svg>';
const GRID_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/></svg>';

function setProgramView(view) {
  programView = view;
  document.body.dataset.pview = view;
  if (typeof demMaj === 'function') demMaj();
  updateProgramHeader();
  renderProgramOverview();
  const scroller = document.getElementById('app-scroll');
  if (scroller) scroller.scrollTop = 0;
}

// 1.8.62 (co-auteur : Claude) : prénom de l'usager et premier usage du bouton +, gardés sur le téléphone seulement
const USER_NAME_KEY = 'h49_user_name';
const PLUS_SEEN_KEY = 'h49_plus_seen';
function userName() { try { return (localStorage.getItem(USER_NAME_KEY) || '').trim(); } catch (e) { return ''; } }
function setUserName(v) { try { const t = String(v || '').trim().slice(0, 30); if (t) localStorage.setItem(USER_NAME_KEY, t); else localStorage.removeItem(USER_NAME_KEY); } catch (e) {} }
function plusSeen() { try { return localStorage.getItem(PLUS_SEEN_KEY) === '1'; } catch (e) { return true; } }
// Premier lancement : ni prénom, ni programme, ni séance (un usager qui a déjà des données ne voit pas l'écran du prénom)
function isOnboarding() {
  const hist = (state && Array.isArray(state.history)) ? state.history : [];
  return !userName() && !getPrograms().length && !hist.length;
}
// 1.8.204 (co-auteur : Claude) : page de présentation avant l'écran du prénom, au premier lancement.
// Rien n'est gardé : tant que le prénom n'est pas saisi, elle revient à la réouverture.
// 1.8.240 (co-auteur : Claude) : fiches sourcées, décharge et méta-analyse ajoutées ; mêmes textes que presentation.html ;
// sous-titres raccourcis pour tenir sur un seul écran (sa demande).
let welcomeDone = false;
const WELCOME_ITEMS = [
  ['Gratuite et sans compte', 'Ni publicité, ni compte.'],
  ['Tes données restent à toi', 'Sur ton téléphone, ou dans ton Google Drive.'],
  ['L’essentiel, pensé pour un usage facile', 'Gros boutons, et tout marche sans réseau.'],
  ['Des fiches sourcées', 'Le bon geste, les erreurs à ne pas commettre.'],
  ['Une pause adaptative', 'Rien à faire, la durée s’adapte à l’exercice, basée sur les études.'],
  ['Une décharge au bon moment', 'Après 8, 12 ou 16 séances, 3 séances à −20 % pour récupérer.'],
  ['Une méta-analyse de ta progression', 'Une analyse fine de tes progrès basée sur ton âge.'],
  ['Pour tous les goûts', 'Thème, fond d’écran, silhouette au choix.'],
  ['Entre amis, sans comparaison', 'Pas de classement, des programmes à partager.']
];
function welcomePending() { return !welcomeDone && isOnboarding(); }
function welcomeHtml() {
  return `
    <section class="wel">
      <div class="wel-scroll">
        <img class="wel-icon" src="icons/bienvenue.webp" alt="">
        <h1 class="onb-title"><span class="onb-hello">Bienvenue dans</span><span class="onb-app">Mon Carnet de Salle</span></h1>
        <ul class="wel-list">${WELCOME_ITEMS.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ul>
      </div>
      <button type="button" id="wel-start" class="wel-start" data-onclick="startFromWelcome()">Commencer</button>
    </section>`;
}
// « Commencer » : écran du prénom, puis le guide d'installation sur téléphone (il ne cache pas la présentation)
function startFromWelcome() {
  welcomeDone = true;
  renderProgramOverview();
  setTimeout(() => {
    if (typeof maybeShowInstallAtStart === 'function') maybeShowInstallAtStart();
    if (typeof maybeExplainPersist === 'function') maybeExplainPersist();   // après le guide, ou seule sur ordinateur
  }, 300);
}
function onboardingInput(el) { const b = document.getElementById('onb-continue'); if (b) b.disabled = !el.value.trim(); }
function onboardingContinue(ev) {
  if (ev) ev.preventDefault();
  const el = document.getElementById('onb-name');
  if (!el || !el.value.trim()) return;
  setUserName(el.value);
  // 1.8.65 : nouveau départ = le + clignote de nouveau (le drapeau peut rester d'un essai précédent, ou de la version de test qui partage le stockage)
  try { localStorage.removeItem(PLUS_SEEN_KEY); } catch (e) {}
  if (!playIntroFilm()) renderProgramOverview();
}

// 1.8.72 (co-auteur : Claude) : film d'accueil entre le prénom validé et « Bonjour + prénom », une seule fois.
// Il se joue à la place du fond « Bienvenue », sous le voile habituel : l'écran du prénom montre sa première image,
// le fond « Bienvenue » est sa dernière image. « Bonjour + prénom » apparaît pendant la dernière seconde ;
// le menu, le + et le texte d'aide apparaissent à la fin. Sans le fond « Bienvenue », ou si le film ne se lance pas : « Bonjour » direct.
const INTRO_FILM = 'wallpapers/intro.mp4';
// 1.8.73 : le fond « Bienvenue » est imposé à l'écran du prénom (et à la réinitialisation des données), sinon le film ne se jouait pas
function forceWelcomeWallpaper() {
  if (getWallpaper() === 'bienvenue') return;
  try { localStorage.setItem(WALLPAPER_KEY, 'bienvenue'); } catch (e) {}
  applyWallpaper();
}
function playIntroFilm() {
  const wp = document.getElementById('app-wallpaper');
  if (!wp || getWallpaper() !== 'bienvenue' || !document.createElement('video').canPlayType) return false;
  const v = document.createElement('video');
  v.className = 'intro-video';
  v.muted = true; v.defaultMuted = true; v.playsInline = true;
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
  v.preload = 'auto'; v.src = INTRO_FILM;
  // 1.8.75 : le champ et la flèche restent jusqu'au lancement du film (sinon les haltères de la 1re image apparaissaient)
  const go = document.getElementById('onb-continue'), inp = document.getElementById('onb-name');
  if (go) go.disabled = true;
  if (inp) inp.readOnly = true;
  wp.appendChild(v);
  let greeted = false, done = false, timer = null;
  // « Bonjour + prénom » dès la première seconde du film (1.8.73)
  const greet = () => {
    if (greeted) return;
    greeted = true;
    document.body.classList.add('intro-end');
    renderProgramOverview();
  };
  // Fin : le film s'efface sur l'image haute définition (même cadrage), le texte d'aide monte du bas en fondu
  const end = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    greet();
    v.classList.add('out');
    document.body.classList.remove('intro', 'intro-end', 'onboarding');
    document.body.classList.add('intro-reveal');
    setTimeout(() => v.remove(), 400);
    setTimeout(() => document.body.classList.remove('intro-reveal'), 900);
  };
  v.addEventListener('playing', () => {
    v.classList.add('on');   // le film apparaît sous le champ (0,3 s), puis le titre, le champ et la flèche s'effacent (0,3 s)
    setTimeout(() => { if (!done) document.body.classList.add('intro'); }, 300);
  }, { once: true });
  v.addEventListener('timeupdate', () => { if (v.currentTime >= 1) greet(); });
  v.addEventListener('ended', end);
  v.addEventListener('error', end);
  timer = setTimeout(end, 9000);   // filet : le film dure 5,2 s
  const pr = v.play();
  if (pr && pr.catch) pr.catch(end);
  return true;
}

// Bouton + de l'en-tête : seulement sur l'accueil de l'onglet Programme ; il clignote tant qu'il n'a jamais été touché
// et qu'aucun programme n'existe (1.8.62)
function updateProgramHeader() {
  const add = document.getElementById('add-program-btn');
  const onb = (document.body.dataset.tab || 'programme') === 'programme' && programView === 'home' && isOnboarding();
  document.body.classList.toggle('onboarding', onb);
  if (onb) forceWelcomeWallpaper();   // 1.8.73 : l'écran du prénom a toujours le fond du film d'accueil
  if (add) {
    add.style.display = (document.body.dataset.tab || 'programme') === 'programme' && programView === 'home' && !onb && document.body.dataset.pview !== 'detail' ? 'flex' : 'none';
    add.classList.toggle('attention', !plusSeen() && !getPrograms().length);
  }
}

// ============================================================
// 2. ACCUEIL : ÉLÉMENT ACTIF ET « EN MÉMOIRE »
// ============================================================
function programTilesHtml(exercises) {
  return exercises.map(e => {
    const name = exInfo(e.exId).name;
    return `
    <div class="ex-tile">
      <div class="ex-icon-badge">${getIcon(name)}</div>
      <span>${escapeHtml(name)}</span>
    </div>`;
  }).join('');
}

// 1.8.100 : en quittant l'accueil (Ajouter, éditeur, « Avec notre aide »), la piste du bonhomme part tout de suite
function bonhommeLeave() { if (typeof bonhommeAttach === 'function') bonhommeAttach(); }

function renderProgramOverview() {
  const container = document.getElementById('program-overview');
  if (!container || !state) return;
  document.body.dataset.pview = programView;
  updateProgramHeader();
  if (programView === 'choose') { container.innerHTML = chooserHtml(); bonhommeLeave(); return; }
  if (programView === 'editor' && programDraft) { container.innerHTML = editorHtml(); bindEditor(); bonhommeLeave(); return; }
  if (programView === 'aide' && typeof aideHtml === 'function') { container.innerHTML = aideHtml(); bonhommeLeave(); return; } // 1.8.78 : questionnaire « Avec notre aide »
  programView = 'home';
  document.body.dataset.pview = 'home';
  updateProgramHeader();

  const programs = getPrograms();
  if (!programs.length) { container.innerHTML = emptyProgramsHtml(); bonhommeLeave(); return; }

  const active = getActiveProgram();
  const others = programs.filter(p => p !== active);
  // Les tuiles sont alignées vers le bas de l'écran, au-dessus de la barre de navigation (maquette)
  let html = programGreetingHtml(active) + anneeAccueilHtml() + '<div class="prog-spacer" aria-hidden="true"></div>';
  html += typeof bonhommeZoneHtml === 'function' ? bonhommeZoneHtml('') : ''; // 1.7.50 : post-it du bilan du mois, du 1er au 10 ; 1.8.97 : zone du petit bonhomme autour
  // 1.8.118 : page « détail » ; 1.8.198 : pour tout programme (actif par « + de détail », en mémoire en touchant sa tuile)
  if (programDetailOpen) {
    const shown = detailProgram();
    if (shown) {
      document.body.dataset.pview = 'detail';
      updateProgramHeader();
      container.innerHTML = programDetailHtml(shown);
      bonhommeLeave();
      return;
    }
    programDetailOpen = false;
  }
  if (active) {
    html += `<div class="prog-status"><span class="prog-dot-slot"><span class="prog-weight on">${PROG_WEIGHT_SVG}</span></span>${isLibre(active) ? 'Séance libre active' : 'Programme actif'}</div>`; // 1.7.75 : « Programme actif » ou « Séance libre active »
    html += activeTileHtml(active);
  } else {
    html += `<div class="prog-status"><span class="prog-dot-slot"><span class="prog-weight">${PROG_WEIGHT_SVG}</span></span>Aucun programme actif</div>`;
  }
  // 1.7.20 : la catégorie « En mémoire » est toujours là ; vide, elle annonce où iront les autres programmes
  // 1.8.97 : avec des programmes, toute la ligne est un bouton ; la flèche au bout déplie ou replie la liste
  if (others.length) {
    html += `<h2 class="section-label prog-mem-title${memListOpen ? '' : ' folded'}"><button type="button" class="mem-toggle" aria-expanded="${memListOpen}" aria-controls="mem-list" aria-label="En mémoire : ${others.length} programme${others.length > 1 ? 's' : ''}" data-onclick="toggleMemList()"><span class="mem-pause-ico">${ARCHIVE_SVG}</span><span class="mem-toggle-label">En mémoire<span class="mem-count"> · ${others.length}</span></span><span class="mem-chevron">${CHEVRON_SVG}</span></button></h2>`;
    html += `<div class="mem-list" id="mem-list"${memListOpen ? '' : ' hidden'}>`;
    others.forEach(p => { html += memTileHtml(p); });
    html += `</div>`;
  } else {
    html += `<h2 class="section-label prog-mem-title"><span class="mem-pause-ico">${ARCHIVE_SVG}</span>En mémoire</h2>`;
    html += `<p class="mem-empty">Tes autres programmes apparaîtront ici</p>`;
    html += `<hr class="prog-sep">`;
  }
  container.innerHTML = html;
  if (typeof bonhommeAttach === 'function') bonhommeAttach(); // 1.8.97 : petit bonhomme pixel
  // 1.8.251 : la durée de la tuile suit l'horloge commune du menu (refreshNavSeance), plus de minuterie à elle
  if (!navSeanceInterval && document.querySelector('.prog-tile .btn-start.running')) refreshNavSeance();
}

// Message d'accueil manuscrit (1.7.24, variantes en 1.7.78) : « Bonjour » ou « Bonsoir » selon l'heure, puis une phrase
// selon le contexte. La première situation qui s'applique décide ; une variante est tirée par jour (la même toute la journée).
const GREET = {
  vide: ['On commence quand tu veux !', 'Première séance en vue ?', 'Tout commence ici.'],
  aucunActif: ["Choisis ton programme, et c'est parti !", 'Un programme à activer, et on y va ?', 'Réactive un programme pour reprendre.'],
  faite: ["Belle séance aujourd'hui. Place à la récup !", "Mission accomplie pour aujourd'hui !", 'Bien joué ! Repos et protéines.', 'Séance validée. Tes muscles te remercient.'],
  retour: ["Content de te revoir ! On s'y remet ?", 'Te revoilà ! On reprend en douceur ?', 'Ça fait un moment… Prêt à repartir ?'],
  deload: ['Semaine de décharge : on récupère pour mieux repartir.', 'Semaine de décharge : charges légères, technique propre.', 'Semaine de décharge : on lève le pied, pas les bras.'],
  premiere: ['Prêt pour ta première séance ?', 'Première séance : on pose les bases !'],
  motivation: ["Prêt à te dépasser aujourd'hui ?", "Une série après l'autre.", "Aujourd'hui compte. On y va ?", 'Chaque séance te rapproche du but.',
    'La régularité fait la force.', "Un peu plus fort qu'hier ?", "Ta meilleure série t'attend.", "Pas d'excuse, juste des séries."]
};

// Date du téléphone au format AAAA-MM-JJ (1.7.78 : heure locale, plus l'heure UTC qui décalait d'un jour après minuit)
function localDateKey(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function programGreeting(active, now = new Date()) {
  const h = now.getHours();
  const hello = (h >= 5 && h < 18) ? 'Bonjour' : 'Bonsoir';
  const hist = (typeof state !== 'undefined' && state && Array.isArray(state.history)) ? state.history : [];
  const today = localDateKey(now);
  const last = hist.length ? hist.map(x => x.date || '').sort().pop() : null;
  const daysSince = last ? Math.round((Date.UTC(...today.split('-').map((v, i) => i === 1 ? v - 1 : +v)) - Date.UTC(...last.split('-').map((v, i) => i === 1 ? v - 1 : +v))) / 86400000) : null;
  const day = Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  const pick = list => list[day % list.length];
  let line;
  const progs = (typeof getPrograms === 'function') ? getPrograms() : [];
  let kind;
  if (!progs.length) { kind = 'vide'; line = pick(GREET.vide); } // 1.8.62 : rien encore créé
  else if (!active) { kind = 'aucunActif'; line = pick(GREET.aucunActif); }
  else if (last === today) { kind = 'faite'; line = pick(GREET.faite); }
  else if (daysSince !== null && daysSince >= 10) { kind = 'retour'; line = pick(GREET.retour); }
  else if (!isLibre(active) && typeof checkDeloadStatus === 'function' && checkDeloadStatus()) { kind = 'deload'; line = pick(GREET.deload); }
  else if (!hist.length) { kind = 'premiere'; line = pick(GREET.premiere); }
  else { kind = 'motivation'; line = pick(GREET.motivation); }
  programGreetKind = kind;
  const nom = (typeof userName === 'function') ? userName() : '';
  return { hello: nom ? `${hello} ${nom}` : hello, line };
}

function programGreetingHtml(active) {
  const g = programGreeting(active);
  // 1.8.62 : prénom long (plus de 16 caractères avec « Bonjour ») : le prénom passe sous « Bonjour »
  const nom = (typeof userName === 'function') ? userName() : '';
  const hello = nom && g.hello.length > 16
    ? `<span class="prog-greet-hello">${escapeHtml(g.hello.slice(0, g.hello.length - nom.length - 1))}</span><span class="prog-greet-hello prog-greet-name">${escapeHtml(nom)},</span>`
    : `<span class="prog-greet-hello">${escapeHtml(g.hello)},</span>`;
  return `<p class="prog-greet">${hello}<span class="prog-greet-line">${escapeHtml(g.line)}</span></p>`;
}

function emptyProgramsHtml() {
  // 1.8.136 (co-auteur : Claude) : le + du texte est un vrai bouton, comme celui d'en haut à droite (openProgramChooser)
  // 1.8.62 : premier lancement = écran du prénom ; ensuite « Bonjour + prénom », phrase manuscrite, texte d'aide en bas
  if (welcomePending()) return welcomeHtml();
  if (isOnboarding()) return `
    <form class="onb" data-onsubmit="onboardingContinue(event)">
      <h1 class="onb-title"><span class="onb-hello">${getLang() === 'en' ? 'Hello,' : 'Bonjour,'}</span><span class="onb-app">Faisons connaissance</span></h1>
      <div class="onb-row">
        <label class="ed-field onb-field"><input id="onb-name" type="text" autocomplete="given-name" maxlength="30" placeholder="Quel est ton nom ?" aria-label="Quel est ton nom ?" data-oninput="onboardingInput(this)"><span class="ed-pen">${PEN_SVG}</span></label>
        <button id="onb-continue" class="onb-go" type="submit" disabled aria-label="Continuer">${ARROW_SVG}</button>
      </div>
    </form>`;
  return `
    <div class="prog-empty">${programGreetingHtml(null)}
      <p class="prog-empty-sub">Pour créer ta première séance ou un programme complet, de toi-même ou avec notre aide, clique sur le bouton <button type="button" class="prog-empty-plus" data-onclick="openProgramChooser()" aria-label="Ajouter un programme ou une séance libre"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button> en haut à droite. Tu pourras aussi y recevoir un programme d'un ami, ou récupérer tes anciens programmes. À toi de jouer&nbsp;!</p>
    </div>`;
}

function activeTileHtml(p) {
  const def = currentSessionDef();
  const session = def ? def.session : p.sessions[0];
  const libre = isLibre(p);
  const deload = checkDeloadStatus() ? `<span class="deload-pill deload-inline">${DELOAD_SVG}Décharge −20 %</span>` : '';
  // 1.7.25 (planche validée) : pictogramme + nom du programme ; pastille de séance de même taille, nom de la séance
  // aligné sur celui du programme (déload dessous) ; trait pointillé de l'icône jusqu'à
  // « + de détail » (programme seulement) ; « + de détail » en bas à gauche, démarrer en bas à droite.
  // 1.8.121 (co-auteur : Claude) : plus de « 7 exercices · 22 séries » (déjà dans « + de détail », avec la durée estimée) ;
  // tuile plus basse (écarts de 8 px entre les lignes).
  const sum = deload ? `<div class="prog-tile-sum">${deload}</div>` : '';
  const middle = libre
    ? sum
    : `<div class="prog-tile-next">${programPillHtml(p, session.key, 'mid')}<div class="prog-tile-next-text"><span class="prog-tile-session">${escapeHtml(sessionLabel(p, session))}</span>${sum}</div></div>`;
  return `
    <div class="next-card prog-tile${libre ? ' libre' : ''}">
      ${libre ? '' : '<span class="prog-tile-line" aria-hidden="true"></span>'}
      <div class="prog-tile-top">
        ${libre ? '<span class="prog-ico libre">1×</span>' : `<span class="prog-ico">${SWAP_SVG}</span>`}
        <span class="session-name prog-tile-name">${escapeHtml(p.name)}</span>
        <button type="button" class="prog-pause-btn" aria-label="Mettre « ${escapeHtml(p.name)} » en mémoire" title="Mettre en mémoire" data-onclick="pauseActiveProgram()">${ARCHIVE_SVG}</button>
      </div>
      ${middle}
      <div class="next-card-row prog-tile-foot">
        <button type="button" class="prog-detail-btn" aria-expanded="${programDetailOpen}" data-onclick="toggleProgramDetail()">${programDetailOpen ? '- de détail' : '+ de détail'}</button>
        ${startButtonHtml(libre)}
      </div>
    </div>`;
}

// 1.8.95 : pendant une séance, le bouton vert montre sa durée et une flèche, et ramène dans la séance
function seanceInProgress() {
  if (editingOriginalId !== null) return false;
  try { return localStorage.getItem('workout_start_time') !== null; } catch (e) { return false; }
}
function seanceElapsedText() {
  let t = 0;
  try { t = parseInt(localStorage.getItem('workout_start_time'), 10) || 0; } catch (e) { /* ignoré */ }
  const sec = t ? Math.max(0, Math.floor((Date.now() - t) / 1000)) : 0;
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
}
function startButtonHtml(libre) {
  const cls = `btn-start${libre ? ' libre' : ''}`;
  // 1.8.247 (accessibilité) : le nom lu contient ce qui est écrit sur le bouton (commande vocale « C'est parti »)
  if (seanceInProgress()) return `<button type="button" class="${cls} running" aria-label="Reprendre la séance en cours, ${seanceElapsedText()}" data-onclick="startSeance()"><span class="tile-dur">${seanceElapsedText()}</span>${ARROW_SVG}</button>`;
  return `<button type="button" class="${cls}" data-onclick="startSeance()">C'est parti</button>`;
}
function tickTileTimer(t) {
  const el = document.querySelector('.prog-tile .btn-start.running .tile-dur');
  if (!el || el.textContent === t) return;
  el.textContent = t;
  el.parentElement.setAttribute('aria-label', 'Reprendre la séance en cours, ' + el.textContent);
}

// 1.8.97 : déplier / replier la liste « En mémoire »
// 1.8.118 (co-auteur : Claude) : dépliée, elle se replie d'elle-même après MEM_FOLD_MS sans toucher la liste
// (chaque toucher dans la liste relance le délai ; pas de repli sous un volet ou une fiche ouverts)
const MEM_FOLD_MS = 8000;
let memFoldTimer = null;
function toggleMemList() {
  memListOpen = !memListOpen;
  armMemFold();
  renderProgramOverview();
}
function armMemFold() {
  clearTimeout(memFoldTimer); memFoldTimer = null;
  if (memListOpen) memFoldTimer = setTimeout(foldMemList, MEM_FOLD_MS);
}
function foldMemList() {
  memFoldTimer = null;
  if (!memListOpen) return;
  if (document.querySelector('#ask-overlay.open, #sheet-overlay.open, #fiche-overlay.open')) { armMemFold(); return; }
  memListOpen = false;
  if (document.body.dataset.tab === 'programme' && programView === 'home') renderProgramOverview();
}
document.addEventListener('pointerdown', ev => {
  if (memListOpen && ev.target.closest && ev.target.closest('#mem-list')) armMemFold();
}, true);

function detailProgram() { return programDetailId ? getProgram(programDetailId) : getActiveProgram(); }
function openProgramDetail(id) {
  programDetailOpen = false;
  toggleProgramDetail(id);
}
function toggleProgramDetail(id) {
  programDetailOpen = !programDetailOpen;
  if (programDetailOpen) { programDetailId = id || null; programDetailFull = false; clearTimeout(memFoldTimer); memFoldTimer = null; }
  else armMemFold();
  renderProgramOverview();
  const scroller = document.getElementById('app-scroll');
  if (scroller) scroller.scrollTop = 0;
}

function toggleDetailSessions() {
  programDetailFull = !programDetailFull;
  renderProgramOverview();
}

// ---------- 1.8.118 (co-auteur : Claude) : page « détail » d'un programme ----------
// Même présentation que la proposition de « Avec notre aide » : nom, séances avec tous leurs exercices
// (toucher une image ouvre sa fiche) et origine du programme. 1.8.198 : exercices derrière « + de détail », plus de
// « Pourquoi ce choix ? » ; en bas, « Partager » et « Ouvrir dans l'éditeur » (seul accès à l'éditeur d'un programme enregistré).
function programOrigin(p) {
  if (p.origin === 'aide' || p.origin === 'recu' || p.origin === 'cree') return p.origin;
  if (p.receivedAt) return 'recu';
  if (p.goal) return 'aide';   // avant la 1.8.118, seul « Avec notre aide » donnait un objectif
  return 'cree';
}
function longDate(iso) {
  const d = iso ? new Date(iso) : null;
  if (!d || isNaN(d)) return '';
  return `${d.getDate()} ${HISTORY_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}
function detailExRowHtml(e, goal) {
  const info = exInfo(e.exId);
  let sub;
  if (info.cardio) sub = 'Cardio';
  else {
    const reps = goalPrescription(info, goal).reps;
    sub = `${e.sets} série${e.sets > 1 ? 's' : ''}${reps ? ` · ${reps}${info.mode === 'time' ? '' : ' reps'}` : ''}`;
  }
  return `<div class="ed-row"><span class="ex-icon-badge">${getIcon(e.exId, true)}</span><span class="ed-row-text"><span class="ed-row-name">${escapeHtml(info.name)}</span><span class="ed-row-sub">${escapeHtml(sub)}</span></span></div>`;
}
// 1.8.119 (co-auteur : Claude) : durée estimée d'une séance, avec le même calcul que « Avec notre aide » (aideExSeconds :
// ≈ 30 s d'effort + le repos de l'exercice par série, 30 s pour changer de poste) et 5 min d'échauffement ;
// cardio = durée de la dernière fois dans l'historique, sinon 10 min. Arrondie à 5 min.
function cardioSecondsGuess(e) {
  const name = exInfo(e.exId).name;
  const hist = state.history || [];
  for (let i = hist.length - 1; i >= 0; i--) {
    const ex = (hist[i].exercises || []).find(x => (x.exId && x.exId === e.exId) || canonicalExerciseName(x.name || '') === name);
    const secs = ex ? (ex.sets || []).reduce((t, st) => t + (Number(st.seconds) || 0), 0) : 0;
    if (secs > 0) return secs;
  }
  return (e.minutes || 10) * 60;
}
function sessionEstimateSeconds(s, goal) {
  return 300 + s.exercises.reduce((t, e) => {
    const info = exInfo(e.exId), sets = e.sets || info.sets || 3;
    if (info.cardio) return t + cardioSecondsGuess(e);
    if (typeof aideExSeconds === 'function') return t + aideExSeconds(e.exId, sets, goal);
    return t + sets * (30 + (goalPrescription(info, goal).rest || 90)) + 30;
  }, 0);
}
function durationEstimateText(sec) {
  const min = Math.max(5, Math.round(sec / 300) * 5);
  return min < 60 ? `≈ ${min} min` : `≈ ${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`;
}
function detailSessionStats(s) {
  const ne = s.exercises.length;
  const ns = s.exercises.reduce((t, e) => t + (exInfo(e.exId).cardio ? 0 : (e.sets || 0)), 0);
  return `${ne} exercice${ne > 1 ? 's' : ''} · ${ns} série${ns > 1 ? 's' : ''}`;
}
// Durée estimée à part, en grand, à droite de la séance (à sa demande : « en plus grand et à part »)
function detailTimeHtml(s, goal) {
  if (!s || !s.exercises.length) return '';
  return `<span class="sess-time"><small>Durée</small><b>${durationEstimateText(sessionEstimateSeconds(s, goal))}</b></span>`;
}
function programDetailHtml(p) {
  const libre = isLibre(p);
  const ico = libre ? '<span class="type-pill type-pill-libre">1×</span>' : `<span class="prog-ico dark">${SWAP_SVG}</span>`;
  const sub = libre ? `Séance libre<br>${detailSessionStats(p.sessions[0] || { exercises: [] })}`
    : `${p.sessions.length} séance${p.sessions.length > 1 ? 's' : ''} qui tournent en boucle`;
  const content = libre
    ? `<div class="aide-sessions libre"><span class="aide-line" aria-hidden="true"></span><div class="ed-list aide-sess-ex">${(p.sessions[0] ? p.sessions[0].exercises : []).map(e => detailExRowHtml(e, p.goal)).join('')}</div></div>`
    : `<div class="aide-sessions"><span class="aide-line" aria-hidden="true"></span>
      ${p.sessions.map(s => `<div class="aide-sess"><span class="type-pill type-pill-${s.key}">${s.key}</span><span class="aide-sess-t"><b>${escapeHtml(sessionLabel(p, s))}</b><span>${detailSessionStats(s)}</span></span>${detailTimeHtml(s, p.goal)}</div>
        ${programDetailFull ? `<div class="ed-list aide-sess-ex">${s.exercises.map(e => detailExRowHtml(e, p.goal)).join('')}</div>` : ''}`).join('')}
      <button type="button" class="aide-detail-btn" aria-expanded="${programDetailFull}" data-onclick="toggleDetailSessions()">${programDetailFull ? '- de détail' : '+ de détail'}</button></div>`;
  const origin = programOrigin(p);
  const made = longDate(p.createdAt), saved = longDate(p.savedAt);
  const ORIGIN_TXT = { aide: 'Créé avec notre aide', cree: 'Créé par toi', recu: 'Reçu par un lien ou un QR code' };
  const goal = typeof AIDE_GOALS !== 'undefined' && p.goal ? (AIDE_GOALS.find(g => g[0] === p.goal) || [])[1] : '';
  const lines = [`<p>${ORIGIN_TXT[origin]}${made ? ` le ${made}` : ''}${goal ? `<small>Objectif : ${escapeHtml(goal)}</small>` : ''}</p>`];
  if (p.restoredAt) lines.push(`<p>Récupéré depuis Google Drive le ${longDate(p.restoredAt)}</p>`);
  if (saved && saved !== made) lines.push(`<p>Modifié le ${saved}</p>`);
  const originHtml = `<div class="advice-item advice-info aide-why"><span class="aide-why-h">Origine</span>${lines.join('')}</div>`;
  return `<div class="ed-top"><button type="button" class="ed-back" aria-label="Retour" data-onclick="toggleProgramDetail()">${BACK_SVG}</button><span class="choose-head">${escapeHtml(p.name)}</span></div>
    <div class="ed-kind">${ico}<div><div class="ed-kind-sub ed-kind-sub-lg">${sub}</div></div>${libre ? detailTimeHtml(p.sessions[0], p.goal) : ''}</div>
    ${content}${originHtml}<div class="prog-spacer" aria-hidden="true"></div>
    <div class="aide-nav">${shareProgramButtonHtml()}<button type="button" class="btn detail-edit" data-id="${escapeHtml(p.id)}" data-onclick="editProgram(this.dataset.id)">Ouvrir dans l'éditeur</button></div>`;
}

// Déplie / replie la liste des exercices d'une séance dans « Ensuite »
function toggleProgramRow(btn) {
  const panel = btn.nextElementSibling;
  const open = btn.getAttribute('aria-expanded') === 'true';
  btn.setAttribute('aria-expanded', open ? 'false' : 'true');
  if (panel) panel.hidden = open;
}

function formatShortDate(iso) {
  const d = iso ? new Date(iso) : null;
  if (!d || isNaN(d)) return '';
  return `${d.getDate()} ${HISTORY_MONTHS_SHORT[d.getMonth()]}`;
}

// Sous-titre d'une mini-tuile : « Nouveau · 18 exercices », « En pause depuis le 12 oct. », « 3 exercices »
function memSubHtml(p) {
  const n = programExerciseCount(p);
  const count = `${n} exercice${n > 1 ? 's' : ''}`;
  if (p.status === 'new') return `<span class="mem-flag">${p.receivedAt ? 'Reçu' : 'Nouveau'}</span> · ${count}`; // 1.7.52 : programme reçu
  if (!isLibre(p) && p.pausedAt) return `<span class="mem-flag">En pause depuis le ${formatShortDate(p.pausedAt)}</span>`;
  return count;
}

function memTileHtml(p) {
  const libre = isLibre(p);
  const label = (p.status === 'paused' || (libre && p.activatedAt)) ? 'Réactiver' : 'Activer'; // 1.8.62 : séance libre déjà activée
  return `
    <div class="mem-tile${libre ? ' libre' : ''}" data-pid="${escapeHtml(p.id)}" data-onclick="openMemTile(event, this.dataset.pid)">
      <span class="mem-ico">${libre ? '1×' : SWAP_SVG}</span>
      <button type="button" class="mem-text"><span class="mem-name">${escapeHtml(p.name)}</span><span class="mem-sub">${memSubHtml(p)}</span></button>
      <button type="button" class="mem-btn" data-id="${escapeHtml(p.id)}" data-onclick="activateProgram(this.dataset.id)">${label}</button>
    </div>`;
}

// ============================================================
// 3. ACTIVATION
// ============================================================
// Activer / Réactiver : l'élément devient actif, l'ancien actif passe en pause sans confirmation.
// 1.8.116 (co-auteur : Claude) : pendant une séance, double confirmation, car la séance en cours est perdue
async function activateProgram(id) {
  const p = getProgram(id);
  if (!p) return;
  const started = seanceInProgress();
  if (started) {
    const cur = getActiveProgram();
    const of = cur && cur !== p ? ` de « ${cur.name} »` : '';
    if (!await confirmLoseSeance({ title: `Activer « ${p.name} » ?`,
      text: `Une séance${of} est en cours : elle sera perdue, avec les séries saisies et le chrono.`,
      ok: 'Activer quand même' })) return;
    if (!getProgram(id)) return;
  }
  const now = new Date().toISOString();
  getPrograms().forEach(o => {
    if (o !== p && o.status === 'active') { o.status = 'paused'; o.pausedAt = now; }
  });
  p.status = 'active';
  p.activatedAt = now;
  p.pausedAt = null;
  if (!isLibre(p)) p.nextKey = nextKeyFromHistory(p);
  syncNextType();
  saveState();
  backupToDrive({ autoReconnect: false });
  programDetailOpen = false;
  if (started) {
    resetWorkoutTimer();
    if (restTimerInterval) { clearInterval(restTimerInterval); restTimerInterval = null; }
    try { localStorage.removeItem('rest_end_time'); } catch (e) { /* ignoré */ }
    resetRestTimerUi();
  }
  clearDraft();
  initWorkoutForm();
  renderProgramOverview();
}

// 1.8.116 (co-auteur : Claude) : double confirmation avant de perdre la séance en cours
// (activer un autre programme, mettre en mémoire). 1er volet : avertissement ; 2e : confirmer la perte.
async function confirmLoseSeance({ title, text, ok }) {
  if (!await askSheet({ tone: 'warn', title, text, ok, cancel: 'Non, revenir à la séance' })) return false;
  return askSheet({ tone: 'danger', title: 'Perdre la séance en cours ?',
    text: 'Elle ne sera pas enregistrée dans ton historique. Impossible de revenir en arrière.',
    ok: 'Oui, perdre la séance', cancel: 'Non, revenir à la séance', danger: true });
}

// Pause (1.7.30) : bouton en haut à droite de la tuile active ; le programme passe « En mémoire »
// (« En pause depuis le … »), aucun programme n'est alors actif. Une séance en cours demande confirmation.
async function pauseActiveProgram() {
  const p = getActiveProgram();
  if (!p) return;
  let started = false;
  try { started = localStorage.getItem('workout_start_time') !== null; } catch (e) { /* ignoré */ }
  if (started && !await confirmLoseSeance({ title: `Mettre en mémoire « ${p.name} » ?`, // 1.8.116 : double confirmation ; 1.8.117 : « Mettre en mémoire »
    text: 'Une séance est en cours : elle sera perdue, avec les séries saisies et le chrono.', ok: 'Mettre en mémoire' })) return;
  if (getActiveProgram() !== p) return;
  p.status = 'paused';
  p.pausedAt = new Date().toISOString();
  syncNextType();
  saveState();
  backupToDrive({ autoReconnect: false });
  programDetailOpen = false;
  // 1.8.113 : la liste « En mémoire » reste comme elle était (avant, elle s'ouvrait d'elle-même)
  if (started) {
    resetWorkoutTimer();
    if (restTimerInterval) { clearInterval(restTimerInterval); restTimerInterval = null; }
    try { localStorage.removeItem('rest_end_time'); } catch (e) { /* ignoré */ }
    resetRestTimerUi();
  }
  clearDraft();
  initWorkoutForm();
  renderProgramOverview();
}

// ============================================================
// 4. CHOIX : PROGRAMME OU SÉANCE LIBRE (écran 4)
// ============================================================
function openProgramChooser() {
  try { localStorage.setItem(PLUS_SEEN_KEY, '1'); } catch (e) {} // 1.8.62 : le + ne clignote plus
  chooserFromSeance = false;
  setProgramView('choose');
}
// 1.8.76 (co-auteur : Claude) : ouvert depuis l'onglet Séance vide, la flèche retour de « Ajouter » ramène à la Séance
let chooserFromSeance = false;
function openChooserFromSeance() {
  switchTab('programme');
  openProgramChooser();
  chooserFromSeance = true;
}
function chooserBack() {
  const toSeance = chooserFromSeance;
  chooserFromSeance = false;
  setProgramView('home');
  if (toSeance) switchTab('seance');
}

// 1.8.63 (co-auteur : Claude) : « Ajouter » derrière la flèche, séance d'abord, programme ensuite, puis trois options
const RESTORE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v4l3 2"/></svg>';
const AIDE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>';
function chooserHtml() {
  return `
    <div class="ed-top"><button type="button" class="ed-back" aria-label="Retour" data-onclick="chooserBack()">${BACK_SVG}</button><span class="choose-head">Ajouter</span></div>
    <div class="prog-spacer" aria-hidden="true"></div>
    <button type="button" class="choose-card libre" data-onclick="startProgramEditor('libre')">
      <span class="choose-title">Une séance</span>
      <span class="choose-text">Tu peux suivre la même séance à chaque fois, ou créer plusieurs séances différentes à réaliser selon tes envies.</span>
      <span class="choose-foot">
        <span class="type-pill type-pill-libre">1×</span>
        <span class="btn-start libre" aria-hidden="true">${ARROW_SVG}</span>
      </span>
    </button>
    <button type="button" class="choose-card" data-onclick="startProgramEditor('program')">
      <span class="choose-title">Un programme</span>
      <span class="choose-text">Plusieurs séances spécialisées qui tournent en boucle. Lancer le programme démarre automatiquement la bonne séance.</span>
      <span class="choose-foot">
        <span class="choose-pills"><span class="prog-ico choose-ico">${SWAP_SVG}</span><span class="type-pill type-pill-A small">A</span><span class="type-pill type-pill-B small">B</span><span class="type-pill choose-more small">···</span></span>
        <span class="btn-start" aria-hidden="true">${ARROW_SVG}</span>
      </span>
    </button>
    <div class="choose-options">
      <button type="button" class="choose-recv" data-onclick="openProgramRestore()">${RESTORE_SVG}Restaurer un programme sauvegardé</button>
      ${receiveProgramButtonHtml()}
      <button type="button" class="choose-recv" data-onclick="openAide()">${AIDE_SVG}Avec notre aide</button>
    </div>`;
}

// ============================================================
// 5. ÉDITEUR (création et modification)
// ============================================================
function draftSnapshot(d) { return JSON.stringify({ n: d.name, s: d.sessions }); }

// preset (1.8.78, « Avec notre aide ») : brouillon proposé { name, goal, sessions } ; quitter l'éditeur sans enregistrer
// demande confirmation, comme pour une saisie à la main.
function startProgramEditor(kind, id, preset) {
  const p = id ? getProgram(id) : null;
  const sessions = p
    ? JSON.parse(JSON.stringify(p.sessions))
    : preset ? JSON.parse(JSON.stringify(preset.sessions))
    : (kind === 'libre' ? [{ key: '', name: '', exercises: [] }] : SESSION_KEYS.slice(0, 3).map(k => ({ key: k, name: '', exercises: [] })));
  if (p) sessions.forEach(s => { s.savedKey = s.key; }); // la lettre sous laquelle l'historique la connaît
  programDraft = { id: p ? p.id : null, kind: p ? p.kind : kind, name: p ? p.name : (preset ? preset.name : ''), sessions, idx: 0,
    goal: p ? (p.goal || null) : (preset ? preset.goal : null), fromAide: !!preset,
    aideReasons: preset && Array.isArray(preset.reasons) ? preset.reasons : null };
  if (p && !isLibre(p)) {
    const i = p.sessions.findIndex(s => s.key === p.nextKey);
    programDraft.idx = i >= 0 ? i : 0;
  }
  programDraft.start = preset ? draftSnapshot({ name: '', sessions: [] }) : draftSnapshot(programDraft);
  setProgramView('editor');
}

function editProgram(id) {
  const p = getProgram(id);
  if (p) startProgramEditor(p.kind, id);
}

function draftSession() { return programDraft.sessions[programDraft.idx] || programDraft.sessions[0]; }
function draftIsLibre() { return programDraft.kind === 'libre'; }

function exerciseSubText(e) {
  const info = exInfo(e.exId);
  if (info.cardio) {
    if (info.mode === 'time') return 'Cardio · durée';
    if (info.name === ROWER_NAME) {
      const sg = getSuggestedCardioValues(info.name, ROWER_DEFAULTS.seconds, ROWER_DEFAULTS.meters);
      return `Cardio · ${formatDurationMS(sg.seconds)} · ${Number(sg.meters).toLocaleString(uiLocale())} m`;
    }
    return info.mode === 'floors' ? 'Cardio · durée, étages' : 'Cardio · durée, distance';
  }
  const n = e.sets || info.sets || 3;
  const reps = goalPrescription(info, programDraft && programDraft.goal).reps; // 1.8.78 : répétitions de l'objectif du programme
  return `${n} série${n > 1 ? 's' : ''} · ${info.mode === 'time' ? reps : (reps || '') + ' reps'}`;
}

function editorHtml() {
  const d = programDraft;
  const libre = draftIsLibre();
  const s = draftSession();
  const isNew = !d.id;
  const nEx = s.exercises.length;
  const nSets = sessionSetCount(s);
  let html = `
    <div class="ed-top">
      <button type="button" class="ed-back" aria-label="Retour" data-onclick="programEditorBack()">${BACK_SVG}</button>
      <label class="ed-field ed-name">
        <input id="ed-name" type="text" maxlength="40" autocomplete="off" placeholder="${libre ? 'Nomme ta séance' : 'Mon programme'}" value="${escapeHtml(d.name)}" aria-label="${libre ? 'Nom de la séance libre' : 'Nom du programme'}">
        <span class="ed-pen">${PEN_SVG}</span>
      </label>
    </div>`;
  if (libre) {
    html += `
    <div class="ed-kind"><span class="type-pill type-pill-libre">1×</span><div><div class="ed-kind-title">Séance libre</div><div class="ed-kind-sub">Sans récurrence</div></div></div>`;
  } else {
    html += `
    <div class="ed-kind"><span class="prog-ico dark">${SWAP_SVG}</span><div><div class="ed-kind-title">Séances A, B…</div><div class="ed-kind-sub">Elles tournent en boucle (${SESSION_MIN} minimum)</div></div></div>
    <div class="ed-seg" role="group" aria-label="Séances du programme">
      ${d.sessions.map((x, i) => `<button type="button" class="ed-seg-btn${i === d.idx ? ' active' : ''}" aria-pressed="${i === d.idx}" aria-label="Séance ${x.key}" data-onclick="selectDraftSession(${i})">${x.key}</button>`).join('')}
      <span class="ed-seg-gap"></span>
      <button type="button" class="ed-seg-btn ed-seg-op" aria-label="Retirer la séance ${s.key}" data-onclick="removeDraftSession()" ${d.sessions.length <= SESSION_MIN ? 'disabled' : ''}>${MINUS_SVG}</button>
      <button type="button" class="ed-seg-btn ed-seg-op plus" aria-label="Ajouter une séance" data-onclick="addDraftSession()" ${d.sessions.length >= SESSION_MAX ? 'disabled' : ''}>${PLUS_SVG}</button>
    </div>
    <div class="ed-session">
      <span class="type-pill type-pill-${s.key}">${s.key}</span>
      <label class="ed-field ed-sname">
        <input id="ed-sname" type="text" maxlength="40" autocomplete="off" placeholder="Nomme la séance ${s.key}" value="${escapeHtml(s.name)}" aria-label="Nom de la séance ${s.key}">
        <span class="ed-pen">${PEN_SVG}</span>
      </label>
    </div>`;
  }
  html += nEx
    ? `<p class="ed-count">${nEx} exercice${nEx > 1 ? 's' : ''} · ${nSets} série${nSets > 1 ? 's' : ''}</p>`
    : `<p class="ed-count">Aucun exercice dans cette séance pour l'instant.</p>`;
  html += `<div class="ed-list" id="ed-list">` + s.exercises.map((e, i) => {
    const name = exInfo(e.exId).name;
    return `
      <div class="ed-row" data-i="${i}">
        <span class="ex-icon-badge">${getIcon(name, true)}</span>
        <span class="ed-row-text"><span class="ed-row-name">${escapeHtml(name)}</span><span class="ed-row-sub">${exerciseSubText(e)}</span></span>
        <button type="button" class="ed-more" aria-label="Options de ${escapeHtml(name)}" data-onclick="openExerciseMenu(${i})">${DOTS_SVG}</button>
      </div>`;
  }).join('') + `</div>`;
  html += `<button type="button" class="ed-add" data-onclick="openAddExercise()"><span class="ed-add-plus">${PLUS_SVG}</span>Ajouter un exercice</button>`;

  // 1.7.28 : le bouton apparaît dès qu'un exercice est choisi dans une séance ;
  // s'il reste des séances vides, l'appui ouvre un résumé (rien n'est enregistré).
  const anyExercise = d.sessions.some(x => x.exercises.length > 0);
  html += `<div class="ed-footer">`;
  // 1.8.198 : « Supprimer » (programme enregistré) et « Enregistrer » sur une ligne ; le partage est sur la page détail
  let actions = isNew ? '' : `<button type="button" class="ed-delete" aria-label="${libre ? 'Supprimer la séance libre' : 'Supprimer le programme'}" data-onclick="openDeleteProgram()">${TRASH_SVG}Supprimer</button>`;
  if (anyExercise) {
    // 1.8.126 (à sa demande) : « Enregistrer » partout, même au premier usage
    // (avant : « Démarrer la séance » pour la 1re séance libre, « Enregistrer le programme », « Enregistrer la séance libre »)
    const label = 'Enregistrer';
    if (isNew && !libre) html += `<p class="ed-note">Tu pourras tout modifier plus tard, dans Programme.</p>`;
    actions += `<button type="button" class="btn${libre ? ' btn-sand' : ''}" id="ed-save" data-onclick="saveProgramDraft()">${label}</button>`;
  }
  if (actions) html += `<div class="ed-actions">${actions}</div>`;
  html += `</div>`;
  return html;
}

function bindEditor() {
  const name = document.getElementById('ed-name');
  if (name) name.addEventListener('input', () => { programDraft.name = name.value; });
  const sname = document.getElementById('ed-sname');
  if (sname) sname.addEventListener('input', () => { draftSession().name = sname.value; });
}

function selectDraftSession(i) {
  programDraft.idx = i;
  renderProgramOverview();
}

function addDraftSession() {
  const d = programDraft;
  if (d.sessions.length >= SESSION_MAX) return;
  d.sessions.push({ key: SESSION_KEYS[d.sessions.length], name: '', exercises: [] });
  d.idx = d.sessions.length - 1;
  renderProgramOverview();
}

async function removeDraftSession() {
  const d = programDraft;
  if (d.sessions.length <= SESSION_MIN) return;
  const s = draftSession();
  const n = s.exercises.length;
  if (n && !await askSheet({ tone: 'danger', danger: true, title: `Retirer la séance ${s.key} ?`,
    text: `${n === 1 ? 'Son exercice sera retiré' : `Ses ${n} exercices seront retirés`} du programme.`, ok: 'Retirer la séance', cancel: 'Annuler' })) return;
  if (programDraft !== d) return;
  d.sessions.splice(d.idx, 1);
  d.sessions.forEach((x, i) => { x.key = SESSION_KEYS[i]; });
  d.idx = Math.min(d.idx, d.sessions.length - 1);
  renderProgramOverview();
}

// Bouton « Programmes » de la barre : toujours la page de départ (1.7.27).
// Depuis l'éditeur, une saisie non enregistrée demande confirmation.
// 1.8.114 (co-auteur : Claude) : l'onglet Programmes du menu ramène dans la séance en cours quand on revient
// d'un autre onglet (Progression, Historique, Réglages) ; depuis Programmes ou la séance, il ramène à l'accueil comme avant.
async function navProgramme() {
  const tab = document.body.dataset.tab;
  if (seanceInProgress() && tab !== 'programme' && tab !== 'seance') { startSeance(); return; }
  return goProgramsHome();
}

// 1.8.114 (co-auteur : Claude) : pendant une séance, l'onglet Programmes du menu montre un point vert clignotant
// et la durée de la séance à la place de « Programmes » ; à la fin ou à l'annulation, « Programmes » revient.
// 1.8.251 (co-auteur : Claude) : une seule horloge pour les trois durées (menu, bouton de la tuile, en-tête de Séance),
// calée sur la seconde de départ de la séance : avant, chacune avait sa minuterie et changeait de seconde à un autre moment.
let navSeanceInterval = null; // setTimeout de la prochaine seconde
function scheduleSeanceTick() {
  let t0 = 0;
  try { t0 = parseInt(localStorage.getItem('workout_start_time'), 10) || 0; } catch (e) { /* ignoré */ }
  const ms = t0 ? 1000 - (((Date.now() - t0) % 1000) + 1000) % 1000 : 1000;
  navSeanceInterval = setTimeout(() => { navSeanceInterval = null; refreshNavSeance(); }, ms + 20);
}
let navSeanceLive = null; // 1.8.115 : dernier état vu, pour l'écran allumé
function refreshNavSeance() {
  const btn = document.getElementById('nav-programme');
  if (!btn) return;
  const label = btn.querySelector('.nav-label'), dot = btn.querySelector('.nav-live');
  const live = seanceInProgress();
  if (live) {
    const t = seanceElapsedText();
    if (label && label.textContent !== t) label.textContent = t;
    if (dot) dot.hidden = false;
    btn.classList.add('live');
    btn.setAttribute('aria-label', `Séance en cours, ${t}`);
    tickTileTimer(t);
    const hd = document.getElementById('workout-duration-display');
    if (hd && hd.textContent !== t) hd.textContent = t;
    if (!navSeanceInterval) scheduleSeanceTick();
  } else {
    if (label && label.textContent !== 'Programmes') label.textContent = 'Programmes';
    if (dot) dot.hidden = true;
    btn.classList.remove('live');
    btn.setAttribute('aria-label', 'Programmes');
    if (navSeanceInterval) { clearTimeout(navSeanceInterval); navSeanceInterval = null; }
  }
  // 1.8.115 : écran allumé pendant la séance (js/chronos.js) ; seulement aux changements, pas à chaque seconde
  if (live !== navSeanceLive) { navSeanceLive = live; if (typeof syncWakeLock === 'function') syncWakeLock(); }
}

async function goProgramsHome() {
  if (programView === 'editor' && programDraft && draftSnapshot(programDraft) !== programDraft.start
      && !await askSheet(LEAVE_EDITOR_ASK)) return;
  if (programView !== 'home') programDraft = null;
  programView = 'home';
  programDetailOpen = false;
  switchTab('programme');
}

async function programEditorBack() {
  if (programDraft && draftSnapshot(programDraft) !== programDraft.start
      && !await askSheet(LEAVE_EDITOR_ASK)) return;
  const wasNew = programDraft && !programDraft.id;
  const fromAide = programDraft && programDraft.fromAide;
  programDraft = null;
  setProgramView(fromAide ? 'aide' : wasNew ? 'choose' : 'home'); // 1.8.78 : retour sur la proposition d'« Avec notre aide »
}

// Résumé quand des séances sont encore vides à l'enregistrement (1.7.28)
function openMissingSessions() {
  const d = programDraft;
  if (!d) return;
  const empty = d.sessions.filter(x => !x.exercises.length);
  if (!empty.length) return;
  const n = empty.length;
  const text = n === 1
    ? `La séance ${empty[0].key} n'a encore aucun exercice. Ajoutes-en au moins un pour enregistrer le programme.`
    : `${n} séances n'ont encore aucun exercice. Ajoutes-en au moins un dans chacune pour enregistrer le programme.`;
  const rows = d.sessions.map(x => {
    const ne = x.exercises.length;
    const ns = x.exercises.reduce((t, e) => t + (Number(e.sets) || exInfo(e.exId).sets || 3), 0);
    const name = (x.name || '').trim() || `Séance ${x.key}`;
    return `<li class="miss-row${ne ? '' : ' empty'}">
      <span class="type-pill type-pill-${x.key}">${x.key}</span>
      <span class="miss-text"><span class="miss-name">${escapeHtml(name)}</span><span class="miss-sub">${ne ? `${ne} exercice${ne > 1 ? 's' : ''} · ${ns} série${ns > 1 ? 's' : ''}` : 'Aucun exercice'}</span></span>
      ${ne ? `<svg class="miss-ok" viewBox="0 0 24 24" role="img" aria-label="complète"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>` : `<span class="miss-todo">À compléter</span>`}
    </li>`;
  }).join('');
  openSheet(`
    <h2 class="sheet-title center">Presque prêt</h2>
    <p class="sheet-text center">${text}</p>
    <ul class="miss-list">${rows}</ul>
    <button type="button" class="btn" id="miss-go" data-onclick="completeMissingSession()">Compléter la séance ${empty[0].key}</button>
    <button type="button" class="btn btn-secondary" data-onclick="closeSheet()">Fermer</button>`);
}

function completeMissingSession() {
  const d = programDraft;
  closeSheet();
  if (!d) return;
  const i = d.sessions.findIndex(x => !x.exercises.length);
  if (i >= 0) selectDraftSession(i);
}

function saveProgramDraft() {
  const d = programDraft;
  if (!d || !d.sessions.some(x => x.exercises.length > 0)) return;
  if (!d.sessions.every(x => x.exercises.length > 0)) { openMissingSessions(); return; }
  const libre = d.kind === 'libre';
  const name = (d.name || '').replace(/[<>]/g, '').trim() || (libre ? 'Séance libre' : 'Mon programme');
  const now = new Date().toISOString();
  const sessions = d.sessions.map((s, i) => ({
    key: libre ? '' : SESSION_KEYS[i],
    name: libre ? name : (s.name || '').replace(/[<>]/g, '').trim(),
    exercises: s.exercises.map(e => ({ exId: e.exId, sets: e.sets || exInfo(e.exId).sets || 3 }))
  }));
  if (!Array.isArray(state.programs)) state.programs = [];
  if (d.id) {
    const p = getProgram(d.id);
    if (!p) return;
    p.name = name;
    p.sessions = sessions;
    p.savedAt = now;
    if (!libre && !sessions.some(s => s.key === p.nextKey)) p.nextKey = sessions[0].key;
  } else {
    const active = getActiveProgram();
    const p = {
      id: newProgramId(), name, kind: libre ? 'libre' : 'program', status: active ? 'new' : 'active',
      createdAt: now, activatedAt: active ? null : now, pausedAt: null, savedAt: now,
      nextKey: libre ? '' : 'A', sessions
    };
    if (PROGRAM_GOALS.includes(d.goal)) p.goal = d.goal; // 1.8.78 : objectif choisi dans « Avec notre aide »
    p.origin = d.fromAide ? 'aide' : 'cree'; // 1.8.118 : origine montrée dans le détail du programme
    if (d.fromAide && Array.isArray(d.aideReasons)) p.aideReasons = d.aideReasons;
    state.programs.push(p);
    // 1.8.126 : la première séance libre n'est plus lancée d'office ; on revient à l'accueil, comme pour un programme
  }
  normalizePrograms();
  saveState();
  backupToDrive({ autoReconnect: false }); // la sauvegarde complète Drive contient désormais ce programme (sans quitter l'application)
  programDraft = null;
  programDetailOpen = false;
  clearDraft();
  initWorkoutForm();
  setProgramView('home');
}

// --- Menu d'un exercice (⋮) : monter, descendre, retirer ---
// 1.7.16 : plus de poignée de glisser-déposer ; le menu reste ouvert après « Monter » / « Descendre »
// (l'exercice peut être déplacé de plusieurs crans d'affilée), « Fermer » le referme.
// Menu ⋮ : les actions courantes en icônes rondes, les actions rouges en grandes tuiles, « Fermer » en bas
const menuSvg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const MENU_ICONS = {
  up: menuSvg('<path d="M12 19V5M5 12l7-7 7 7"/>'),
  down: menuSvg('<path d="M12 5v14M19 12l-7 7-7-7"/>'),
  edit: menuSvg('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>'),
  swap: menuSvg('<path d="M17 3l4 4-4 4M3 7h18M7 21l-4-4 4-4M21 17H3"/>'),
  out: menuSvg('<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>'),
  trash: menuSvg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>')
};
function exerciseMenuHtml(i) {
  const s = draftSession();
  const e = s.exercises[i];
  const info = exInfo(e.exId), name = info.name;
  // 31 déc. : un petit titre sous chaque icône ronde (le libellé long reste celui lu par les lecteurs d'écran)
  const round = (icon, label, titre, onclick, extra = '') => `<button type="button" class="ex-act" ${extra} aria-label="${label}" data-onclick="${onclick}"><span class="ex-act-rond">${MENU_ICONS[icon]}</span><span class="ex-act-titre">${titre}</span></button>`;
  const tile = (icon, label, onclick) => `<button type="button" class="ex-tile" data-onclick="${onclick}">${MENU_ICONS[icon]}<span>${label}</span></button>`;
  const acts = [
    round('up', 'Monter', 'Monter', `moveDraftExercise(${i}, -1)`, `id="ed-move-up" ${i === 0 ? 'disabled' : ''}`),
    round('down', 'Descendre', 'Descendre', `moveDraftExercise(${i}, 1)`, `id="ed-move-down" ${i === s.exercises.length - 1 ? 'disabled' : ''}`),
    canEditCustom(info) ? round('edit', 'Modifier l’exercice', 'Modifier', `openCustomEditor(${e.exId})`) : '',
    info.id && editingOriginalId === null && menuScope() && sessionsWith(name, menuScope()) ? round('swap', 'Réattribuer les séances', 'Réattribuer', `startReassign(${info.id})`) : ''
  ].filter(Boolean);
  return `
    <h2 class="sheet-title small">${escapeHtml(name)}</h2>
    <div class="ex-acts${acts.length > 3 ? '' : ' few'}">${acts.join('')}</div>
    <div class="ex-tiles">${tile('out', 'Retirer de la séance', `removeDraftExercise(${i})`)}${canEditCustom(info) ? tile('trash', 'Supprimer l’exercice', `startDelete(${info.id})`) : ''}</div>
    <button type="button" class="btn" data-onclick="closeSheet()">Fermer</button>`;
}

function openExerciseMenu(i) {
  if (!draftSession().exercises[i]) return;
  openSheet(exerciseMenuHtml(i));
}

function moveDraftExercise(i, dir) {
  const list = draftSession().exercises;
  const j = i + dir;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  renderProgramOverview();
  openSheet(exerciseMenuHtml(j), { update: true }); // le menu reste ouvert, sur l'exercice à sa nouvelle place
}

function removeDraftExercise(i) {
  draftSession().exercises.splice(i, 1);
  closeSheet();
  renderProgramOverview();
}

// ============================================================
// 6. AJOUTER UN EXERCICE (écrans 7, 8, 10, 18)
// ============================================================
let addSheet = null; // { filter, query, selected: Set(exId), day } ; day : séance du jour ({ swap }), js/seance_jour.js

// Séance qui reçoit les exercices : celle de l'éditeur, ou celle du jour
function addTarget() { return addSheet && addSheet.day ? workoutDef : draftSession(); }

function openAddExercise(day = null) {
  persoForm = null;
  addSheet = { filter: 'Tous', query: '', selected: new Set(), day };
  openSheet(addSheetHtml(), { tall: true, onClose: () => { addSheet = null; } });
  bindAddSheet();
}

function addSheetHtml() {
  const day = addSheet.day;
  const title = day && day.swap !== null ? `Remplacer « ${escapeHtml(exLabel(workoutDef.exercises[day.swap].name))} »`
    : day || draftIsLibre() ? 'Ajouter à la séance' : `Ajouter à la séance ${draftSession().key}`;
  return `
    <div class="sheet-head">
      <h2 class="sheet-title">${title}</h2>
    </div>
    <label class="add-search">${SEARCH_SVG}<input id="add-search" type="search" placeholder="Rechercher un exercice" autocomplete="off" aria-label="Rechercher un exercice"></label>
    <div class="add-chips" role="group" aria-label="Filtrer les exercices">${EXERCISE_FILTERS.map(f => `<button type="button" class="filter-btn${f === 'Tous' ? ' active' : ''}" data-f="${f}" aria-pressed="${f === 'Tous'}">${f}</button>`).join('')}</div>
    <div class="add-list" id="add-list">${addListHtml()}</div>
    <div class="sheet-actions" id="add-actions">${addActionsHtml()}</div>`;
}

function normalizeSearch(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

function addMetaText(e) {
  if (e.cardio) {
    const u = CARDIO_UNITS[e.unit];
    if (e.mode === 'time') return e.custom ? 'Cardio · Durée · Perso' : 'Cardio · Durée';
    return `Cardio · Durée, ${e.mode === 'floors' ? 'étages' : 'distance'}${u ? ' · ' + u.suffix : ''}${e.custom ? ' · Perso' : ''}`;
  }
  return e.custom ? `${e.group} · Perso` : e.group;
}

function addListHtml() {
  const inSession = new Set(addTarget().exercises.map(e => e.exId));
  const swap = !!addSheet.day && addSheet.day.swap !== null;
  const q = normalizeSearch(addSheet.query);
  const items = CATALOGUE.filter(e => !e.hidden && matchesExerciseFilter(e, addSheet.filter) && (!q || exerciseMatch(e, q).score));
  if (q) items.sort((a, b) => exerciseMatch(b, q).score - exerciseMatch(a, q).score); // le plus proche en tête
  updateTranslationPop(items);
  if (!items.length) {
    // 1.8.132 : un exercice introuvable peut être demandé (js/retours.js)
    const asked = String(addSheet.query || '').trim().slice(0, 60);
    return `<p class="add-empty">Aucun exercice trouvé.</p>${createButtonHtml(addSheet.query)}${asked && typeof openFeedback === 'function'
      ? `<button type="button" class="btn btn-secondary fb-ask" data-ask="${escapeHtml(asked)}" data-onclick="askMissingExercise(this)">Demander « ${escapeHtml(asked)} »</button>` : ''}`;
  }
  return items.map(e => {
    const already = inSession.has(e.id); // 1.7.59 : reste choisissable (un exercice peut revenir plusieurs fois)
    const on = addSheet.selected.has(e.id);
    return `
      <button type="button" class="add-item${already ? ' already' : ''}${on ? ' on' : ''}" data-id="${e.id}" aria-pressed="${on}">
        <span class="ex-icon-badge">${getIcon(e.name, true)}</span>
        <span class="add-text"><span class="add-name">${escapeHtml(exLabel(e.id))}</span><span class="add-meta">${already ? (swap ? 'Déjà dans la séance' : 'Déjà dans la séance · ajouter encore') : addMetaText(e)}</span></span>
        <span class="add-check">${on ? CHECK_SVG : PLUS_SVG}</span>
      </button>`;
  }).join('');
}

function addActionsHtml() {
  const n = addSheet ? addSheet.selected.size : 0;
  const swap = !!addSheet && !!addSheet.day && addSheet.day.swap !== null;
  return (n ? `<button type="button" class="btn" data-onclick="confirmAddExercise()">${swap ? "Remplacer l'exercice" : n === 1 ? 'Ajouter l’exercice' : `Ajouter les ${n} exercices`}</button>` : '')
    + `<button type="button" class="btn btn-danger" data-onclick="cancelAddExercise()">Annuler</button>`;   // 1.8.140 : rouge
}

function refreshAddSheet() {
  const list = document.getElementById('add-list');
  if (list) list.innerHTML = addListHtml();
  const actions = document.getElementById('add-actions');
  if (actions) actions.innerHTML = addActionsHtml();
}

function bindAddSheet() {
  const search = document.getElementById('add-search');
  if (search) search.addEventListener('input', () => { addSheet.query = search.value; refreshAddSheet(); });
  document.querySelectorAll('.add-chips .filter-btn').forEach(b => b.addEventListener('click', () => {
    addSheet.filter = b.dataset.f;
    document.querySelectorAll('.add-chips .filter-btn').forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); });
    refreshAddSheet();
  }));
  const list = document.getElementById('add-list');
  if (list) list.addEventListener('click', ev => {
    const item = ev.target.closest('.add-item');
    if (!item || item.disabled) return;
    const id = +item.dataset.id;
    if (addSheet.selected.has(id)) addSheet.selected.delete(id); else pickAddExercise(id);
    refreshAddSheet();
  });
}

function pickAddExercise(id) {
  if (addSheet.day && addSheet.day.swap !== null) addSheet.selected.clear(); // un seul remplaçant
  addSheet.selected.add(id);
}

function confirmAddExercise() {
  if (!addSheet || !addSheet.selected.size) return;
  if (addSheet.day) { confirmDayPicker(); return; }
  const s = draftSession();
  // Ajoutés dans l'ordre où ils ont été cochés (réordonnables ensuite par la poignée ou le menu ⋮)
  Array.from(addSheet.selected).forEach(id => {
    const e = exInfo(id);
    s.exercises.push({ exId: e.id, sets: e.cardio ? 1 : (e.sets || 3) });
  });
  closeSheet();
  renderProgramOverview();
}

async function cancelAddExercise() {
  const n = addSheet && !(addSheet.day && addSheet.day.swap !== null) ? addSheet.selected.size : 0;
  if (n && !await askSheet({ tone: 'warn', danger: true, title: 'Abandonner la sélection ?',
    text: n === 1 ? "L'exercice coché ne sera pas ajouté à la séance." : `Les ${n} exercices cochés ne seront pas ajoutés à la séance.`,
    ok: 'Abandonner', cancel: 'Continuer la sélection' })) return;
  closeSheet();
}

// ============================================================
// 7. SUPPRIMER (écrans 19 et 21)
// ============================================================
function openDeleteProgram() {
  const d = programDraft;
  if (!d || !d.id) return;
  const p = getProgram(d.id);
  if (!p) return;
  const libre = isLibre(p);
  const keys = p.sessions.map(s => s.key);
  const text = libre
    ? 'La séance libre sera supprimée. Les séances déjà faites restent dans l’historique et les graphiques.'
    : `Les ${keys.length} séances ${keys.slice(0, -1).join(', ')} et ${keys[keys.length - 1]} seront supprimées. Les séances déjà faites restent dans l’historique et les graphiques.`;
  openSheet(`
    <div class="sheet-icon danger">${TRASH_SVG}</div>
    <h2 class="sheet-title center">Supprimer « ${escapeHtml(p.name)} » ?</h2>
    <p class="sheet-text center">${text}</p>
    <button type="button" class="btn btn-delete" data-id="${escapeHtml(p.id)}" data-onclick="deleteProgram(this.dataset.id)">${libre ? 'Supprimer la séance libre' : 'Supprimer le programme'}</button>
    <button type="button" class="btn btn-secondary" data-onclick="closeSheet()">Annuler</button>`);
}

// L'historique et les graphiques ne sont jamais touchés : les séances gardent le nom recopié du programme
function deleteProgram(id) {
  state.programs = getPrograms().filter(p => p.id !== id);
  normalizePrograms();
  saveState();
  backupToDrive({ autoReconnect: false });
  closeSheet();
  programDraft = null;
  programDetailOpen = false;
  clearDraft();
  initWorkoutForm();
  setProgramView('home');
}

// ============================================================
// 8. RESTAURER DES PROGRAMMES DEPUIS GOOGLE DRIVE (écrans 2 et 3)
// ============================================================
// Lit la sauvegarde complète la plus récente du Drive et propose ses programmes et séances libres à cocher.
// Les éléments cochés arrivent en pause ; un élément déjà présent (même identifiant) n'est pas dupliqué ;
// l'historique n'est pas concerné.
const PROGRAM_RESTORE_PENDING_KEY = 'h49_program_restore_pending';
let restoreCandidates = [];
let restoreSelected = new Set();

function openProgramRestore() {
  if (typeof loadGoogleIdentity === 'function') loadGoogleIdentity(); // 1.7.65 : connexion Drive possible depuis ce volet
  if (!getDriveToken()) {
    openSheet(`
      <div class="sheet-icon">${CLOUD_SVG}</div>
      <h2 class="sheet-title center">Restaurer un programme</h2>
      <p class="sheet-text center">Connecte ton compte Google pour retrouver tes programmes sauvegardés.</p>
      <button type="button" class="btn" data-onclick="connectDriveForRestore()">Se connecter à Google Drive</button>
      <button type="button" class="btn btn-secondary" data-onclick="closeSheet()">Annuler</button>`);
    return;
  }
  loadProgramRestoreList();
}

function connectDriveForRestore() {
  try { localStorage.setItem(PROGRAM_RESTORE_PENDING_KEY, '1'); } catch (e) { /* ignoré */ }
  closeSheet();
  connectGoogleDrive();
}

// Appelée quand l'accès Drive vient d'être obtenu : reprend la restauration demandée avant la connexion
function resumeProgramRestoreIfPending() {
  let pending = false;
  try { pending = localStorage.getItem(PROGRAM_RESTORE_PENDING_KEY) === '1'; localStorage.removeItem(PROGRAM_RESTORE_PENDING_KEY); } catch (e) { /* ignoré */ }
  if (!pending || !getDriveToken()) return false;
  switchTab('programme');
  loadProgramRestoreList();
  return true;
}

async function loadProgramRestoreList() {
  const token = getDriveToken();
  if (!token) return;
  openSheet(`<h2 class="sheet-title">Restaurer un programme</h2><p class="sheet-text">Recherche de tes programmes sur Google Drive…</p><button type="button" class="btn" data-onclick="closeSheet()">Fermer</button>`);
  try {
    const folderId = await ensureDriveFolder(token.access_token);
    const files = await listDriveBackups(token.access_token, folderId);
    if (!files.length) throw new Error('aucune sauvegarde');
    const dl = await downloadDriveBackup(token.access_token, files[0].id);
    if (!dl.ok || !dl.data) throw new Error('sauvegarde illisible');
    const data = migrateState(sanitizeImported(dl.data)).state;
    restoreCandidates = (data.programs || []).filter(p => p && p.id && Array.isArray(p.sessions) && p.sessions.length);
    restoreSelected = new Set();
    if (!restoreCandidates.length) {
      openSheet(`<h2 class="sheet-title">Restaurer un programme</h2><p class="sheet-text">La dernière sauvegarde de ton Drive ne contient aucun programme.</p><button type="button" class="btn" data-onclick="closeSheet()">Fermer</button>`);
      return;
    }
    renderProgramRestoreList();
  } catch (e) {
    openSheet(`<h2 class="sheet-title">Restaurer un programme</h2><p class="sheet-text">Aucun programme trouvé sur ton Drive (${escapeHtml(e && e.message ? e.message : 'erreur réseau')}).</p><button type="button" class="btn" data-onclick="closeSheet()">Fermer</button>`);
  }
}

function renderProgramRestoreList() {
  const n = restoreSelected.size;
  const rows = restoreCandidates.map((p, i) => {
    const libre = isLibre(p);
    const on = restoreSelected.has(i);
    const meta = libre ? 'Séance libre' : `${p.sessions.length} séances`;
    const when = p.savedAt ? new Date(p.savedAt) : null;
    const whenText = when && !isNaN(when) ? `Enregistré le ${when.getDate()} ${HISTORY_MONTHS_SHORT[when.getMonth()]} · ${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}` : '';
    const present = !!getProgram(p.id);
    return `
      <button type="button" class="restore-item${on ? ' on' : ''}${libre ? ' libre' : ''}" ${present ? 'disabled' : ''} aria-pressed="${on}" data-onclick="toggleRestoreItem(${i})">
        <span class="mem-ico">${libre ? '1×' : SWAP_SVG}</span>
        <span class="restore-text"><span class="restore-name"><b>${escapeHtml(p.name)}</b> · ${meta}</span><span class="restore-when">${present ? 'Déjà sur cet appareil' : whenText}</span></span>
        <span class="restore-box">${on ? CHECK_SVG : ''}</span>
      </button>`;
  }).join('');
  openSheet(`
    <h2 class="sheet-title">Restaurer un programme</h2>
    <p class="sheet-text">Coche les programmes à reprendre. Ils arriveront en pause, à toi de réactiver celui de ton choix. Ton historique de séances n'est pas concerné.</p>
    <div class="restore-list">${rows}</div>
    ${n ? `<button type="button" class="btn" data-onclick="restoreSelectedPrograms()">${n > 1 ? `Restaurer les ${n} programmes` : 'Restaurer le programme'}</button>` : ''}
    <button type="button" class="btn btn-secondary" data-onclick="closeSheet()">Annuler</button>`, { tall: true });
}

function toggleRestoreItem(i) {
  if (restoreSelected.has(i)) restoreSelected.delete(i); else restoreSelected.add(i);
  renderProgramRestoreList();
}

function restoreSelectedPrograms() {
  if (!Array.isArray(state.programs)) state.programs = [];
  const now = new Date().toISOString();
  restoreCandidates.forEach((p, i) => {
    if (!restoreSelected.has(i) || getProgram(p.id)) return;
    const copy = JSON.parse(JSON.stringify(p));
    copy.status = 'paused';
    copy.pausedAt = now;
    copy.restoredAt = now; // 1.8.118 : « Récupéré depuis Google Drive » dans le détail du programme
    state.programs.push(copy);
  });
  normalizePrograms();
  saveState();
  closeSheet();
  setProgramView('home');
}

// Même assainissement que l'import (security.js) : aucun « < » ni « > » dans les chaînes
function sanitizeImported(value) {
  if (typeof value === 'string') return value.replace(/[<>]/g, '');
  if (Array.isArray(value)) return value.map(sanitizeImported);
  if (value && typeof value === 'object') {
    const clean = {};
    Object.keys(value).forEach(k => { clean[k] = sanitizeImported(value[k]); });
    return clean;
  }
  return value;
}

// ============================================================
// 9. FEUILLES DU BAS
// ============================================================
// Feuille du bas (un seul à la fois) : contenu HTML libre ; touche sur le fond = fermer
let sheetOnClose = null;
function openSheet(html, opts = {}) {
  if (typeof dismissBackupReminder === 'function') dismissBackupReminder(); // 1.8.193 : le rappel de sauvegarde ne cache pas un volet
  let overlay = document.getElementById('sheet-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'sheet-overlay';
    overlay.className = 'sheet-overlay';
    overlay.addEventListener('click', ev => { if (ev.target === overlay) { if (persoForm) backToAddSheet(); else if (addSheet) cancelAddExercise(); else closeSheet(); } });
    document.body.appendChild(overlay);
  }
  if (opts.onClose) sheetOnClose = opts.onClose;
  // update : la feuille déjà ouverte est mise à jour sur place (pas de nouvelle animation, défilement conservé)
  const current = overlay.classList.contains('open') ? overlay.querySelector('.sheet') : null;
  if (opts.update && current) {
    const scroller = current.querySelector('.backup-scroll');
    const top = scroller ? scroller.scrollTop : 0;
    current.innerHTML = html; // 1.7.87 : plus de barre grise (aucun volet ne se ferme en glissant)
    nameDialog(current, opts.label);
    const again = current.querySelector('.backup-scroll');
    if (again) again.scrollTop = top;
    return;
  }
  overlay.innerHTML = `<div class="sheet${opts.tall ? ' tall' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  nameDialog(overlay.querySelector('.sheet'), opts.label);
  overlay.classList.add('open');
}
// 1.8.247 (accessibilité) : un volet porte le nom de son titre, lu par les lecteurs d'écran à l'ouverture
// (« Ajouter à la séance A », « Inviter quelqu'un »…) ; label = nom à donner quand le volet n'a pas de titre.
let dialogNameSeq = 0;
function nameDialog(box, label) {
  if (!box) return;
  box.removeAttribute('aria-labelledby'); box.removeAttribute('aria-label');
  const h = box.querySelector('h1, h2, h3, h4, .sheet-title');
  if (h && h.textContent.trim()) {
    if (!h.id) h.id = 'dialog-title-' + (++dialogNameSeq);
    box.setAttribute('aria-labelledby', h.id);
  } else if (label) box.setAttribute('aria-label', label);
}

// ============================================================
// FENÊTRES DE CONFIRMATION ET MESSAGES (1.7.29)
// Remplacent confirm() et alert() : même volet du bas que « Supprimer le programme ».
// Une couche à part (#ask-overlay), au-dessus des autres volets et fenêtres.
// askSheet(...) renvoie une promesse : true = bouton principal, false = renoncer (bouton gris, fond, Échap).
// ============================================================
const WARN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.5v.5"/></svg>';
let askResolve = null;
let askCancelValue = false;
function askSheet({ tone = 'warn', title = '', text = '', ok = 'OK', cancel = null, danger = false, cancelValue = false, list = null, note = '', steps = null, icon = null, okSecondary = false, html = '' } = {}) {
  // 1.8.133 : html = bloc écrit par l'app (jamais par l'usager) sous le texte, ex. l'icône de l'app
  // 1.8.131 : steps = étapes numérotées en HTML (écrites par l'app, jamais par l'usager), icon = dessin à la place de celui du ton,
  // okSecondary = bouton principal gris (seul bouton d'un guide : « Continuer sans installer »)
  // 1.8.125 : list = liste à puces sous le texte (nouveautés d'une version, défile si elle est longue) ; note = petit texte sous les boutons
  // 1.7.96 : cancelValue distingue le second bouton d'une fermeture (fond, Échap), qui rend toujours false
  if (typeof dismissBackupReminder === 'function') dismissBackupReminder(); // 1.8.193 : le rappel de sauvegarde ne cache pas un volet
  // Point d'accroche des tests automatiques (jamais défini dans l'application)
  if (typeof window.__askHook === 'function') { const r = window.__askHook({ tone, title, text, ok, cancel, danger }); return Promise.resolve(r === 'cancel' ? cancelValue : !!r); }
  if (askResolve) finishAsk(false);
  let overlay = document.getElementById('ask-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'ask-overlay';
    overlay.className = 'sheet-overlay ask-overlay';
    overlay.addEventListener('click', ev => {
      if (ev.target === overlay) return finishAsk(false);
      const b = ev.target.closest('[data-ask]');
      if (b) finishAsk(b.dataset.ask === 'ok' ? true : askCancelValue);
    });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && askResolve) finishAsk(false); });
    document.body.appendChild(overlay);
  }
  const iconSvg = icon || { warn: WARN_SVG, danger: TRASH_SVG, cloud: CLOUD_SVG, info: INFO_SVG }[tone] || WARN_SVG;
  const paras = String(text || '').split(/\n\s*\n/).filter(Boolean).map(t => `<p class="sheet-text center">${escapeHtml(t.trim()).replace(/\n/g, '<br>')}</p>`).join('');
  overlay.innerHTML = `<div class="sheet ask-sheet" role="alertdialog" aria-modal="true" aria-labelledby="ask-title">
    <div class="sheet-icon ${tone}">${iconSvg}</div>
    <h2 class="sheet-title center" id="ask-title">${escapeHtml(title)}</h2>
    ${paras}
    ${list && list.length ? `<ul class="exf-list news-list">${list.map(t => `<li>${escapeHtml(t)}</li>`).join('')}</ul>` : ''}
    ${html || ''}
    ${steps && steps.length ? `<ol class="exf-list news-list inst-steps">${steps.map(t => `<li>${t}</li>`).join('')}</ol>` : ''}
    <button type="button" class="btn${danger ? ' btn-delete' : ''}${okSecondary ? ' btn-secondary' : ''}" id="ask-ok" data-ask="ok">${escapeHtml(ok)}</button>
    ${cancel ? `<button type="button" class="btn btn-secondary" id="ask-cancel" data-ask="cancel">${escapeHtml(cancel)}</button>` : ''}
    ${note ? `<p class="sheet-text center small">${escapeHtml(note)}</p>` : ''}
  </div>`;
  askCancelValue = cancelValue;
  overlay.classList.add('open');
  const focus = overlay.querySelector(cancel ? '#ask-cancel' : '#ask-ok');
  if (focus) focus.focus({ preventScroll: true });
  return new Promise(res => { askResolve = res; });
}

function finishAsk(value) {
  const overlay = document.getElementById('ask-overlay');
  if (overlay) { overlay.classList.remove('open'); overlay.innerHTML = ''; }
  const res = askResolve;
  askResolve = null;
  if (res) res(value);
}

// Message d'information (un seul bouton OK)
function appAlert(title, text = '', tone = 'info') {
  return askSheet({ tone, title, text, ok: 'OK' });
}

const LEAVE_EDITOR_ASK = { tone: 'warn', danger: true, title: 'Revenir en arrière ?', text: 'Revenir en arrière annulera la saisie. Continuer ?', ok: 'Revenir en arrière', cancel: 'Rester sur le programme' };

function closeSheet() {
  const overlay = document.getElementById('sheet-overlay');
  if (overlay) { overlay.classList.remove('open'); overlay.innerHTML = ''; }
  const cb = sheetOnClose;
  sheetOnClose = null;
  if (cb) cb();
}

// 1.8.211 : tuile « En mémoire » : ouvre le détail, sauf depuis son bouton (CSP stricte)
function openMemTile(ev, pid) { if (!ev.target.closest('.mem-btn')) openProgramDetail(pid); }
// 1.8.211 : « Demander « … » » depuis une recherche sans résultat (CSP stricte)
function askMissingExercise(el) { openFeedback({ type: 'exercice', text: el.dataset.ask, from: 'add' }); }

// 1.8.212 (co-auteur : Claude) : animation d'ouverture, réglée par elle sur le prototype (artifact « Animation d'ouverture »,
// 12 déc. 2026, valeurs telles que vues, sans le ralenti × 3 : 1,37 s en tout). À l'ouverture seulement, sur l'accueil de Programmes : le fond d'écran apparaît
// en fondu, le haut (titre, +, salutation) descend, puis le menu et les programmes montent. Rien n'est bloqué pendant ce
// temps : les boutons restent utilisables. « Réduire les animations » : fondu court sans mouvement, dans le même ordre.
// [départ, durée, mouvement] en ms et px (mouvement négatif = vient du haut)
const OUVERTURE = { fond: [20, 440, 0], haut: [70, 680, -20], menu: [400, 810, 20], prog: [530, 840, 31] };
const OUVERTURE_REDUITE = { fond: [0, 150, 0], haut: [0, 150, 0], menu: [60, 150, 0], prog: [100, 150, 0] };
function openingGroups() {
  const ov = document.getElementById('program-overview');
  const greet = ov ? [...ov.querySelectorAll('.prog-greet')] : [];
  let prog = [];
  if (ov) {
    // les blocs de l'accueil, sans la salutation (elle part avec le haut) ; accueil vide : le contenu de .prog-empty
    [...ov.children].forEach(el => {
      if (el.classList.contains('prog-empty')) prog.push(...[...el.children].filter(c => !c.classList.contains('prog-greet')));
      else if (!el.classList.contains('prog-greet') && !el.classList.contains('prog-spacer')) prog.push(el);
    });
  }
  return {
    fond: [document.getElementById('app-wallpaper')],
    haut: [document.querySelector('header'), ...greet],
    menu: [document.querySelector('nav')],
    prog
  };
}
function playOpeningAnimation() {
  const root = document.documentElement;
  if (!root.classList.contains('ouverture')) return; // pas demandée (tests, retour Google) ou délai de sécurité passé
  try {
    const home = document.body.dataset.tab === 'programme' && (!document.body.dataset.pview || document.body.dataset.pview === 'home');
    if (home && typeof Element.prototype.animate === 'function') {
      const reduit = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      const reglage = reduit ? OUVERTURE_REDUITE : OUVERTURE;
      const groupes = openingGroups();
      Object.keys(reglage).forEach(k => {
        const [depart, duree, px] = reglage[k];
        groupes[k].forEach(el => {
          if (!el) return;
          // 1.8.213 : propriété translate (et non transform), pour garder la rotation de la salutation (-2°)
          el.animate([{ opacity: 0, translate: `0 ${px}px` }, { opacity: 1, translate: '0 0' }],
            { duration: duree, delay: depart, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
        });
      });
    }
  } catch (e) { /* l'écran s'affiche simplement sans animation */ }
  root.classList.remove('ouverture');
}
