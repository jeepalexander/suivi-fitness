# Compteur anonyme d'usagers

`worker.js` reçoit le « +1 » mensuel de l'app (`js/compteur.js`) et garde un total par mois. Rien d'autre n'est lu ni enregistré.

## Mise en place dans Cloudflare
1. Créer une base D1 (par exemple `compteur`).
2. Créer un Worker (par exemple `compteur`) et y coller `worker.js`.
3. Dans ses réglages : liaison D1 nommée `DB` vers la base ; secret `CLE` (longue suite de caractères au hasard, jamais dans ce dépôt).
4. **Couper les journaux** (Observability › Logs) : ils sont activés d'office et peuvent contenir l'adresse IP.
5. Total de chaque mois : `https://<adresse du Worker>/?cle=<CLE>`.

## Relier l'app
En ligne à `https://compteur.jeepalex.workers.dev/` (23 décembre 2026). Si l'adresse change : `COMPTEUR_URL` (`js/compteur.js`) **et** `connect-src` (`index.html`). Seules les adresses de `COMPTEUR_HOTES` envoient quelque chose.
