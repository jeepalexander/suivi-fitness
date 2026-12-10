// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Durcissement sécurité - Suivi Fitness
// 1.8.191 (co-auteur : Claude) : tout contenu venu de l'extérieur (fichier de sauvegarde, sauvegarde Drive, état déjà
// rangé dans le téléphone) est assaini avant d'être utilisé :
//   - chaînes : plus de « < » ouvrant une balise, plus de caractères de contrôle ni de marques de sens d'écriture (bidi), longueur limitée ;
//   - structure : clés dangereuses (__proto__, constructor, prototype) ignorées, profondeur et tailles limitées ;
//   - identifiants (programmes, séances) et valeurs fixes (statut, type, clé de séance, objectif) ramenés à des
//     formes sûres : ils servent dans des classes CSS et des attributs, jamais dans du JavaScript construit à la main.
// L'affichage reste la défense principale (escapeHtml, attributs data-*) : cette couche est la seconde.
(function () {
  'use strict';

  const MAX_BYTES = 20 * 1024 * 1024;   // une sauvegarde de plusieurs années pèse moins de 2 Mo
  const MAX_DEPTH = 12;
  const MAX_STRING = 5000;
  const MAX_ARRAY = 100000;
  const DANGEROUS_KEYS = ['__proto__', 'constructor', 'prototype'];
  const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g;
  const TOKEN_RE = /^[\w×-]{0,8}$/;   // « A », « C », « 1× » : pas d'espace ni de guillemet
  const STATUSES = ['active', 'paused', 'new'];
  const KINDS = ['program', 'libre'];
  const ORIGINS = ['aide', 'cree', 'recu'];

  function sanitizeValue(value, depth) {
    depth = depth || 0;
    if (typeof value === 'string') {
      // « < » n'est retiré que s'il ouvre une balise (« <img », « </ », « <! ») : « < 1 min » (durée écrite par l'app) reste intact
      return value.replace(/<(?=[A-Za-z\/!?])/g, '').replace(CONTROL_CHARS, '').slice(0, MAX_STRING);
    }
    if (depth >= MAX_DEPTH) return null;
    if (Array.isArray(value)) {
      return value.slice(0, MAX_ARRAY).map(v => sanitizeValue(v, depth + 1));
    }
    if (value && typeof value === 'object') {
      const clean = {};
      for (const key of Object.keys(value)) {
        if (DANGEROUS_KEYS.includes(key)) continue;
        clean[sanitizeValue(key, depth + 1)] = sanitizeValue(value[key], depth + 1);
      }
      return clean;
    }
    if (typeof value === 'number' && !isFinite(value)) return 0;
    return value;
  }

  // Identifiant sûr : lettres, chiffres, _ . - ; même entrée = même sortie (programmes et historique restent liés)
  function safeId(v) {
    if (typeof v === 'number' && isFinite(v)) return v;
    const s = String(v == null ? '' : v).replace(/[^\w.-]/g, '_').slice(0, 64);
    return s || 'x';
  }
  function token(v, fallback) { return typeof v === 'string' && TOKEN_RE.test(v) ? v : fallback; }
  function oneOf(v, list, fallback) { return list.includes(v) ? v : fallback; }
  const objects = (a) => (Array.isArray(a) ? a.filter(x => x && typeof x === 'object' && !Array.isArray(x)) : a);

  // Ramène identifiants et valeurs fixes à des formes sûres, sans toucher au reste ; ne casse pas un état incomplet.
  function normalizeState(s) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return s;
    const goals = (typeof PROGRAM_GOALS !== 'undefined' && Array.isArray(PROGRAM_GOALS)) ? PROGRAM_GOALS : [];
    if (Array.isArray(s.programs)) {
      s.programs = objects(s.programs);
      s.programs.forEach(p => {
        p.id = safeId(p.id);
        p.status = oneOf(p.status, STATUSES, 'paused');
        p.kind = oneOf(p.kind, KINDS, 'program');
        if ('goal' in p && !goals.includes(p.goal)) delete p.goal;
        if ('origin' in p && !ORIGINS.includes(p.origin)) delete p.origin;
        if ('nextKey' in p) p.nextKey = token(p.nextKey, 'A');
        p.sessions = objects(p.sessions) || [];
        p.sessions.forEach(se => {
          se.key = token(se.key, '');
          se.exercises = objects(se.exercises) || [];
          se.exercises = se.exercises.filter(e => {
            if (typeof e.exId === 'string' && /^\d{1,6}$/.test(e.exId)) e.exId = Number(e.exId);
            return typeof e.exId === 'number' && isFinite(e.exId);
          });
        });
      });
    }
    if (Array.isArray(s.history)) {
      s.history = objects(s.history);
      s.history.forEach(h => {
        if ('id' in h && typeof h.id !== 'number') h.id = safeId(h.id);
        if ('programId' in h && h.programId != null) h.programId = safeId(h.programId);
        if ('type' in h) h.type = token(h.type, '');
        if ('sessionKey' in h) h.sessionKey = token(h.sessionKey, '');
        if ('kind' in h) h.kind = oneOf(h.kind, KINDS, 'program');
        h.exercises = objects(h.exercises) || [];
        h.exercises.forEach(ex => { ex.sets = objects(ex.sets) || []; });
      });
    }
    if (Array.isArray(s.weights)) s.weights = objects(s.weights);
    if ('nextType' in s) s.nextType = token(s.nextType, 'A');
    return s;
  }

  // Point d'entrée commun : à appeler sur tout JSON venu de l'extérieur (et sur l'état relu au démarrage).
  window.sanitizeImportedState = function (value) {
    return normalizeState(sanitizeValue(value, 0));
  };

  const originalImportData = window.importData;
  if (typeof originalImportData !== 'function') return;

  window.importData = async function (event) {
    try {
      const file = event && event.target && event.target.files && event.target.files[0];
      if (!file) {
        return originalImportData(event);
      }
      if (file.size > MAX_BYTES) {
        appAlert('Fichier trop gros', "Ce fichier est trop volumineux pour être une sauvegarde : rien n'a été modifié.", 'warn');
        return;
      }

      const text = await file.text();
      const parsed = JSON.parse(text);
      const cleanData = window.sanitizeImportedState(parsed);
      const cleanText = JSON.stringify(cleanData);
      const cleanFile = new File([cleanText], file.name || 'sauvegarde.json', {
        type: 'application/json'
      });

      return originalImportData({ target: { files: [cleanFile] } });
    } catch (error) {
      console.error('Import sécurisé : fichier JSON invalide.', error);
      appAlert('Fichier invalide', 'Ce fichier de sauvegarde est invalide.', 'warn');
    }
  };
})();
