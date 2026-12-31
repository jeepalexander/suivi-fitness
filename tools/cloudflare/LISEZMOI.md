# Publication sur Cloudflare (essai)

Réglages du Worker (tableau de bord Cloudflare, connecté au dépôt GitHub) :

| Réglage | Valeur |
|---|---|
| Nom | `mon-carnet-de-salle` (le même que dans `wrangler.jsonc`) |
| Branche de production | `dev` pendant l'essai |
| Commande de build | `sh tools/cloudflare/construire.sh` |
| Commande de déploiement | `npx wrangler deploy` |
| Builds des autres branches | désactivés |
| Secret de build `CLE_GITHUB` | clé GitHub « fine-grained », ce dépôt seulement, *Contents : Read-only* (nécessaire une fois le dépôt privé) |

Le script reprend `main` (racine) et `dev` (dossier `dev/`) sur GitHub. Un envoi sur `main` seul ne relance
rien tant que la branche de production est `dev`.

Essai lancé le 25 déc. 2026.

Secret `CLE_GITHUB` ajouté dans Cloudflare le 27 déc. 2026. La première ligne du journal de construction dit si la clé est utilisée.

Production 1.8.306 (27 déc. 2026) : cet envoi sur `dev` reconstruit aussi la racine depuis `main`.

Production 1.8.307 (27 déc. 2026) : même envoi sur `dev` pour reconstruire la racine.

Production 1.8.311 (27 déc. 2026) : même envoi sur `dev` pour reconstruire la racine.

Production 1.8.336 (31 déc. 2026) : même envoi sur `dev` pour reconstruire la racine.

Production 1.8.339 (31 déc. 2026) : même envoi sur `dev` pour reconstruire la racine.
