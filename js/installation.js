// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// ============================================================
// INSTALLER L'APP SUR L'ÉCRAN D'ACCUEIL (1.8.131, co-auteur : Claude)
// ============================================================
// Aucune page ne peut s'installer d'elle-même : l'usager valide toujours. Choix validés le 3 déc. 2026 (prototypes v1 à v3) :
// - au tout premier lancement dans un navigateur (avant l'écran du prénom : sur iPhone, l'app installée ne voit pas ce qui a
//   été saisi dans Safari), une fenêtre propose l'installation ;
// - Android avec le signal d'installation (beforeinstallprompt : Chrome, Edge, Samsung, Brave…) : « Installer l'app » ouvre
//   la fenêtre du système ; sans signal (Firefox…) : guide « menu ⋮ → Installer » ;
// - iPhone (Safari, Chrome, autres) : guide numéroté adapté au navigateur ; la fenêtre reste ouverte pendant les étapes
//   (les menus du navigateur restent accessibles), un seul bouton gris « Continuer sans installer » ;
// - dernière étape : « C'est fait ? Ferme cette page, puis touche cette icône sur ton écran d'accueil », avec l'icône ;
// - ouverte depuis une messagerie (Instagram, WhatsApp…) : « Ouvre l'app dans Safari / Chrome » ;
// - carte « Installer l'app » en haut des Réglages tant que l'app n'est pas installée.

const INSTALL_SEEN_KEY = 'h49_install_vu';   // fenêtre du premier lancement déjà fermée (réglage de l'appareil)
let installPromptEvent = null;               // signal d'installation gardé pour le bouton (Android, ordinateur)
let installSheetKind = '';                   // variante de la fenêtre ouverte, '' si fermée

const INSTALL_ICONS = (() => {
  const ic = p => `<span class="inst-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg></span>`;
  return {
    head: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M12 8v6M9 11h6"/></svg>',
    share: ic('<path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>'),
    plus: ic('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>'),
    more: ic('<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>'),
    kebab: ic('<circle cx="12" cy="6" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="18" r="1.2"/>'),
  };
})();

// --- Où l'app est-elle ouverte ? -----------------------------------------------------------------------------
function installUa() { return (navigator.userAgent || ''); }
function installIsIos() {
  const ua = installUa();
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1);
}
function installIsAndroid() { return /Android/i.test(installUa()); }
function installIsPhone() { return installIsIos() || installIsAndroid(); }
function installIsInstalled() { return typeof isInstalledApp === 'function' ? isInstalledApp() : false; }

// Messagerie ou réseau social qui ouvre les liens dans son propre navigateur : l'installation y est impossible
function installInAppName() {
  const ua = installUa();
  const apps = [[/Instagram/, 'Instagram'], [/MessengerForiOS|\bOrca-Android|FB_IAB\/MESSENGER/, 'Messenger'], [/FBAN|FBAV|FB_IAB/, 'Facebook'],
    [/WhatsApp/, 'WhatsApp'], [/Snapchat/, 'Snapchat'], [/LinkedInApp/, 'LinkedIn'], [/musical_ly|BytedanceWebview|TikTok/, 'TikTok'],
    [/\bLine\//, 'Line'], [/Twitter/, 'X'], [/MicroMessenger/, 'WeChat'], [/\bGSA\//, 'Google']];
  for (const [re, name] of apps) if (re.test(ua)) return name;
  if (installIsAndroid() && /; wv\)/.test(ua)) return 'autre';
  return '';
}
// Navigateur sur iPhone : Safari (version), Chrome, ou autre (Firefox, Edge… ; Brave se présente comme Safari)
function installIosBrowser() {
  const ua = installUa();
  if (/CriOS/.test(ua)) return 'chrome';
  if (/FxiOS|EdgiOS|OPiOS|OPT\/|YaBrowser|DuckDuckGo/.test(ua)) return 'autre';
  return 'safari';
}
function installSafariVersion() {
  const m = installUa().match(/Version\/(\d+)/);
  return m ? Number(m[1]) : 0;
}

// Variante de la fenêtre pour ce téléphone ('' = rien à proposer)
function installKind() {
  if (installIsInstalled()) return '';
  if (installInAppName()) return installIsIos() ? 'messIphone' : 'messAndroid';
  if (installIsIos()) {
    const b = installIosBrowser();
    if (b === 'chrome') return 'chrome';
    if (b === 'autre') return 'iosAutre';
    return installSafariVersion() >= 26 ? 'safari26' : 'safari';
  }
  if (installPromptEvent) return 'android';
  if (installIsAndroid()) return 'androidGuide';
  return '';
}

// --- Contenu des fenêtres ------------------------------------------------------------------------------------
function installLastStep() {
  return `C'est fait ? Ferme cette page, puis touche cette icône sur ton écran d'accueil :<span class="inst-app"><img src="icons/icon-192.png" alt=""><span>Mon Carnet</span></span>`;
}
function installSheetOptions(kind) {
  const I = INSTALL_ICONS;
  const noteIos = "Cette fenêtre reste ouverte pendant que tu suis les étapes. Tes séances seront enregistrées dans l'app ouverte par son icône.";
  const guide = (title, text, steps, note) => ({ tone: 'info', icon: I.head, title, text, steps: steps.concat(installLastStep()), ok: 'Continuer sans installer', okSecondary: true, note });
  const app = installInAppName();
  const depuis = app && app !== 'autre' ? `depuis ${app}` : 'depuis une autre application';
  switch (kind) {
    case 'android': return { tone: 'info', icon: I.head, title: "Installe l'app", text: "Ajoute Mon Carnet de Salle à ton écran d'accueil : elle s'ouvrira en plein écran, comme une vraie app, même sans connexion.", ok: "Installer l'app", cancel: 'Plus tard' };
    case 'androidGuide': return guide("Installe l'app", 'En 4 étapes dans ton navigateur :',
      [`Touche ${I.kebab} le menu du navigateur`, 'Choisis « Installer » ou « Ajouter à l\'écran d\'accueil »', 'Confirme avec « Ajouter »'],
      'Cette fenêtre reste ouverte pendant que tu suis les étapes.');
    case 'safari26': return guide("Installe l'app sur ton iPhone", 'En 5 étapes dans Safari :',
      [`Touche ${I.more} en bas à droite`, `Touche ${I.share} Partager`, `Choisis ${I.plus} « Sur l'écran d'accueil »`, 'Touche « Ajouter »'], noteIos);
    case 'safari': return guide("Installe l'app sur ton iPhone", 'En 4 étapes dans Safari :',
      [`Touche ${I.share} Partager, en bas de l'écran`, `Choisis ${I.plus} « Sur l'écran d'accueil »`, 'Touche « Ajouter »'], noteIos);
    case 'chrome': return guide("Installe l'app sur ton iPhone", 'En 4 étapes dans Chrome :',
      [`Touche ${I.share} en haut à droite, dans la barre d'adresse`, `Choisis ${I.plus} « Sur l'écran d'accueil »`, 'Touche « Ajouter »'], noteIos);
    case 'iosAutre': return guide("Installe l'app sur ton iPhone", 'En 4 étapes dans ton navigateur :',
      [`Touche ${I.share} Partager (parfois dans le menu du navigateur)`, `Choisis ${I.plus} « Sur l'écran d'accueil »`, 'Touche « Ajouter »'], noteIos);
    case 'messIphone': return { tone: 'warn', title: "Ouvre l'app dans Safari", text: `Tu l'as ouverte ${depuis} : ici, elle ne peut pas s'installer et tes séances risquent de se perdre.`,
      steps: [`Touche ${I.more} en haut à droite`, 'Choisis « Ouvrir dans le navigateur »'], ok: 'Copier le lien', cancel: 'Continuer ici', cancelValue: 'ici', note: 'Sinon, colle le lien copié dans Safari.' };
    case 'messAndroid': return { tone: 'warn', title: "Ouvre l'app dans Chrome", text: `Tu l'as ouverte ${depuis} : ici, elle ne peut pas s'installer et tes séances risquent de se perdre.`,
      ok: 'Ouvrir dans Chrome', cancel: 'Continuer ici', cancelValue: 'ici' };
  }
  return null;
}

// --- Ouvrir la fenêtre ---------------------------------------------------------------------------------------
// from = 'accueil' (premier lancement) ou 'reglages' (carte des Réglages)
async function openInstallSheet(from = 'reglages') {
  const kind = installKind();
  const opts = kind && installSheetOptions(kind);
  if (!opts) return false;
  installSheetKind = kind;
  const answer = await askSheet(opts);
  if (installSheetKind !== kind) return true;   // fenêtre remplacée entre-temps (signal d'installation arrivé)
  installSheetKind = '';
  if (from === 'accueil') { try { localStorage.setItem(INSTALL_SEEN_KEY, '1'); } catch (e) {} }
  if (answer === true) {
    if (kind === 'android') await installRunPrompt();
    else if (kind === 'messAndroid') installOpenInChrome();
    else if (kind === 'messIphone') await installCopyLink();
  }
  return true;
}

async function installRunPrompt() {
  const ev = installPromptEvent;
  if (!ev) return;
  installPromptEvent = null;     // un signal ne sert qu'une fois
  try {
    ev.prompt();
    const choice = await ev.userChoice;
    if (choice && choice.outcome === 'accepted') refreshInstallCard();
  } catch (e) {}
  refreshInstallCard();
}

function installAppUrl() { return location.origin + location.pathname.replace(/index\.html$/, ''); }
function installOpenInChrome() {
  const u = installAppUrl().replace(/^https?:\/\//, '');
  location.href = `intent://${u}#Intent;scheme=https;package=com.android.chrome;end`;
}
async function installCopyLink() {
  let ok = false;
  try { await navigator.clipboard.writeText(installAppUrl()); ok = true; } catch (e) {}
  if (ok) await appAlert('Lien copié', 'Colle-le dans la barre d\'adresse de Safari, puis suis les étapes pour installer l\'app.');
  else await appAlert('Copie impossible', `Recopie cette adresse dans Safari : ${installAppUrl()}`, 'warn');
}

// --- Premier lancement et carte des Réglages ------------------------------------------------------------------
function maybeShowInstallAtStart() {
  let seen = false;
  try { seen = localStorage.getItem(INSTALL_SEEN_KEY) === '1'; } catch (e) {}
  if (seen || !installIsPhone() || typeof isOnboarding !== 'function' || !isOnboarding()) return;
  if (document.querySelector('#ask-overlay.open, #sheet-overlay.open')) return;
  openInstallSheet('accueil');
}

function refreshInstallCard() {
  const card = document.getElementById('install-card');
  if (card) card.hidden = !installKind();
}

window.addEventListener('beforeinstallprompt', ev => {
  ev.preventDefault();             // pas de bandeau du navigateur : notre bouton s'en sert
  installPromptEvent = ev;
  refreshInstallCard();
  // Guide Android ouvert : il devient le bouton en un toucher
  if (installSheetKind === 'androidGuide') {
    const from = (() => { try { return localStorage.getItem(INSTALL_SEEN_KEY) === '1' ? 'reglages' : 'accueil'; } catch (e) { return 'reglages'; } })();
    installSheetKind = 'android';
    openInstallSheet(from);
  }
});
window.addEventListener('appinstalled', () => { installPromptEvent = null; refreshInstallCard(); });
window.addEventListener('load', () => {
  refreshInstallCard();
  setTimeout(maybeShowInstallAtStart, 600);
});
