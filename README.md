# 🏋 Mon Carnet de Salle

**Application PWA de suivi d'entraînement en salle de sport** (dépôt `suivi-fitness`)

[![Version](https://img.shields.io/badge/version-1.8.299-blue)](https://github.com/jeepalexander/suivi-fitness)
[![Licence](https://img.shields.io/badge/licence-PolyForm%20Strict%201.0.0-lightgrey)](LICENSE)

---

## ✨ Fonctionnalités

- ✅ **Programmes sur mesure** : 2 à 6 séances (A à F) qui tournent en boucle, ou **séances libres** ; un seul élément actif, les autres en mémoire (activation, appui long pour modifier)
- ✅ **Catalogue de 86 exercices** (`js/catalogue.js`) : séries, répétitions et repos par défaut issus de la littérature, modes de saisie (kg × réps, poids du corps + lest, réps, durée, cardio durée + distance ou étages), filtre « Polyarticulaires » (34 exercices)
- ✅ **Suivi des séances** : poids, répétitions, séries, tonnage, durée et historique détaillé
- ✅ **Brouillon de séance** : la saisie en cours est sauvegardée automatiquement et restaurée après un rechargement ou une fermeture de l’application. Si l’enregistrement d’une séance échoue, le brouillon et le chrono ne sont pas effacés (1.8.79).
- ✅ **Progression** : indice de progression, volume total, progression par exercice (charge max avec **1RM estimé** en pointillé, ou répétitions pour le poids du corps) et poids corporel
- ✅ **Analyse mensuelle** : records, paliers détectés par exercice et progression par séance, par programme ou pour tous les programmes
- ✅ **Gestion automatique du deload** (séances 10 à 12 de chaque cycle), reportable d'une séance
- ✅ **Chronomètre de séance** et **timer de repos** propre à chaque exercice, avec notification sonore
- ✅ **Design « Blanc minimaliste »** : peu de couleurs, ombres légères, thème **clair, sombre ou automatique** et **fond d’écran** au choix (mémorisés sur l’appareil) ; fenêtres de l’app dans un seul style (aucune boîte système)
- ✅ **« Avec notre aide »** : 5 questions (objectif, niveau, temps, séances par semaine, matériel), puis une séance ou un programme proposé, expliqué avec ses sources scientifiques et ouvert dans l’éditeur (1.8.78)
- ✅ **Fin de séance** : fenêtre « Bravo ! » avec le tonnage, l’écart avec la séance précédente et les nouveaux records
- ✅ **Interface mobile optimisée** : en-tête fixe, navigation basse stable et zone de contenu défilante
- ✅ **Mode hors-ligne complet** (PWA avec Service Worker)
- ✅ **Sauvegarde Google Drive automatique** avec versions : un fichier `fitness-backup-AAAA-MM-JJ-HH-MM-SS.json` par sauvegarde dans le dossier « MON CARNET DE SALLE », les 5 plus récentes conservées et restaurables au choix depuis l’Historique
- ✅ **Export / Import** des données au format JSON, avec assainissement des fichiers importés et Content-Security-Policy
- ✅ **Méta-analyse** de ta progression avec seuils anti-bruit et repères scientifiques (`js/meta.js`)
- ✅ **Trophées** : records, régularité, volume, affiches partageables (`js/trophees.js`)
- ✅ **Fiches d'exercices sourcées** : « Bien faire » / « À éviter » / muscles, avec références ACE, NASM, NSCA (`js/fiches.js`, FR/EN)
- ✅ **Partage de programme** par lien ou QR code (`js/partage.js`)
- ✅ **Navigation par glissement** entre onglets (`js/glisser.js`, 1.8.264)
- ✅ **Pause « gélule »** dans le bandeau de séance avec décompte (`1.8.261`)
- ✅ **Vue Mois jour par jour** dans les graphiques de Progression (`1.8.269`, `1.8.273`)
- ✅ **Petit bonhomme** masqué par défaut, qui dort après la séance (`js/bonhomme.js`)
- ✅ **Langue FR/EN** native, avec noms d'exercices traduits (`js/langue.js`, `js/textes_en.js`)
- ✅ **Écran allumé pendant la séance** (wake lock, `js/chronos.js`)
- ✅ **Remplacer ou ajouter un exercice pour la séance du jour**, sans changer le programme (`js/seance_jour.js`, `1.8.285`)
- ✅ **Rappels pour la montre** au début et à la fin de la séance, à activer dans Réglages (`1.8.285`)
- ✅ **Installation PWA guidée** selon le navigateur et l'appareil (`js/installation.js`)
- ✅ **« Une idée ? Un souci ? »** : message direct à l'autrice sans transmettre tes données (`js/retours.js`)
- ✅ **Fenêtre « Nouvelle version »** avec phrases de nouveautés relues (`js/mises-a-jour.js`)
- ✅ **Zoom / dézoomer** gérés dans l'app (`js/zoom.js`)
- ✅ **Saisie rapide illustrée** : volet avec dessin de la barre/machine/haltères, pavé numérique, mémoire par exercice (`js/quick_input.js`)
- ✅ **Visualisation des muscles travaillés** : carte de Progression avec silhouettes face/dos colorées selon l'intensité (`js/muscles.js`)
- ✅ **Exercices personnalisés** : création depuis la recherche, modifiables, réattribuables ou supprimables (`js/exercices_perso.js`)
- ✅ **Cartes de partage de records** : affiches 1080×1920 dessinées (charge, cardio, volume, régularité), partageables en fin de séance ou depuis Progression (`js/carte.js`)
- ✅ **Filtre de période** dans Progression : Semaine, Mois, Semestre, Année, avec regroupement des graphiques (`js/periode.js`)
- ✅ **Chrono des exercices tenus** : planche, gainage, corde à sauter, exercices en Durée, avec plein écran et décompte (`js/chrono_tenu.js`)
- ✅ **Records du mois** : exercices dont la meilleure valeur bat tout l'historique (`js/records.js`)

---

## 🚀 Installation

1. **En ligne** : ouvrir [l’application](https://jeepalexander.github.io/suivi-fitness) dans un navigateur mobile (production, branche `main`). La version de test (branche `dev`) est à [/suivi-fitness/dev/](https://jeepalexander.github.io/suivi-fitness/dev/).
2. **Installation PWA** : ajouter l’application à l’écran d’accueil depuis le navigateur.
3. **En local** (usage personnel, voir la licence) : cloner le dépôt puis ouvrir `index.html` dans un navigateur.

---

## 📱 Utilisation

### Programmes

- Bouton + : créer un programme (séances A à F en boucle) ou une séance libre (sans récurrence).
- Message d’accueil manuscrit (« Bonjour, » ou « Bonsoir, » et une phrase selon le contexte).
- Grande tuile de l’élément actif (noire pour un programme, sable pour une séance libre) : prochaine séance, nombre d’exercices et de séries, détail, bouton pause (met en mémoire) et bouton de démarrage.
- « En mémoire » : programmes en pause ou nouveaux, séances libres ; « Activer » / « Réactiver » met l’actif en pause.
- Appui long sur une tuile : modifier ou supprimer (l’historique est toujours conservé).
- Éditeur : « Enregistrer le programme » dès le premier exercice ; si des séances sont vides, un résumé propose de les compléter. Ajout d’exercices avec recherche et filtres (Tous, Polyarticulaires, Cardio, Pectoraux, Dos, Épaules, Jambes, Bras, Abdos).
- Exercices personnalisés : créer un exercice absent du catalogue depuis la recherche, le modifier, le réattribuer ou le supprimer (`js/exercices_perso.js`).
- Restauration des programmes depuis la dernière sauvegarde Google Drive (nouvel appareil).
- Partage d'un programme par lien ou QR code (`js/partage.js`).

### Séance

- Charge la prochaine séance de l’élément actif (ou « Aucune séance prévue »).
- Saisie des poids et répétitions pour chaque série (lest pour le poids du corps, durée et distance ou étages pour le cardio) : valeurs suggérées en pâle, série en cours surélevée, série validée en vert.
- Ajout ou suppression de séries par exercice.
- Suggestions basées sur les dernières charges réellement effectuées.
- Chronomètre de séance et timer de repos.
- Chrono des exercices tenus : planche, gainage, corde à sauter, durée — plein écran avec décompte (`js/chrono_tenu.js`).
- Sauvegarde automatique du brouillon pendant la séance.
- Saisie rapide illustrée : volet avec dessin de la barre/machine/haltères, calcul des disques, pavé numérique, mémoire par exercice (`js/quick_input.js`).
- Pause « gélule » dans le bandeau avec décompte (`1.8.261`).
- Écran allumé pendant la séance (wake lock, `js/chronos.js`).
- Appui sur la vignette d'un exercice : sa fiche, ou le remplacer pour aujourd'hui ; « Ajouter un exercice » en bas de la séance (`1.8.285`).
- Seules les séries cochées sont enregistrées ; une confirmation s’affiche si la séance est partielle.
- Après l’enregistrement, fenêtre de fin de séance : « Bravo ! », tonnage, écart avec la séance précédente, nouveaux records.

### Progression

- Filtre de période : Semaine, Mois, Semestre, Année, avec regroupement des graphiques (`js/periode.js`).
- Statistiques du programme actif par défaut, ou d’un autre programme, d’une séance libre, ou de tous.
- Volume total par séance, avec filtre par lettre de séance.
- Suivi cardio par appareil : allure /500 m, allure /km, vitesse km/h ou étages/min.
- Progression par exercice : charge maximale avec le 1RM estimé (formule d’Epley, séries de 10 répétitions ou moins) ou volume cumulé ; pour un exercice au poids du corps, répétitions de la meilleure série.
- Suivi du poids corporel.
- Analyse mensuelle : records (charge, lest ou répétitions), paliers et évolution du tonnage.
- Records du mois : exercices dont la meilleure valeur bat tout l’historique (`js/records.js`).
- Méta-analyse de ta progression avec seuils anti-bruit et repères scientifiques (`js/meta.js`).
- Vue Mois jour par jour dans les graphiques (`1.8.269`, `1.8.273`).
- Trophées : records, régularité, volume, avec affiches partageables (`js/trophees.js`).
- Carte « Muscles travaillés » : silhouettes face/dos colorées selon les séries faites sur la période (`js/muscles.js`).
- Cartes de partage de records : affiches dessinées partageables depuis Progression ou en fin de séance (`js/carte.js`).

### Historique

- Liste des séances groupée par mois, filtrable par programme ; chaque séance indique son programme d’origine.
- Consultation et modification des séances passées.
- Détail d'une séance (programme d'origine), modification ou suppression.
- « Sauvegarder » : volet « Sur Google Drive » (nouvelle version tout de suite) ou « Sur ce téléphone » (fichier `fitness-backup-AAAA-MM-JJ-HH-MM-SS.json`, même nom que sur le Drive). « Restaurer » : fenêtre de choix entre les 5 dernières sauvegardes Google Drive et un fichier de l’appareil.

### Réglages

- Accès par la roue crantée de l’Historique.
- Choix du thème : clair, sombre ou automatique.
- Fond d’écran : 21 images (Bienvenue, Fente, Saut, Désert, Squat avant, Salle blanche, Cordes, Turquoise, Briques, Salle dorée, Épure, Râtelier, Barre, Géométrie, Kettlebell, Haltères, Squat, Poigne, Disques, Rack, Slam ball) ou aucun, propre à l’appareil ; sources sur la page `credits.html`.
- Sauvegarde Google Drive (connexion, état, déconnexion).
- Inviter quelqu’un : QR code vers l’application et son adresse.
- Soutenir l’app : lien « Offrir un café » vers Buy Me a Coffee (simple lien, aucun script tiers).
- Application : version, mises à jour, liens vers les règles de confidentialité et les conditions d’utilisation.
- Langue : français / anglais (`js/langue.js`).
- Petit bonhomme masqué par défaut, configurable (`js/bonhomme.js`).
- « Une idée ? Un souci ? » : envoyer un message à l’autrice sans transmettre tes données (`js/retours.js`).

---

## 🗂 Structure du projet

```text
suivi-fitness/
├── index.html          # Page principale
├── app.js              # Logique de l’application (constantes, état, données communes, déload, navigation, démarrage)
├── style.css           # Styles et thèmes
├── sw.js               # Service Worker (PWA)
├── manifest.json       # Configuration PWA
├── data.json           # Données par défaut
├── credits.html        # Crédits des images (fonds d'écran, illustrations)
├── presentation.html, confidentialite.html, conditions.html   # Pages publiques (Google : page d'accueil, confidentialité, conditions)
├── wallpapers/         # Fonds d’écran (images + vignettes)
├── CHANGELOG.md        # Historique des versions
├── LICENSE, NOTICE     # Licence (PolyForm Strict 1.0.0) et composants tiers
├── tests/              # Tests automatiques (voir tests/README.md)
├── tools/              # release.py (publier une version), empreintes.py (empreintes du cache), captures.py (captures et prototypes), assembler_site.py (site publié), design_tokens.py, nombre_or.py, planches.py
├── js/                 # 38 modules : catalogue.js, programmes.js, seance.js, seance_jour.js, historique.js, graphiques.js, analyse.js, theme.js, chronos.js, drive.js, sauvegarde.js, quick_input.js, quick_logic.js, glisser.js, compteur.js, zoom.js, records.js, trophees.js, langue.js, fiches.js, fiches_en.js, textes_en.js, aide.js, partage.js, retours.js, installation.js, mises-a-jour.js, demarrage.js, security.js, evenements.js, meta.js, periode.js, muscles.js, carte.js, bonhomme.js, chrono_tenu.js, exercices_perso.js, qrcode.js, Chart.js
├── css/                # Styles complémentaires (polices)
├── fonts/              # Polices embarquées
└── icons/              # Icônes de l’application et des exercices
```

---

## 🔄 Mise à jour de version

À chaque release, incrémenter simultanément :

- `version` dans `manifest.json` ;
- `APP_VERSION` dans `sw.js` ;
- `DATA_WRITER_VERSION` dans `app.js` (protection contre les régressions de données).

Le changement du Service Worker permet au navigateur de mettre à jour le cache et donc l’application sur les appareils déjà installés. Tenir aussi `CHANGELOG.md` et ce fichier à jour, et lancer les tests concernés (`python3 tests/run_tests.py --auto`, voir `tests/README.md`) avant chaque déploiement sur `dev`.

**Depuis la 1.8.87, une seule commande fait tout** : `python3 tools/release.py --titre "Texte court" --notes notes.md` lance les tests concernés, passe à la version suivante dans `manifest.json`, `sw.js` et le badge ci-dessus, ajoute l’entrée du `CHANGELOG.md`, crée le commit signé co-auteur, l’envoie sur `dev` et suit la publication. `--essai` montre ce qui serait fait ; `--etat` donne les versions de `dev` et de `main` ; `--production --confirme` fusionne `dev` dans `main` (seulement après accord explicite).

---

## ⚖️ Licence

Copyright (c) 2026 Jean-Philippe Alexander. Code publié sous la licence **[PolyForm Strict 1.0.0](LICENSE)**.

- ✅ **Autorisé** : utiliser l'application, lire le code, l'étudier, le tester à titre personnel et non commercial. Le code est public pour que chacun puisse vérifier ce que fait l'application de ses données.
- ❌ **Interdit** : redistribuer le code, le modifier, en publier une version dérivée ou l'utiliser à des fins commerciales sans accord écrit.
- Le nom « Mon Carnet de Salle », l'icône et les illustrations des exercices ne sont concédés sous aucune licence.
- Les composants tiers (Chart.js, qrcode-generator, jsQR, polices, icône Lucide) restent sous leur propre licence : voir [NOTICE](NOTICE).
- Les fonds d'écran (`wallpapers/`) viennent de Pexels (Kettlebell, Rack, Disques, Fente, Haltères), d'Unsplash (Barre et Slam ball : Eduardo Cano ; Poigne : Farkas Mario ; Râtelier : Ambitious Studio, Rick Barrett ; Squat : Tyler Raye) ou sont des créations de l'auteur générées par IA (Manus : Squat avant, Salle blanche, Cordes, Briques, Épure, Géométrie ; Meta AI : Saut, Désert, Turquoise, Salle dorée ; Artlist d'après Manus : Bienvenue). Ils restent sous la licence de leur source et ne sont pas couverts par celle de l'application. Les illustrations des exercices sont des créations de l'auteur générées avec Meta AI. Détail : [`NOTICE`](NOTICE) et page [Crédits des images](credits.html).

Seul le texte du fichier [LICENSE](LICENSE) fait foi. Pour toute autre utilisation, contacter l'auteur via le dépôt.

---

## 🌙 Prérequis

Aucun. L’application fonctionne avec HTML, CSS et JavaScript natifs.
