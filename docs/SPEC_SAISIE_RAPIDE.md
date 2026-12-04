# Spécification — Saisie rapide tactile (« Quick Sheet »)

> **Application** : Mon Carnet de Salle (`suivi-fitness`)  
> **Portée** : Onglet **Séance**, calcul de charge/tonnage et persistance de l’historique  
> **Modules** : `js/quick_logic.js` (calculs, objet `QuickLogic`, chargé avant `app.js`), `js/quick_input.js` (volet, objet `QuickInput`, chargé après `js/seance.js`), `js/seance.js` (champs de série et enregistrement de la séance), `app.js` (`exInfo`, `recalculateHistoryTonnages`, `tonnageMultiplier`, `normalizePrograms` qui reprend la mémoire de la saisie rapide), `index.html` et `sw.js` (chargement et cache hors ligne, vérifiés par `tests/test_decoupage.py`), `tests/selection.py`, `style.css` (section 1.8.92 en fin de fichier, pavé 1.8.122 juste après « Poids du corps seul », fond gris 1.8.127), `tests/quick_logic.test.mjs` (lancé par `tests/test_saisie_logique.py`), `tests/test_saisie_rapide.py`, `tests/test_entree_clavier.py`  
> **État (4 déc. 2026)** : dessinée et validée sur la maquette (planches 40 à 40j, en clair et en sombre ; détail dans `claude/SAISIE_RAPIDE_MAQUETTE.md` du projet). **Publiée sur la version de test en 1.8.92** ; 1.8.93 et 1.8.94 : « Mollets machine » et « Militaire haltères » ; **1.8.106 : disques posés retrouvés tels quels** (§4.3) ; **1.8.107 : mémoire par exercice dans la sauvegarde** (§4.4) ; **1.8.122 : pavé numérique dans le volet à la place du clavier du téléphone, choix gardé par exercice** (§8.1, planches 52a à 52f) ; **1.8.123 : virgule entre minutes et secondes dans les durées du pavé** (§8.1) ; **1.8.124 : second haltère en quinconce, poignée de taille fixe, Rowing unilatéral et Curl concentration comptés × 2 (« 2 côtés »)** (§7, planches 53a à 53f) ; **1.8.127 : fond gris derrière les haltères et la barre, ombre au sol plus réaliste, ronds −1 / +1 des haltères et intitulés « Poids d’un haltère » / « Ajouter un disque » retirés, corne de la presse raccourcie** (§2.3, §4.2, §6, §7.2) ; **1.8.128 : taille des disques des haltères en continu, en largeur et en hauteur** (§7.2) ; **1.8.129 : haltères de 0,5 et 1 kg** (§7.2) ; planches 56a à 56f pour les 1.8.127 à 1.8.129. Toutes en production depuis le 3 déc. **La maquette fait foi** quand elle diffère de cette spec ; les échelles sont celles du design system 1.8.91 (nombre d’or, voir le design system en ligne), les couleurs des poids, des barres et des boutons de saisie restent celles de la maquette.

---

## 1. Objectif et principes UX

La saisie rapide remplace le clavier numérique virtuel natif sur mobile lors de l’enregistrement des séries dans l’onglet **Séance**, afin d’offrir une manipulation **à une main, sans frappe, visuelle et adaptée au matériel réel** (barre olympique, barre courte, haltères, machines chargées de disques, machines à plaques et poulies, poids du corps, cardio).

### Principes directeurs

1. **Zéro clavier du téléphone** : sur un écran tactile (`pointer: coarse`), les champs `.set-input` de la séance sont en lecture seule (`readonly`, `aria-haspopup="dialog"`) ; un appui ouvre le volet du bas `#quick-sheet`. **Sur ordinateur, rien ne change** : les champs gardent le clavier.
2. **Deux façons de saisir dans le volet** (1.8.122, à sa demande) : les **pastilles et haltères** (par défaut) ou un **pavé numérique** qui tient dans le volet (§8.1). Le bouton en bas à gauche passe de l’un à l’autre : icône clavier vers le pavé, icône haltère vers les pastilles. **Le dernier choix est gardé pour chaque exercice** (`h49_quick_pad`, §4.4). Le clavier du téléphone n’est plus accessible depuis le volet (avant la 1.8.122, le bouton clavier fermait le volet et rendait le champ modifiable).
3. **Remplir ≠ cocher** : le bouton principal **« Remplir la série »** renseigne la ligne et recopie la charge sur les séries suivantes non cochées (sauf cardio), **sans cocher la série**. L’utilisateur reste maître de son chrono de repos et du moment où il coche la série.
4. **Ergonomie tactile unifiée** : ronds de **`56 × 56 px`** (`control-lg`) ; chevrons du râtelier d’haltères `44 × 44 px` (`control-md`) ; touches du pavé de 56 px de haut.
5. **Zéro débordement mobile** : `360–390 px` de large (vérifié par `tests/test_saisie_rapide.py`).
6. **Ce qu’on lit, pas comment on le calcule** : en tête, le **total seul** (« 95 kg », « 24 kg »).
7. **Style** : celui du design system 1.8.91 (voir §2.3).
8. **On retrouve ce qu’on a posé** (1.8.106) : en rouvrant le volet, les disques sont ceux qu’on avait mis, pas un calcul.

---

## 2. Architecture de l’interface (UI)

### 2.1 Structure générale du volet (`#quick-overlay` > `#quick-sheet`, sur la base du `.sheet` de l’app)

```text
┌──────────────────────────────────────────────────────────┐
│  (vignette 66,55)  Nom de l'exercice                     │  ← en-tête, sans indicateur de série
│                                                          │
│  Charge                      │  Réps                     │  ← intitulés gris 13 px
│  95 kg                       │  10                       │  ← valeurs (Saira 700, 28 px)
│  ┌────────────────────────┐  │  ( +5 )                   │
│  │ zone propre au matériel│  │  ( +1 )                   │  ← scène sur fond gris (1.8.127)
│  │ (barre, haltère, …)    │  │  ( −1 )                   │
│  └────────────────────────┘  │  ( −5 )                   │
│  râtelier / grille           │                           │
│                                                          │
│  [ ⌨ ]     [    Remplir la série    ]     ( × )          │  ← barre d’actions (56 | flex | 56)
└──────────────────────────────────────────────────────────┘
```

- **En-tête** (`.qs-head`) : illustration de l’exercice sur sa pastille (66,55 px, comme les lignes de Séance), puis son nom seul (17 px, 600, une ligne, « … » si trop long).
- **Zones séparées** (`.qs-zones`) : deux colonnes, chacune avec son intitulé gris en 13 px et sa valeur juste dessous, séparées par un filet vertical de 1 px `border`.
- **Colonne des répétitions** : 4 ronds `+5`, `+1`, `−1`, `−5`.
- **Barre d’actions** (`.qs-act`) : bascule pastilles / pavé (rond 56 : clavier, ou haltère quand le pavé est affiché), « Remplir la série » (`.btn`, 56 px), fermer (rond 56). Un appui hors du volet ou la touche Échap le ferme aussi.

### 2.2 Ce qui a été retiré
- Puces « Récent » (machines et poulies).
- Indicateur d’allure au cardio.
- Phrase « Lest ajouté (en négatif : machine d’assistance) » au poids du corps.
- Détail du calcul en tête.
- Passage au clavier du téléphone (1.8.122, remplacé par le pavé du volet).
- Ronds `−1` / `+1` de part et d’autre de l’haltère (1.8.127 : le râtelier suffit).
- Intitulés « Poids d’un haltère » (1.8.127, à sa demande) et « Ajouter un disque (de chaque côté) » (1.8.127 ; gardé comme `aria-label` du râtelier, lu par le lecteur d’écran seulement).

### 2.3 Style (design system 1.8.91)
- Volet `card-bg` sans poignée, coins hauts 34 px, marges 34 px en haut, 21 en bas, marge de page sur les côtés ; écarts de 13 px entre les blocs.
- Ronds gris clair `fill` (sombre : `set-field`), variable `--qs-key` ; libellés 15 px 600 (13 px pour les libellés longs) ; chiffres en Saira Semi Condensed 700, 28 px ; unités 15 px `text-muted`.
- **Fond gris de la scène (1.8.127, à sa demande : « fond gris clair sur la version claire et gris sombre sur la version sombre en arrière-plan de la zone représentant les haltères et poids »)** : `--qs-scene` = `fill` en clair, `set-field` en sombre, coins 13 px ; derrière l’haltère (`.qs-db`, 98 px de haut, dessin centré) et derrière la barre, la barre courte et la machine (`.qs-load`, dessin décalé de la marge de page, dont le manche part du bord gauche du fond). Sur ce fond, la gélule du poids de la barre prend `--qs-scene-key` (couleur des champs relevés, avec l’anneau `--qs-scene-ring` en clair) ; le champ « À vide » est à 8 px du bord. Le 3 déc., elle a trouvé le gris sombre peu visible, puis a demandé de **ne pas le changer**.
- **Ombres (1.8.127, à sa demande : « améliore la qualité de l’ombre fictive portée au sol »)** : plus de filtre de flou ; dégradés radiaux `qs-shd` (ombre large et douce posée au sol) et `qs-shc` (ombre de contact, plus foncée, sous chaque disque ou pied), définis dans `DEFS` ; mêmes ombres pour la barre, la barre courte, la machine et les haltères.
- Gélule du poids de la barre et champ « À vide » : 44 px de haut, coins 13 px.
- Lignes de choix (poids de la barre, barre courte) : coins 13 px, 56 ou 64 px de haut ; la ligne choisie est entourée de 2 px couleur du texte.
- Couleurs des disques, des barres, des haltères et des boutons de saisie : celles de la maquette, à ne pas modifier.
- **Écrans étroits (≤ 380 px, marge de page 20 px)** : écart entre les colonnes 8 px au lieu de 13, entre les disques du râtelier 5 px au lieu de 8, pour garder les ronds de 56 px.

---

## 3. Modalités selon le matériel et le type d’exercice

Le mode est choisi à l’ouverture par `QuickLogic.quickMode(nom, exInfo(nom))` :

| Mode | Condition | Commandes de charge | Répétitions / seconde mesure |
| :--- | :--- | :--- | :--- |
| **Barre olympique** (`barbell`) | `mode === 'weight'` et `isBarbellExercise` | Demi-barre sur fond gris + gélule du poids de la barre + râtelier 2 × 4 (1 à 25 kg) | Colonne `+5 / +1 / −1 / −5` |
| **Barre courte** (`shortbar`) | `mode === 'weight'` et `isShortBarExercise` | Demi-barre courte sur fond gris + gélule de la barre + râtelier réduit (1, 2,5, 5, 10, 15 kg) | Colonne `+5 / +1 / −1 / −5` |
| **Haltères** (`dumbbell`) | `mode === 'weight'` et `isDumbbellExercise` | Haltère sur fond gris (deux en quinconce si deux haltères) + râtelier 2 × 2 avec chevrons `‹ ›` (0,5, 1, puis 2 à 60 kg de 2 en 2) ; « × 2 » sous deux haltères, « 2 côtés » sous un haltère fait des deux côtés | Colonne `+5 / +1 / −1 / −5` |
| **Machine chargée de disques** (`platemachine`) | `mode === 'weight'` et `isPlateMachineExercise` | Montant de la machine sur fond gris avec le champ « À vide » + corne + râtelier complet (1 à 25 kg) | Colonne `+5 / +1 / −1 / −5` |
| **Machines à plaques et poulies** (`machine`) | `mode === 'weight'` (autres cas) | Grille 2 × 4 (`±10`, `±5`, `±2,5`, `±1`) | Colonne `+5 / +1 / −1 / −5` |
| **Poids du corps + lest** (`bw`) | `mode === 'bw'` | Grille 2 × 3 (`±5`, `±2,5`, `±1`) + bouton « POIDS DU CORPS SEUL » | Colonne `+5 / +1 / −1 / −5` |
| **Répétitions seules** (`reps`) | `mode === 'reps'` | Aucune | Ligne de 4 ronds (`−5, −1, +1, +5`) |
| **Durée seule** (`time`) | `mode === 'time'` | 3 lignes de 2 (`±30 s`, `±15 s`, `±5 s`), `−` désactivés à `0:00` | — |
| **Cardio** (`cardio`) | `mode === 'dist'` ou `'floors'` | Durée (`±5 min`, `±1 min`, `±30 s`) | Distance (`±1 km / 500 m / 250 m` ou `±10 km / 5 km / 1 km`) ou étages (`±10 / 5 / 1`) |

**Tirage menton** : saisie standard (machines à plaques et poulies). Tous les modes ont aussi le pavé numérique (§8.1).

---

## 4. Barre olympique

### 4.1 Exercices (`isBarbellExercise`)
- Liste explicite (`BARBELL_EXERCISES`) : *Squat*, *Soulevé de terre*, *Soulevé de terre roumain*, *Soulevé de terre jambes tendues*, *Hip thrust*, *Rowing barre*, *Shrugs barre*, *Développé couché*, *Développé incliné*, *Développé décliné*. (*Développé militaire* en est sorti en 1.8.93 : il devient *Militaire haltères*, §7.)
- Règle dynamique : tout exercice contenant le mot `barre`, **sauf `barre ez` et les exercices de la barre courte** (§5).

### 4.2 Visuel et interactions
1. **Demi-barre** : manche chromé moleté, bague laiton, manchon, disques ombrés, ombre portée au sol (§2.3), sur le fond gris de la scène. **Le manche passe sous la gélule et court jusqu’au bord gauche du fond gris.**
2. **Gélule du poids de la barre** (`.qs-bar-btn`) : libellé « 20 kg » par défaut. Le poids des barres **n’est jamais saisi à la main** : un appui ouvre le **choix du poids de la barre** (4 lignes de 56 px, poids en Saira 17 px, **diamètre du manche** en 13 px gris, petit dessin) : 10 kg · Ø 25 mm, 15 kg · Ø 25 mm, 20 kg · Ø 28 mm, 25 kg · Ø 32 mm (diamètres courants, à vérifier). Mémorisé par exercice (`h49_bar_weights`, §4.4).
3. **Disques** : jusqu’à 8 (`MAX_PLATES`), du plus lourd au plus léger vers l’extérieur, resserrés s’ils dépassent le manchon ; couleurs olympiques (`25` rouge, `20` bleu, `15` jaune, `10` vert, `5` blanc, `2,5` gris foncé, `1` acier). Toucher un disque posé le retire.
4. **Râtelier** (2 × 4) : 7 ronds cerclés de la couleur du disque (`1` à `25`) ; 8ᵉ rond (flèche vers le bas) : retire le dernier disque ajouté. Sans intitulé depuis la 1.8.127 (`aria-label` « Ajouter un disque de chaque côté »).

### 4.3 Valeur affichée et reprise
- Le **total seul** : « 95 kg » (barre comprise).
- **Disques posés à la main (1.8.106, à sa demande : « 10 + 5 + 5 validés reviennent en un disque de 20 »)** : « Remplir la série » retient, pour l’exercice, la composition posée d’un côté (`rememberPlates`, dans l’ordre d’ajout ; les **6 dernières**, la plus récente d’abord, sans doublon ; pas retenue si le total a été gardé tel quel faute de tomber juste, ni quand la série est remplie depuis le pavé). À la réouverture, `platesFor` reprend la **première composition qui redonne la charge du champ** avec la barre (ou le poids à vide) actuelle : 10 + 5 + 5 revient en 10 + 5 + 5. Vaut aussi pour les séries suivantes (la charge y a été recopiée) et après rechargement. Mêmes règles pour la barre courte (§5) et les machines chargées de disques (§6).
- Sinon (aucune composition retenue pour cette charge, ou barre changée depuis), la charge est décomposée en disques du plus lourd au plus léger (`computeBarbellLoad`) ; si elle ne tombe pas juste (ou est inférieure à la barre), le total est affiché tel quel (barre atténuée à 55 % si inférieure) jusqu’au premier disque touché.

### 4.4 Mémoire par exercice et sauvegarde (1.8.107, 1.8.122)
- Quatre mémoires par exercice : **poids de la barre choisi** (`h49_bar_weights`), **poids à vide des machines** (`h49_machine_empty`), **disques posés** (`h49_plates`), et depuis la 1.8.122 **mode de saisie** (`h49_quick_pad` : `{ "<exercice>": "pad" }` quand le pavé a été choisi en dernier ; absent = pastilles ; `QuickLogic.padFor` / `rememberPad`).
- Rangées dans l’état de l’app, `state.quickMemory = { h49_bar_weights: {…}, h49_machine_empty: {…}, h49_plates: {…}, h49_quick_pad: {…} }` (clés de `MEMORY_KEYS`), donc **dans la sauvegarde téléphone et Google Drive**, et recopiées dans `localStorage` sous les mêmes noms. Le volet passe par `QuickLogic.memoryStore` (lit dans l’état, sinon dans le téléphone ; écrit dans les deux, puis `saveState()`).
- `QuickLogic.adoptMemory(state, localStorage)`, appelé par `normalizePrograms()` (démarrage, restauration d’un fichier ou de Drive) : une mémoire apportée par la sauvegarde est recopiée dans le téléphone ; une mémoire absente de la sauvegarde (anciennes versions, ancienne sauvegarde) est reprise de ce que le téléphone savait. Rien à garder : pas de clé `quickMemory`.
- Renommer un exercice : ses mémoires sont rangées par nom, à renommer aussi si besoin.

---

## 5. Barre courte

- **Exercices** (`isShortBarExercise`) : *Curl barre EZ*, *Extension triceps couché* (barre EZ par défaut).
- **Barres** (liste fermée, valeurs courantes à vérifier) : droite 7 kg (120 cm), EZ 8 kg (120 cm, manche ondulé), EZ olympique 10 kg (120 cm), triceps 8 kg (86 cm).
- **Volet** : comme la barre olympique, sur le même fond gris ; manche ondulé pour l’EZ, droit sinon ; manchon fin, disques plus petits ; **serre-disque à ressort** collé contre le dernier disque. Exemple : 8 + 2 × (10 + 2,5) = **33 kg**.
- **Râtelier réduit** : 1, 2,5, 5, 10 et 15 kg.
- **Choix de la barre** : lignes de 64 px, poids, nom, dessin de la barre entière et cote (« 120 cm », 13 px gris). Mémorisé par exercice (`h49_bar_weights`, §4.4). Disques posés retrouvés comme au §4.3.

---

## 6. Machines chargées de disques

- **Exercices** (`isPlateMachineExercise`, `plateMachineSides`) : *Presse à cuisses*, *Hack squat* et **Mollets machine** (« Mollets » avant la 1.8.93, à sa demande) : disques de chaque côté (`aria-label` « Ajouter un disque de chaque côté ») ; *Mollets assis* (une seule corne, « Ajouter un disque »).
- **Volet** : montant noir de la machine avec le **champ du poids à vide posé dessus** (96 × 44 px, « À vide », « kg », clavier numérique), corne chromée (raccourcie de 25 unités en 1.8.127 pour tenir sur le fond gris), disques ; râtelier complet ; fond gris et ombres du §2.3.
- **Poids à vide** : saisi à la main, **gardé pour chaque exercice** (`h49_machine_empty`, §4.4) ; la charge affichée l’inclut. Exemples : 40 à vide + 2 × 25 = **90 kg** (Presse à cuisses) ; vide + 25 + 25 + 10 = **60 kg** (Mollets assis). Disques posés retrouvés comme au §4.3.

---

## 7. Haltères

### 7.1 Exercices
- **Détection** (`isDumbbellExercise`) : les exercices listés ci-dessous, ou tout nom personnalisé contenant `haltère` / `haltere` (hors `poulie` et `machine`).
- **Un haltère** (`dumbbellCountFor` = 1) : *Squat goblet*, *Hip thrust haltères*, *Rowing unilatéral*, *Pull-over*, *Curl concentration*, *Extension triceps haltère*, *Extension triceps en arrière* ; + nom personnalisé contenant `unilat`, `concentration`, `goblet`, `1 bras`, `un bras`, `1 main`, `une main`, `à deux mains`.
  - **Fait des deux côtés, l’un après l’autre** (1.8.124, à sa demande : « Pour le rowing unilatéral, calculer aussi x2 en poids total, les deux côtés sont faits » ; Curl concentration ajouté à sa demande) : *Rowing unilatéral*, *Curl concentration* (`BOTH_SIDES_EXERCISES`, `bothSidesFor` = 2) → **× 2**. Les autres exercices à un haltère restent **× 1** (Squat goblet, Hip thrust haltères, Pull-over : un haltère tenu à deux mains ; Extension triceps haltère / en arrière : non tranché). Un nom personnalisé n’est jamais compté deux côtés.
- **Deux haltères** (`dumbbellCountFor` = 2) → **× 2** : *Développé haltères*, *Développé incliné haltères*, *Écarté haltère*, *Écarté incliné haltères*, *Développé haltères assis*, *Développé rotatif haltères*, **Militaire haltères** (« Développé militaire » avant la 1.8.93, à sa demande ; « Développé militaire haltères » en 1.8.93, trop long), *Élévations latérales*, *Élévations frontales*, *Oiseau*, *Curl biceps*, *Curl incliné*, *Curl marteau*, *Rowing haltères*, *Shrugs haltères*, *Squat haltères*, *Squat bulgare*, *Fentes*, *Fentes marchées*, *Mollets haltères*, *Montées sur banc*, et tout haltère personnalisé bilatéral.
- **Multiplicateur** : `weightMultiplierFor(nom)` = le plus grand de `dumbbellCountFor` et `bothSidesFor` pour un exercice aux haltères, 1 sinon.

### 7.2 Visuel et interactions
1. **Scène** (`.qs-db`, 98 px de haut, fond gris `--qs-scene`, coins 13 px, depuis la 1.8.127) : un haltère réaliste centré (`dumbbellSvg(kg, count)`), posé au sol avec son ombre large et une ombre de contact sous chaque disque (§2.3 ; chaque haltère est un `g.qs-db-one`). Plus de ronds `−1` / `+1` depuis la 1.8.127 : le poids se choisit au râtelier.
   - **Deux haltères (1.8.124, à sa demande : « ajouter un haltère en quinconce derrière le premier »)** : le second est dessiné derrière le premier, décalé vers le haut et la droite (`DB_DX = 12`, `DB_DY = 12` unités du dessin ; 14 avant la 1.8.128), un peu plus sombre (même couleur assombrie à 78 %, dégradé `qs-dh2`), avec sa propre ombre. **« × 2 » sous les deux haltères** (gardé, à sa demande).
   - **Un haltère fait des deux côtés** (Rowing unilatéral, Curl concentration) : un seul haltère, **« 2 côtés »** dessous (même style que « × 2 »). Autres exercices à un haltère : rien dessous.
   - **Barre fixe (1.8.124, à sa demande : « la taille des barres d’haltère ne doit pas changer avec les poids, seule la taille des poids change »)** : échelle fixe `DB_PX = 0,77` px par unité ; **poignée, bagues et place de la poignée fixes** à tous les poids. Le cadre du dessin (`viewBox`, avec `DB_PAD = 16` unités de chaque côté et la hauteur du plus gros disque) est le même pour tous les poids : la barre ne bouge pas quand on change de poids.
   - **Taille des disques en continu (1.8.128, à sa demande : « fait varier un peu plus la taille des haltères avec le poids choisi », puis « agrandir un peu en hauteur aussi, sans changer les dimensions du fond gris »)** : `r = √((kg − 0,5) / 59,5)` (de 0 à 0,5 kg à 1 à 60 kg ; de 2 kg avant la 1.8.129) ; hauteur des disques et des embouts `s = 0,55 → 1,15` (`DB_SMAX = 1.15`), largeur `sw = 0,55 → 1,6` ; ombre large à l’échelle de la largeur. À 60 kg, le haut du disque arrive à ≈ 3 px du bord du fond gris (« × 2 » compris) : ne pas monter `DB_SMAX` sans agrandir le fond (1,2 touchait le bord ; elle a demandé de ne pas changer le fond). Avant la 1.8.128, trois paliers (`dumbbellTierFor` 44 / 56 / 70 : 63, 80, 100 %), fonction toujours exportée et testée mais plus utilisée par le dessin ; avant la 1.8.124, tout le dessin grandissait avec le poids.
2. **Couleur** (`dumbbellColorFor`) : du vert (2 kg, teinte 142°) au rouge (60 kg, 0°), saturation 62 %, luminosité 40 %, une couleur par poids pair (12 kg = #2CA527, comme la maquette), chiffres blancs ; 0,5 et 1 kg prennent la couleur de 2 kg (1.8.129).
3. **Râtelier 2 × 2** : 4 ronds pris dans la liste `QuickLogic.DUMBBELL_RACK` = **0,5, 1**, puis 2 à 60 kg de 2 en 2 (0,5 et 1 kg depuis la 1.8.129, à sa demande : « Il faut rajouter 1 et 0.5kg dans les haltères », puis son choix « Des haltères de 0,5 et 1 kg » plutôt que des boutons +1 / +0,5 ou un râtelier de 1 en 1). Ouvert sur la valeur saisie ou la dernière charge connue, placée en 2ᵉ position quand c’est possible (`computeDumbbellRackStart`) ; chevrons `‹ ›` pour avancer de 4 haltères dans la liste (`shiftDumbbellRackStart`, `rackIndex`, `rackAt`) ; chevron gauche grisé quand 0,5 kg est en tête, droit quand 60 kg est affiché. Poids écrits avec la virgule (« 0,5 »). L’haltère choisi est cerclé (anneau couleur du texte tracé à l’intérieur du rond). Sans intitulé depuis la 1.8.127 (« Poids d’un haltère » retiré, à sa demande).
4. **Reprise** : la série garde le poids d’un haltère, repris tel quel à la réouverture (même série et séries suivantes) ; rien à décomposer, donc rien à mémoriser (vérifié en 1.8.107).

### 7.3 Calcul et tonnage (décidé le 26 nov. ; deux côtés : 1.8.124)

| Donnée | Valeur | Ex. *Développé haltères* (12 kg × 10) | Ex. *Rowing unilatéral* (14 kg × 10) | Ex. *Squat goblet* (14 kg × 10) |
| :--- | :--- | :--- | :--- | :--- |
| **Sélection tactile** | poids **d’un** haltère | `12` | `14` | `14` |
| **Affiché en tête du volet** | poids × `weightMultiplierFor` | `24 kg` | `28 kg` (depuis la 1.8.124 ; avant `14 kg`) | `14 kg` |
| **Champ de la série, `set.weight`, `maxWeight`, `lastWeights`** | poids **d’un** haltère, comme avant | `12` | `14` | `14` |
| **`ex.totalVolume`, `session.tonnage`** | `set.weight × reps × tonnageMultiplier(nom)` | `240 kg` | `280 kg` (depuis la 1.8.124 ; avant `140 kg`) | `140 kg` |

- **Le tonnage compte les deux haltères, ou les deux côtés**, **anciennes séances comprises** : `recalculateHistoryTonnages()` (au démarrage) applique `tonnageMultiplier` (qui appelle `weightMultiplierFor`), comme l’enregistrement d’une séance (`js/seance.js`) ; le tonnage des anciennes séances de Rowing unilatéral et de Curl concentration double donc à la 1re ouverture de la 1.8.124. Records et courbes de charge sont inchangés (poids d’un haltère). (L’ancien principe `pairTotal`, qui mettait 24 dans la série, est abandonné.) Avec le pavé, la case « Charge » d’un exercice aux haltères reçoit, comme le champ de la série, le poids **d’un** haltère.

---

## 8. Autres modes

- **Machines à plaques et poulies** : grille 2 × 4 (`±10`, `±5`, `±2,5`, `±1`), bornée `[0 ; 500] kg`.
- **Poids du corps** : « PDC », « PDC + 5 kg », « PDC − 5 kg » (`[−150 ; +200]`) ; intitulé « Lest » ; grille 2 × 3 ; bouton « **POIDS DU CORPS SEUL** » (capitales, deux lignes, 128 × 44 px, 13 px) qui remet à « PDC ».
- **Répétitions seules** : ligne de 4 ronds.
- **Durée seule** : 3 lignes de 2 ronds.
- **Cardio 2 colonnes** : Durée (« min » et non « mn ») et Distance ; rameur, vélo elliptique, ski trainer `±1 km`, `±500 m`, `±250 m`, **valeur affichée en mètres pour le rameur et le ski trainer** (comme leur champ de série, ex. « 1 250 m »), en km pour le tapis et les vélos ; stair climber en étages. Sans indicateur d’allure.
- **« Remplir la série »** (`QuickInput.fill`) : écrit dans la ligne (événement `input`, donc brouillon et allure à jour), recopie la charge (poids, lest ou durée) sur les séries suivantes **non cochées** du même exercice (hors cardio), retient les disques posés (§4.3, pastilles seulement), puis ferme le volet. Même chose depuis le pavé (§8.1).

### 8.1 Pavé numérique (1.8.122–1.8.123, planches 52a à 52f)

Demande (2 déc. 2026) : « changer la redirection faite par le bouton de saisie clavier : il renvoie vers un clavier personnalisé qui tient dans l’espace du pop-up ; l’icône du clavier devient une icône de retour à la saisie par pastilles et haltères ; le dernier choix de mode de saisie est mémorisé pour chaque exercice ». Rendu montré sur captures du code prêt, validé tel quel. Puis (1.8.123, sa question « pour la saisie des champs de temps cardio, la virgule pourrait être utilisée non ? ») : virgule entre minutes et secondes.

```text
┌──────────────────────────────────────────────────────────┐
│  (vignette)  Développé couché                            │
│  ┌──────────────────────┐  ┌──────────────────────┐      │
│  │ Charge               │  │ Réps                 │      │  ← cases (case choisie cerclée 2 px texte)
│  │ 82,5 kg              │  │ 10                   │      │
│  └──────────────────────┘  └──────────────────────┘      │
│  [ 1 ] [ 2 ] [ 3 ] [ ⌫ ]                                 │
│  [ 4 ] [ 5 ] [ 6 ] [ , ]                                 │  ← touches 56 px, coins 13 px, gris --qs-key
│  [ 7 ] [ 8 ] [ 9 ] [ ± ]                                 │
│  [        0        ] [ › ]                               │
│  ( haltère )   [ Remplir la série ]   ( × )              │
└──────────────────────────────────────────────────────────┘
```

- **Cases** (`.qs-pf`, `padFields()`) : elles reprennent le texte des champs de la série, comme le clavier du téléphone le faisait. Charge (kg) + Réps pour les modes à charge ; « Lest » + Réps au poids du corps ; Réps seule ; Durée seule ; cardio : Durée + Distance (m pour le rameur et le ski trainer, km pour le tapis et les vélos) ou Étages. Intitulé gris 13 px, valeur Saira 700 28 px, unité 15 px `text-muted` ; fond `--qs-key`, coins 13 px, case choisie entourée de 2 px couleur du texte (comme une ligne de choix de barre).
- **Case choisie à l’ouverture** : celle du champ touché dans la série (Kg ou Réps). Toucher l’autre case la choisit ; la touche `›` passe à la case suivante (grisée s’il n’y a qu’une case).
- **Frappe** : le premier chiffre tapé après le choix d’une case remplace sa valeur, les suivants s’ajoutent ; `⌫` efface le dernier caractère ; deux chiffres au plus après la virgule ; 5 chiffres au plus (3 pour les réps, 6 pour une distance en mètres ou des étages).
- **Touches grisées** (opacité 35 %, comme les ronds) : `,` pour les réps, les mètres et les étages ; `±` hors poids du corps ; `⌫` quand la case est vide.
- **Poids du corps** : case vide = « PDC » ; `±` passe du lest à l’assistance (« PDC − 10 kg » écrit « -10 » dans la série).
- **Durées** (cardio, planche, tout exercice en durée) : sans virgule, les chiffres tapés à la suite se lisent comme un minuteur (1, 3, 0 → 1:30 ; 1, 5, 3, 0 → 15:30). **Avec la virgule (1.8.123), minutes puis secondes** : 15 , 30 → 15:30 ; 20 , → 20:00 ; 1 , 5 → 1:05 (les chiffres après la virgule sont des secondes, pas une fraction de minute ; 2 au plus ; 75 secondes deviennent 1:15 de plus). Pendant la frappe, la case montre « : » à la place de la virgule (« 15:3 ») ; la série reçoit `m:ss` (`padSec`, `padOut`).
- **Retour aux pastilles** (icône haltère, `aria-label` « Revenir aux pastilles ») : le volet repart des valeurs du pavé comme s’il s’ouvrait sur ces champs (82,5 kg reviennent en disques, `setup()`). **Vers le pavé** (icône clavier, « Passer au pavé numérique ») : les cases reprennent les valeurs des pastilles (`values()`, mêmes textes que « Remplir la série »).
- **Mémoire** : chaque bascule écrit le choix pour l’exercice (`rememberPad`, §4.4) ; le volet s’ouvre ensuite directement sur le pavé pour cet exercice, pas pour les autres.
- **Code** : `js/quick_input.js` (`setup`, `values`, `padFields`, `padFromQuick`, `padKey`, `padSec`, `padOut`, `padShow`, `padHtml`, `padToQuick`, actions `kb`, `pills`, `pad-field`, `pad-key`) ; `style.css` (`.qs-pfs`, `.qs-pf`, `.qs-pad`, `.qs-key`) ; `js/quick_logic.js` (`PAD_KEY`, `padFor`, `rememberPad`). L’ancien `keyboard()` et `data-allow-keyboard` sont retirés.

---

## 9. Tests et vérifications

- **Tests unitaires** (`tests/quick_logic.test.mjs`, `node --test`, via `tests/test_saisie_logique.py`, groupe `seance` ; résultat lu quel que soit le rapporteur de node) : listes vérifiées contre le catalogue ; nombres et bornes ; classement (Mollets machine, Militaire haltères compris) ; × 2 / × 1, **haltères dessinés (`dumbbellCountFor`) et deux côtés (`bothSidesFor`, Rowing unilatéral et Curl concentration × 2, Squat goblet × 1)** ; barre, barre courte, machine (poids à vide) ; **râtelier des haltères (0,5 · 1 · 2 · 4 en tête, ouverture et chevrons sur la liste, 1.8.129)**, couleurs (identiques à la maquette) et paliers des haltères ; cardio ; mémoire par exercice ; **disques posés** (composition reprise, autre charge ou autre barre → calcul, propre à chaque exercice, plus récente d’abord, sans doublon, 6 au plus, machine d’un seul côté) ; **mémoire dans la sauvegarde** (reprise du téléphone, recopie dans le téléphone, écriture dans l’état et le téléphone).
- **Tests d’écran** (`tests/test_saisie_rapide.py`, groupe `seance`, 118 contrôles) : téléphone simulé ; les 10 modes (plus le Rowing unilatéral depuis la 1.8.124) à 390 et 360 px, clair et sombre, sans débordement ni erreur ; choix de la barre ; « Remplir la série » remplit sans cocher et recopie sur les séries suivantes non cochées seulement ; reprise des disques ; **10 + 5 + 5 retrouvés à la réouverture, sur la série suivante, après rechargement et après restauration d’une sauvegarde** ; poids de la barre et poids à vide gardés ; haltère repris à la réouverture ; **haltères 1.8.124** (deux haltères dessinés pour Curl biceps, même taille de dessin et de poignée à 4, 12 et 30 kg, disques qui grandissent ; Rowing unilatéral : un haltère, « 2 côtés », 24 kg en tête, la série garde 12) ; **1.8.127** (fond gris derrière la barre et les haltères, aucun filtre de flou `[filter]`, 3 ellipses d’ombre par haltère, plus d’intitulé ni de ronds −1 / +1, « Ajouter un disque » lu par le lecteur d’écran seulement) ; **1.8.129** (0,5 kg en tête du râtelier, chevron gauche grisé, 0,5 kg choisi → 1 kg en tête pour le Rowing unilatéral) ; Mollets assis d’un seul côté ; poids du corps ; durée ; cardio ; **pavé numérique** (affiché, aucun champ au clavier, bouton haltère, sans débordement, 42,5 × 12 écrits et charge recopiée, rouvert de lui-même sur la case touchée, pas pour les autres exercices, retour aux pastilles avec la valeur tapée et gardé, assistance −5 aux tractions, ± grisé et virgule permise pour une durée, 1-3-0 → 1:30, 15,30 → « 15:3 » puis 15:30, 20, → 20:00, 1,5 → 1:05, choix dans `state.quickMemory`) ; tonnage × 2 (Curl biceps, Rowing unilatéral, Curl concentration) et × 1 (Squat goblet, Développé couché) ; nouveaux noms repris dans l’historique et les dernières charges ; sur ordinateur, champs au clavier comme avant. `tests/test_entree_clavier.py` : sur écran tactile, pavé puis « Remplir la série » sans fenêtre. Captures dans `/tmp/saisie_rapide`. Après `pg.reload()`, la séance de test repart neuve : refaire `ouvrir(pg, SEANCE, 600)` et ressaisir le champ. Sur tactile, les champs de série sont en lecture seule : pour une capture, poser la valeur par script (`e.value = …`) avant de toucher le champ. Un chevron grisé ne se clique pas (Playwright attend 30 s) : viser `[data-act="rack"][data-v="-1"]:not([disabled])`. À 104 % (captures de la maquette), le contrôle de débordement signale la barre et la presse (`qs-zone 248>240`) : le dessin dépasse sous le fond gris, sans effet visible ; à 100 % (tests), rien.
- **Noms d’exercice** : un nom trop long passe sur deux lignes dans Séance, l’éditeur et « Ajouter un exercice » ; `test_mise_en_page.py` et `test_agrandissement.py` le signalent (suite complète à lancer après un renommage).
- **Découpage (1.8.90)** : les deux fichiers sont dans `index.html`, dans `ASSETS` de `sw.js` et dans `FICHIERS` de `tests/selection.py` ; `tests/test_decoupage.py` passe.

---

## 10. Référence visuelle

- **La maquette** (planches 40 à 40j, rangées claire et sombre, aux échelles 1.8.91, avec l’ancien dessin d’haltère ; pavé numérique : planches 52a à 52f, captures 1.8.122, rangée y = 31136 ; la 52c montre encore la virgule grisée pour la durée, permise depuis la 1.8.123 ; haltères 1.8.124 : planches 53a à 53f, captures 1.8.124, rangée y = 32396, encore avec les ronds −1 / +1 et sans fond gris ; **état actuel du dessin (fond gris, ombres, tailles en continu, 0,5 et 1 kg) : planches 56a à 56f, captures 1.8.129, rangée y = 36176**).
- Les captures des fichiers du projet (« Screenshots pour SAISIE_RAPIDE ») viennent d’une ancienne version (prototype de Gemini). À ne plus suivre.
