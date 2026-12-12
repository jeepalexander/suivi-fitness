// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// ============================================================
// UNE IDÉE ? UN SOUCI ? (1.8.132, co-auteur : Claude)
// Les usagers écrivent à l'autrice depuis l'app : un bug, une amélioration, une nouvelle fonction ou un exercice
// qui manque. Le message part par Web3Forms (formulaire sans serveur, arrive dans sa boîte mail).
// Trois entrées : carte des Réglages, recherche sans résultat dans « Ajouter un exercice » (« Demander « … » »),
// petit message après une erreur de l'app (une fois par lancement).
// Ce qui part : le type, le texte, l'e-mail s'il est donné, et les informations techniques montrées dans la
// fenêtre (version, téléphone, navigateur, écran, thème, dernière erreur). Jamais le prénom, les séances ni
// les programmes.
// ============================================================
const FEEDBACK_ENDPOINT = 'https://api.web3forms.com/submit';
const FEEDBACK_KEY = '7dd2865f-766c-49f5-baec-977d0bc22b1d'; // clé publique Web3Forms (elle ne sert qu'à envoyer)
const FEEDBACK_TIMEOUT_MS = 15000;
const FEEDBACK_ERR_TITLE = 'Oups, un souci est survenu';
const FEEDBACK_TYPES = [
  { k: 'bug', t: 'Un bug', ph: "Qu'est-ce qui s'est passé ? Que faisais-tu juste avant ?" },
  { k: 'amelioration', t: 'Une amélioration', ph: "Qu'est-ce qui pourrait être plus simple ?" },
  { k: 'fonction', t: 'Une nouvelle fonction', ph: 'De quoi aurais-tu besoin ?' },
  { k: 'exercice', t: 'Un exercice qui manque', ph: "Nom de l'exercice, matériel utilisé…" },
];

let fbState = null;          // { type, text, mail, err, from, addQuery, sending }
let fbLastError = '';        // dernière erreur de l'app pendant ce lancement
let fbErrorOffered = false;  // le petit message d'erreur n'est proposé qu'une fois par lancement

// --- Informations techniques ---
function fbDevice() {
  const ua = navigator.userAgent || '';
  let os = '', m;
  if ((m = ua.match(/Android\s([\d.]+)/))) os = 'Android ' + m[1].split('.')[0];
  else if ((m = ua.match(/(?:iPhone|CPU) OS (\d+)[_\d]*/))) os = (/iPad/.test(ua) ? 'iPadOS ' : 'iOS ') + m[1];
  else if (/Windows/.test(ua)) os = 'Windows';
  else if (/Mac OS X/.test(ua)) os = 'macOS';
  else if (/Linux/.test(ua)) os = 'Linux';
  let nav = '';
  if ((m = ua.match(/SamsungBrowser\/(\d+)/))) nav = 'Samsung Internet ' + m[1];
  else if ((m = ua.match(/EdgA?\/(\d+)/))) nav = 'Edge ' + m[1];
  else if ((m = ua.match(/(?:Firefox|FxiOS)\/(\d+)/))) nav = 'Firefox ' + m[1];
  else if ((m = ua.match(/(?:CriOS|Chrome)\/(\d+)/))) nav = 'Chrome ' + m[1];
  else if ((m = ua.match(/Version\/(\d+)[.\d]* .*Safari/))) nav = 'Safari ' + m[1];
  let app = '';
  try { app = matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'app installée' : 'navigateur'; } catch (e) { /* ignoré */ }
  return [os, nav, app].filter(Boolean).join(' · ');
}

function fbDiagLines() {
  const v = (typeof runningVersion === 'string' && runningVersion) || '?';
  const test = typeof isTestVersion === 'function' && isTestVersion();
  let z = 1;
  try { z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui-zoom')) || 1; } catch (e) { /* ignoré */ }
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const lines = [`Version ${v}${test ? ' (TEST)' : ''}`, fbDevice() || 'Appareil inconnu',
    `Écran ${window.innerWidth} × ${window.innerHeight} · zoom ${Math.round(z * 100)} % · thème ${dark ? 'sombre' : 'clair'}`];
  const err = (fbState && fbState.err) || fbLastError;
  if (err) lines.push('Erreur : ' + err);
  return lines;
}

// --- Fenêtre ---
function feedbackHtml() {
  const s = fbState;
  const t = FEEDBACK_TYPES.find(x => x.k === s.type);
  return `<h3 class="sheet-title">Une idée ? Un souci ?</h3>
    <p class="sheet-text">Ton message m'arrive directement. Je lis tout, même si je ne peux pas répondre à chacun.</p>
    <div class="aide-rows fb-rows" role="radiogroup" aria-label="Type de message">${FEEDBACK_TYPES.map(x => aideOptHtml({ title: x.t, sub: '', on: s.type === x.k, multi: false, onclick: `feedbackPick('${x.k}')` })).join('')}</div>
    <textarea class="fb-area" id="fb-text" maxlength="4000" aria-label="Ton message" placeholder="${escapeHtml(t ? t.ph : 'Écris ton message ici')}">${escapeHtml(s.text)}</textarea>
    <label class="ed-field fb-mail"><input id="fb-mail" type="email" inputmode="email" autocomplete="email" maxlength="200" placeholder="Ton e-mail (facultatif, pour te répondre)" aria-label="Ton e-mail (facultatif)" value="${escapeHtml(s.mail)}"></label>
    <div class="fb-diag"><b>Informations transmises avec ton message</b>${fbDiagLines().map(escapeHtml).join('<br>')}
      <div class="fb-know"><b>Bon à savoir</b>Aucune de tes données personnelles ne m'est partagée : ni ton nom, ni ton prénom, ni tes séances, ni tes programmes. Seulement ton message, ces informations techniques, et ton e-mail si tu me le donnes pour que je te réponde.</div></div>
    <div class="fb-actions"><button type="button" class="btn" id="fb-send" data-onclick="sendFeedback()"${feedbackReady() && !s.sending ? '' : ' disabled'}>${s.sending ? 'Envoi…' : 'Envoyer'}</button>
    <button type="button" class="btn btn-secondary" id="fb-cancel" data-onclick="closeFeedback()">Annuler</button></div>`;
}

function feedbackReady() { return !!(fbState && fbState.type && fbState.text.trim().length >= 3); }

function feedbackRead() {
  const a = document.getElementById('fb-text'), m = document.getElementById('fb-mail');
  if (a) fbState.text = a.value;
  if (m) fbState.mail = m.value;
}

function feedbackBind() {
  const a = document.getElementById('fb-text'), m = document.getElementById('fb-mail');
  const sync = () => { feedbackRead(); const b = document.getElementById('fb-send'); if (b && !fbState.sending) b.disabled = !feedbackReady(); };
  if (a) a.addEventListener('input', sync);
  if (m) m.addEventListener('input', sync);
}

// opts : { type, text, err, from: 'add' } ; from = 'add' : la fenêtre prend la place de « Ajouter un exercice »
// et y revient à la fermeture
function openFeedback(opts = {}) {
  fbState = { type: opts.type || null, text: opts.text || '', mail: '', err: opts.err || '', from: opts.from || '',
    addQuery: opts.from === 'add' && typeof addSheet !== 'undefined' && addSheet ? addSheet.query : '', sending: false };
  if (fbState.from === 'add') openSheet(feedbackHtml(), { update: true });
  else openSheet(feedbackHtml());
  feedbackScroll(true);
  feedbackBind();
}

// Depuis « Ajouter un exercice », la fenêtre prend la place d'un volet haut (.sheet.tall) qui ne défile pas :
// .fb-sheet le fait défiler (1.8.135, sinon « Envoyer » restait hors de portée sur un petit écran)
function feedbackScroll(on) {
  const sheet = document.querySelector('#sheet-overlay .sheet');
  if (sheet) { sheet.classList.toggle('fb-sheet', !!on); if (on) sheet.scrollTop = 0; }
}

function feedbackPick(k) {
  feedbackRead();
  fbState.type = k;
  openSheet(feedbackHtml(), { update: true });
  feedbackBind();
}

function closeFeedback() {
  const back = fbState && fbState.from === 'add' && typeof addSheet !== 'undefined' && addSheet;
  const q = fbState ? fbState.addQuery : '';
  fbState = null;
  feedbackScroll(false);
  if (!back) { closeSheet(); return; }
  openSheet(addSheetHtml(), { update: true });
  bindAddSheet();
  const search = document.getElementById('add-search');
  if (search) search.value = q;
}

async function sendFeedback() {
  if (!fbState || fbState.sending) return;
  feedbackRead();
  if (!feedbackReady()) return;
  const mail = fbState.mail.trim();
  if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
    showToast("Cet e-mail semble incomplet\nCorrige-le, ou laisse la case vide.");
    return;
  }
  const t = FEEDBACK_TYPES.find(x => x.k === fbState.type);
  const diag = fbDiagLines();
  const body = {
    access_key: FEEDBACK_KEY,
    subject: `Mon Carnet de Salle · ${t.t} · ${diag[0]}`,
    from_name: 'Mon Carnet de Salle',
    type: t.t,
    message: fbState.text.trim(),
    informations: diag.join('\n'),
    botcheck: '',
  };
  if (mail) body.email = mail;
  fbState.sending = true;
  openSheet(feedbackHtml(), { update: true }); feedbackBind();
  let ok = false;
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), FEEDBACK_TIMEOUT_MS) : null;
  try {
    const r = await fetch(FEEDBACK_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body), signal: ctrl ? ctrl.signal : undefined });
    const j = await r.json().catch(() => ({}));
    ok = r.ok && j && j.success !== false;
  } catch (e) { ok = false; }
  if (timer) clearTimeout(timer);
  if (!fbState) return; // fenêtre fermée pendant l'envoi
  if (ok) {
    if (fbState.err || fbLastError) fbLastError = '';
    closeFeedback();
    showToast('Merci !\nTon message est bien parti.');
  } else {
    fbState.sending = false;
    openSheet(feedbackHtml(), { update: true }); feedbackBind();
    showToast("Envoi impossible\nVérifie ta connexion et réessaie : ton message est gardé.");
  }
}

// --- Erreurs de l'app : proposer de les signaler (une fois par lancement, jamais pendant une saisie) ---
function fbUserBusy() {
  const busy = ['#sheet-overlay.open', '#ask-overlay.open', '#fiche-overlay.open', '#quick-overlay.open']
    .some(sel => { try { return !!document.querySelector(sel); } catch (e) { return false; } });
  const a = document.activeElement;
  return busy || !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
}

function fbNoteError(text, file, line) {
  const msg = String(text || '').replace(/\s+/g, ' ').trim();
  if (!msg || /^Script error\.?$/i.test(msg) || /ResizeObserver loop/i.test(msg)) return;
  if (file && !String(file).startsWith(location.origin)) return; // extensions du navigateur, scripts d'autres sites
  const short = file ? String(file).split('/').pop().split('?')[0] + (line ? ':' + line : '') : '';
  fbLastError = (msg + (short ? ' · ' + short : '')).slice(0, 300);
  if (fbErrorOffered || fbUserBusy() || typeof showToast !== 'function') return;
  fbErrorOffered = true;
  showToast(FEEDBACK_ERR_TITLE + '\nTouche ici pour me le signaler.', 8000);
  const el = document.getElementById('toast');
  if (el) el.onclick = () => {
    const title = el.querySelector('strong');
    if (title && title.textContent === translateText(FEEDBACK_ERR_TITLE)) openFeedback({ type: 'bug', err: fbLastError });
  };
}

window.addEventListener('error', ev => {
  if (ev && ev.message) fbNoteError(ev.message, ev.filename, ev.lineno);
});
window.addEventListener('unhandledrejection', ev => {
  const r = ev && ev.reason;
  // seules les vraies erreurs de code comptent (pas un réseau absent ni un envoi annulé)
  if (!(r instanceof Error) || r.name === 'AbortError' || /fetch|network|load failed|réseau/i.test(r.message || '')) return;
  fbNoteError(r.message, '');
});
