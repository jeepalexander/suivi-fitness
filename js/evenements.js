// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Événements délégués (1.8.211, co-auteur : Claude) : la CSP n'autorise plus aucun JavaScript écrit dans la page
// ('unsafe-inline' retiré de script-src). Les boutons portent leur action dans data-onclick, data-oninput,
// data-onchange ou data-onsubmit, avec la même écriture qu'avant (« switchTab('reglages') », « toggleSetDone(this) »).
// Ce fichier lit ces attributs et appelle la fonction nommée ; il n'exécute jamais de code : il accepte seulement
// des appels « nom(arguments) » séparés par « ; », avec des arguments simples (texte entre guillemets, nombre,
// true / false / null, this, event, this.value, this.dataset.x…). Une injection dans un attribut ne peut donc pas
// faire exécuter de JavaScript ; elle pourrait au plus appeler une fonction de l'app, jamais eval, fetch, open…
// Chargé en dernier (index.html) ; contient aussi l'enregistrement du service worker, sorti de la page.
(function () {
  'use strict';

  const INTERDITS = new Set(['eval', 'Function', 'constructor', 'prototype', '__proto__', 'setTimeout', 'setInterval',
    'fetch', 'open', 'importScripts', 'postMessage', 'XMLHttpRequest', 'WebSocket', 'Worker', 'location', 'document',
    'window', 'self', 'top', 'parent', 'opener', 'frames', 'globalThis', 'localStorage', 'sessionStorage', 'indexedDB',
    'caches', 'navigator', 'cookieStore', 'alert', 'confirm', 'prompt', 'execScript', 'Reflect', 'Proxy', 'Object']);
  const PROPRIETES_INTERDITES = new Set(['constructor', 'prototype', '__proto__', 'ownerDocument', 'defaultView',
    'innerHTML', 'outerHTML', 'srcdoc']);
  const MOTS = { true: true, false: false, null: null, undefined: undefined };

  // Découpe l'écriture d'un attribut en éléments : nom, nombre, texte, ponctuation
  function decouper(src) {
    const out = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if ('(),;.'.includes(c)) { out.push({ t: c }); i++; continue; }
      if (c === "'" || c === '"') {
        let v = ''; i++;
        while (i < src.length && src[i] !== c) {
          if (src[i] === '\\' && i + 1 < src.length) {
            const n = src[i + 1];
            v += n === 'n' ? '\n' : n === 't' ? '\t' : n;
            i += 2;
          } else v += src[i++];
        }
        if (src[i] !== c) throw new Error('texte non fermé');
        i++; out.push({ t: 'str', v }); continue;
      }
      const num = /^-?\d+(?:\.\d+)?/.exec(src.slice(i));
      if (num && (c === '-' || /\d/.test(c))) { out.push({ t: 'num', v: Number(num[0]) }); i += num[0].length; continue; }
      const id = /^[A-Za-z_$][\w$]*/.exec(src.slice(i));
      if (id) { out.push({ t: 'id', v: id[0] }); i += id[0].length; continue; }
      throw new Error('caractère inattendu « ' + c + ' »');
    }
    return out;
  }

  // Analyse : [{ chemin: ['QuickInput', 'open'], args: [{ lit } | { base: 'this'|'event', chemin: [...] }] }]
  function analyser(src) {
    const tk = decouper(src);
    let p = 0;
    const voir = (t) => tk[p] && tk[p].t === t;
    const prendre = (t) => { if (!voir(t)) throw new Error('« ' + t + ' » attendu'); return tk[p++]; };
    const chemin = () => {
      const c = [prendre('id').v];
      while (voir('.')) { p++; c.push(prendre('id').v); }
      return c;
    };
    const appels = [];
    while (p < tk.length) {
      if (voir(';')) { p++; continue; }
      const nom = chemin();
      prendre('(');
      const args = [];
      while (!voir(')')) {
        if (voir('str') || voir('num')) args.push({ lit: tk[p++].v });
        else if (voir('id')) {
          const c = chemin();
          if (c.length === 1 && c[0] in MOTS) args.push({ lit: MOTS[c[0]] });
          else if (c[0] === 'this' || c[0] === 'event') args.push({ base: c[0], chemin: c.slice(1) });
          else throw new Error('argument non permis « ' + c.join('.') + ' »');
        } else throw new Error('argument illisible');
        if (voir(',')) p++; else if (!voir(')')) throw new Error('« , » ou « ) » attendu');
      }
      prendre(')');
      appels.push({ chemin: nom, args });
      if (p < tk.length) prendre(';');
    }
    return appels;
  }

  const memo = new Map();
  function lire(src) {
    if (!memo.has(src)) {
      let v;
      try { v = analyser(src); } catch (e) { console.error('Action de bouton illisible : ' + src, e); v = []; }
      memo.set(src, v);
    }
    return memo.get(src);
  }

  function valeur(a, el, ev) {
    if ('lit' in a) return a.lit;
    let v = a.base === 'this' ? el : ev;
    for (const k of a.chemin) {
      if (PROPRIETES_INTERDITES.has(k) || v == null) return undefined;
      v = v[k];
    }
    return v;
  }

  function executer(src, el, ev) {
    for (const ap of lire(src)) {
      let obj = window, fn = window;
      for (const k of ap.chemin) {
        if (INTERDITS.has(k) || k.startsWith('__') || fn == null) { fn = null; break; }
        obj = fn; fn = fn[k];
      }
      if (typeof fn !== 'function') { console.error('Action de bouton inconnue : ' + ap.chemin.join('.')); continue; }
      fn.apply(obj === window ? undefined : obj, ap.args.map(a => valeur(a, el, ev)));
    }
  }

  // Comme les anciens attributs onclick : chaque élément porteur, du plus profond au plus haut, tant qu'aucun
  // n'a arrêté la propagation (event.stopPropagation()).
  function distribuer(type, ev) {
    const attr = 'data-on' + type;
    let el = ev.target;
    if (el && el.nodeType !== 1) el = el.parentElement;
    while (el) {
      if (el.hasAttribute(attr)) {
        executer(el.getAttribute(attr), el, ev);
        if (ev.cancelBubble) break;
      }
      el = el.parentElement;
    }
  }

  ['click', 'input', 'change', 'submit'].forEach(type => document.addEventListener(type, ev => distribuer(type, ev)));
  window.__lireActionBouton = analyser; // pour les tests

  // Service worker (sorti de index.html)
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn("Échec de l'enregistrement du service worker :", err);
      });
      // 1.8.102 : icônes et fonds pas encore en cache téléchargés en arrière-plan (voir sw.js)
      navigator.serviceWorker.ready.then((reg) => { if (reg.active) reg.active.postMessage({ type: 'COMPLETER_CACHE' }); }).catch(() => {});
    });
  }
})();
