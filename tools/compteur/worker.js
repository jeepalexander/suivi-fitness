// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Compteur anonyme d'usagers (co-auteur : Claude), à coller dans un Worker Cloudflare. Mise en place : LISEZMOI.md.
//   POST /          ajoute 1 au mois en cours (heure de Paris) ; ne lit ni l'adresse IP, ni les en-têtes, ni le contenu
//   GET  /?cle=…    page privée : le total de chaque mois (secret CLE)
// Seule table : un total par mois. Liaison D1 : DB.

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST', 'Cache-Control': 'no-store' };
const TABLE = 'CREATE TABLE IF NOT EXISTS mois (mois TEXT PRIMARY KEY, total INTEGER NOT NULL)';

function moisEnCours() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).formatToParts(new Date());
  const v = t => p.find(x => x.type === t).value;
  return `${v('year')}-${v('month')}`;
}

function page(lignes) {
  const nom = m => new Date(m + '-15T12:00:00Z').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const corps = lignes.length
    ? lignes.map(l => `<li><b>${Number(l.total)}</b> ${Number(l.total) > 1 ? 'usagers actifs' : 'usager actif'} en ${nom(l.mois)}</li>`).join('')
    : '<li>Aucun envoi pour le moment.</li>';
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Mon Carnet de Salle : usagers</title><style>:root{color-scheme:light dark}
body{font:18px/1.5 system-ui,sans-serif;max-width:560px;margin:0 auto;padding:32px 16px}ul{list-style:none;padding:0}li{padding:12px 0;border-bottom:1px solid #8884}b{font-size:28px}</style></head>
<body><h1>Usagers actifs</h1><ul>${corps}</ul><p>Chiffre approximatif : une personne avec deux téléphones compte double.</p></body></html>`;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(request.url);
    if (url.pathname !== '/') return new Response(null, { status: 404 });
    if (request.method === 'POST') {
      await env.DB.batch([
        env.DB.prepare(TABLE),
        env.DB.prepare('INSERT INTO mois (mois, total) VALUES (?, 1) ON CONFLICT(mois) DO UPDATE SET total = total + 1').bind(moisEnCours()),
      ]);
      return new Response(null, { status: 204, headers: CORS });
    }
    if (request.method !== 'GET' || !env.CLE || url.searchParams.get('cle') !== env.CLE) return new Response(null, { status: 404 });
    const [, r] = await env.DB.batch([env.DB.prepare(TABLE), env.DB.prepare('SELECT mois, total FROM mois ORDER BY mois DESC')]);
    return new Response(page(r.results), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
  },
};
