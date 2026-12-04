# Maquette — « Programme nouvel usager »

*Index de la seule maquette de référence (artifact Design sur claude.ai). Les écrans de l'application sont des **captures de l'app** (390 × 844 px, à 104 %, thème clair sauf mention, données d'exemple des tests) ; la version de chaque capture est dans le titre de sa planche (« capture 1.8.xx »), de la 1.8.38 à la 1.8.136. Les planches de référence restent dessinées. La maquette en ligne fait foi ; ce document liste ses écrans pour le contexte du projet. **Nettoyée le 2 décembre 2026** (à sa demande) : explorations anciennes, avant / après du nombre d'or et planches remplacées par de plus récentes retirées, titres corrigés, rangées resserrées ; tout reste dans l'historique de l'artifact.*

Lien : https://claude.ai/artifact/H1A5wHFiHg629kJvoTcW4W

**Règle de travail** : tout changement visuel est d'abord montré (planche de la maquette, ou captures du code prêt), puis validé, avant d'être déployé sur `dev`. Chaque titre de planche indique si elle est appliquée et dans quelle version de l'app. Une évolution d'un écran existant se dessine **sur sa planche** : la capture est alors remplacée par un redessin modifiable de l'écran, dans le même style.

**Rangées du haut et rangées du bas** : les rangées du haut (planches 1 à 39g) sont des captures des 1.8.38 à 1.8.89 ; elles montrent encore l'ancien menu (onglet Séance, roue Réglages en haut des écrans), le point vert devant « Programme actif », « En mémoire » toujours ouverte, « Allure » pleine largeur sous un cardio. Les rangées du bas montrent les évolutions récentes et font foi pour ce qu'elles montrent :
- **1.8.95** (navigation, planches 44b, 44d, 44e) : menu Programmes · Progression · Historique · Réglages, Séance ouverte depuis la tuile avec une flèche retour ;
- **1.8.97** (petit bonhomme, 45a à 45e) ; **1.8.99** (« En mémoire » repliable, 46b, 46c) ; **1.8.104–1.8.105** (chrono et cadence des cardios, 47a à 47f) ; **1.8.112** (record du suivi cardio, 48a à 48d) ;
- **1.8.114** (49a à 49f) : haltère penché devant « Programme actif » et dans le menu, nombre « En mémoire » en ambre, durée et point vert clignotant dans le menu pendant la séance ;
- **1.8.115** (50a, 50b) : carte « Écran pendant la séance » des Réglages ;
- **1.8.116–1.8.117** (51a à 51f) : double confirmation avant de perdre la séance en cours (« Activer » / « Réactiver » et mise en mémoire) ;
- **1.8.118–1.8.119, 1.8.121, 1.8.125** (58a à 58h) : tuile active plus basse, page détail du programme avec durée estimée et origine, fenêtre « Nouvelle version » ;
- **1.8.122** (52a à 52f) : pavé numérique du pop-up de saisie rapide ;
- **1.8.124** (53a à 53f) : haltères du pop-up de saisie rapide (second haltère en quinconce, poignée fixe, « 2 côtés ») ;
- **1.8.127 à 1.8.129** (56a à 56f) : pop-up de saisie rapide avec fond gris, ombre plus réaliste, sans ronds −1 / +1 ni intitulés, disques à la taille du poids, haltères de 0,5 et 1 kg ;
- **1.8.130** (57a à 57d) : petit bonhomme masqué par défaut ;
- **1.8.131** (54a à 54f en clair, 55a à 55f en sombre) : installer l'app sur l'écran d'accueil (fenêtre du premier lancement selon le téléphone, carte des Réglages).

Rangées dans l'ordre, de haut en bas : premier lancement (y = 0), créer (1244), accueil (2488), modifier (4158), Séance (5402), Progression / Historique / Réglages (6646), références (7890), voiles (9870), style unique (10914), Google et icône (14194), « Avec notre aide » (15438), saisie rapide clair (18256) et sombre (19616), navigation 1.8.95 (21056), petit bonhomme (22316), « En mémoire » (23576), chrono cardio (24836), record cardio (26096), menu 1.8.114 (27356), écran allumé 1.8.115 (28616), double confirmation 1.8.116 (29876), pavé numérique 1.8.122 (31136), haltères 1.8.124 (32396), installer l'app 1.8.131 clair (33656) et sombre (34916), saisie rapide 1.8.127–1.8.129 (36176), petit bonhomme masqué 1.8.130 (37436), tuile active, page détail et « Nouvelle version » (38696). **Prochaine rangée à y = 39956, titre à y = 39696.**

## Premier lancement et restauration

| Écran | Fichier |
|---|---|
| 1 · Premier lancement : « Bienvenue sur » manuscrit, MON CARNET DE SALLE en haut ; champ du prénom et flèche sur une ligne, à la hauteur des haltères ; fond « Bienvenue » imposé ; ni menu ni + (1.8.62–1.8.73, capture 1.8.76 ; depuis la 1.8.131, dans le navigateur d'un téléphone, la fenêtre « Installe l'app » s'ouvre d'abord par-dessus : planches 54a à 55f ; depuis la 1.8.135, en sombre pour un nouvel usager) | `Vide.dc.html` |
| 1b · Après le film : « Bonjour Carine », phrase manuscrite, texte d'aide en bas, le + clignote (anneau rouge) jusqu'au premier appui (capture 1.8.76 ; depuis la 1.8.136, le + du texte est aussi un bouton, aspect inchangé) | `VideAide.dc.html` |
| 1c · Film d'accueil : prénom saisi, film sous le voile avec « Bonjour Carine » dès la 1re seconde, fin sur l'image HD et texte d'aide qui monte du bas (1.8.72–1.8.75, capture 1.8.76) | `FilmAccueil.dc.html` |
| 2 · Restaurer, connexion Google Drive | `RestaurerConnexion.dc.html` |
| 3 · Restaurer, choix des programmes | `RestaurerListe.dc.html` |

## Créer un programme ou une séance libre

| Écran | Fichier |
|---|---|
| 4 · Ajouter (bouton +) : « Une séance » puis « Un programme », puis Restaurer, Recevoir, « Avec notre aide » (1.8.63 ; la capture 1.8.69 montre encore « Avec notre aide » « bientôt ») | `Main.dc.html` |
| 5 · Éditeur de programme vide | `EditeurVide.dc.html` |
| 6 · Éditeur de programme ; Développé couché en double, en fin de séance (1.7.59) | `Editeur.dc.html` |
| 6b · Enregistrer avec des séances vides (1.7.28) | `EditeurIncomplet.dc.html` |
| 6c · Retour sans enregistrer (1.7.29) | `EditeurRetour.dc.html` |
| 7 · Ajouter un exercice ; un exercice déjà présent reste choisissable, « Déjà dans la séance · ajouter encore » (1.7.59) | `Ajout.dc.html` |
| 7d · Filtre « Polyarticulaires » (1.7.34) | `AjoutPoly.dc.html` |
| 8 · Ajouter un exercice (depuis 5) | `AjoutVide.dc.html` |
| 9 · Créer une séance libre ; 1× en pointillés couleur du texte (capture 1.8.69) | `Libre.dc.html` |
| 10 · Ajouter un exercice (depuis 9) | `AjoutLibre.dc.html` |

- **Le même exercice plusieurs fois dans une séance** (1.7.59, planches 6 et 7) : un exercice déjà présent reste choisissable ; le second passage s'ajoute en fin de séance, sans numéro, avec ses propres séries ; en Séance, une ligne de plus au même nom ; progression, records et bilan additionnent les passages.
- **Bouton du bas de l'éditeur** : « Enregistrer » partout depuis la 1.8.126 (les planches 5 à 10, 17 et 20 montrent encore les anciens libellés).

## Avec notre aide (1.8.78–1.8.89, planches 38e à 39g)

Captures du prototype dans l'app (390 px, clair, fond blanc). Règles et textes : `claude/ACCOMPAGNEMENT_CREATION.md`.

| Écran | Fichier |
|---|---|
| 38e · « Avant de commencer » : avertissement, carré « J'ai lu et j'accepte », Continuer grisé ; à chaque ouverture (1.8.89) | `AideAvertissement.dc.html` |
| 38f · « Avant de commencer » : case cochée, Continuer actif (1.8.89) | `AideAvertissementOk.dc.html` |
| 39 · Question 1 sur 5 : ton objectif ; barre de progression en 5 tirets, Retour / Suivant, sans menu | `AideObjectif.dc.html` |
| 39a · Question 2 sur 5 : où en es-tu | `AideNiveau.dc.html` |
| 39b · Question 3 sur 5 : temps par séance | `AideDuree.dc.html` |
| 39c · Question 4 sur 5 : séances par semaine, encadré ambre avec la main | `AideSeances.dc.html` |
| 39d · Question 5 sur 5 : matériel (cases multiples pour « Un peu de matériel ») | `AideMateriel.dc.html` |
| 39e · Résultat « une séance » (« Premiers pas »), « Pourquoi ce choix ? », phrase de rappel grise (1.8.89) | `AidePropSeance.dc.html` |
| 39f · Résultat « programme » (« Prise de masse »), « + de détail », phrase de rappel grise (1.8.89) | `AideProposition.dc.html` |
| 39g · Résultat « programme » avec le détail ouvert | `AidePropDetail.dc.html` |

- **Réponses** : sans gélule ; cercle (choix unique) ou carré (choix multiple) vide, coche verte épaisse une fois choisie. **Boutons** : « Retour » gris clair et « Suivant » gris foncé sur une ligne.

## Accueil de l'onglet Programme

| Écran | Fichier |
|---|---|
| 11 · Premier programme actif | `Rempli.dc.html` |
| 12 · Programme actif, en mémoire ; « Bonjour + prénom », « C'est parti » en vert (capture 1.8.64 ; état actuel : planches 58a et 58e, tuile 1.8.121 sans petit bonhomme) | `Pause.dc.html` |
| 13 · Détail de la prochaine séance (ancien détail sous la tuile, remplacé en 1.8.118 par la page « Ton programme » : planches 58b, 58c, 58f, 58g) | `PauseDetail.dc.html` |
| 14 · Écran 12 avec le fond Kettlebell | `PauseKettlebell.dc.html` |
| 15 · Séance libre active (« Séance libre active ») | `LibreActive.dc.html` |
| 16 · Aucun programme actif | `Memorisee.dc.html` |
| 35 · Bilan du mois : post-it du 1er au 10, pop-up centré avec OK (1.7.50–1.7.51) | `BilanMois.dc.html` |

- **Accueil manuscrit** : « Bonjour, » ou « Bonsoir, » puis une phrase selon la situation (bilan du mois, déload, retour après 10 jours, séance faite…), plusieurs variantes, une par jour. Plus de titre « Programmes » : « MON CARNET DE SALLE » partage sa ligne avec le bouton +.
- **Bilan du mois** : post-it jaune de 100 px, incliné, du 1er au 10 du mois s'il y a eu une séance le mois précédent ; pop-up comparé au mois précédent, un seul bouton « OK » ; archives dans Progression (planche 25).
- **Espacements** : un écart = une seule marge (`test_marges_doublees.py`) ; 13 px entre une icône de 44 px et le titre qui la suit.

## Modifier et supprimer (appui long)

| Écran | Fichier |
|---|---|
| 17 · Modifier un programme (bas de l'éditeur) ; Partager le programme : lien ou QR code (1.7.52) | `Modifier.dc.html` |
| 18 · Ajouter un exercice (depuis 17) | `AjoutModif.dc.html` |
| 19 · Supprimer un programme | `Supprimer.dc.html` |
| 20 · Modifier une séance libre ; Partager le programme (1.7.52) | `LibreModif.dc.html` |
| 21 · Supprimer une séance libre | `SupprimerLibre.dc.html` |

- **Partager** : « Envoyer le lien » ou « Afficher le QR code » ; seuls partent les séances, les exercices, leur nombre de séries et l'objectif, jamais l'historique ni les charges. **Recevoir** (planche 4) : depuis la 1.8.120, « Scanner un QR code » en bouton principal, « ou », puis le lien et « Télécharger le programme » (pas de planche) ; « Programme reçu ». En mémoire : « Reçu · 10 exercices » jusqu'à la première activation.

## Séance

| Écran | Fichier |
|---|---|
| 22 · Séance du programme actif ; titre, échauffement, pause à côté des séries, bouton « Déload −20 % » (capture 1.8.54 : roue Réglages et allure de l'époque ; état actuel : planches 44b, 47a à 47f, 49b) | `Seance.dc.html` |
| 22c · Séance terminée : « Bravo ! », tonnage, nouveau record (1.7.27 ; depuis la 1.8.110, les records comptent tout l'historique, poids du corps compris) | `SeanceFin.dc.html` |
| 23 · Séance libre en cours (« Dorsaux ») (capture 1.8.69 ; depuis la 1.8.95, flèche retour à la place de 1×) | `SeanceLibre.dc.html` |
| 38 · Fiche d'un exercice : appui long sur n'importe quelle image d'exercice (capture 1.8.60 ; depuis la 1.8.118, un toucher simple suffit, sans zoom) | `FicheExercice.dc.html` |

- **Saisie rapide** (1.8.92) : planches 40 à 40j (clair et sombre), détaillées dans `claude/SAISIE_RAPIDE_MAQUETTE.md` (leurs haltères sont d'avant la 1.8.124) ; pavé numérique (1.8.122) : planches 52a à 52f ; haltères (1.8.124) : planches 53a à 53f ; fond gris, ombre, tailles des disques, 0,5 et 1 kg (1.8.127–1.8.129) : planches 56a à 56f, qui font foi pour le dessin.

## Onglets Progression, Historique et Réglages

| Écran | Fichier |
|---|---|
| 25 · Progression ; mois terminés cliquables et « Tous les bilans » (capture 1.8.54, avec la roue Réglages de l'époque ; record du suivi cardio : planches 48a à 48d) | `Progression.dc.html` |
| 25b · Progression par exercice : 1RM estimé en pointillé ; chevron de 20 px sur le choix de l'exercice (capture 1.8.86 ; depuis la 1.8.111, courbe du programme choisi, records de tout l'historique) | `ProgressionRM.dc.html` |
| 25c · Exercice au poids du corps : répétitions plutôt que charge (1.7.35) | `ProgressionPDC.dc.html` |
| 25d · Trophées : records de chaque mois en barres fines dorées (1.7.67–1.7.69) | `Trophees.dc.html` |
| 26 · Progression, choix du programme (capture 1.8.69) | `ProgressionChoix.dc.html` |
| 26b · Voir les statistiques de : point vert devant « En cours », « En pause depuis le … » en ambre (capture 1.8.69) | `StatsPerimetre.dc.html` |
| 27 · Historique ; « 33 séances », « depuis juillet 2026 », sans filtre (capture 1.8.69, avec la roue Réglages de l'époque) | `Historique.dc.html` |
| 27b · Restaurer une sauvegarde : nombre de séances sous chaque sauvegarde (capture 1.8.89) | `HistoriqueRestaurer.dc.html` |
| 27c · Historique › Sauvegarder : sur le téléphone ou sur le Drive (1.7.61–1.7.62) | `HistoriqueSauvegarder.dc.html` |
| 27d · Après « OK » en fin de séance : fine barre verte sous la nouvelle séance pendant l'envoi sur le Drive (1.8.50 ; planche animée) | `HistoriqueSauvegardeC.dc.html` |
| 28 · Détail d'une séance passée | `HistoriqueDetail.dc.html` |
| 28b · Supprimer une séance de l'Historique : la ligne clignote 3 fois puis se replie (1.8.51 ; planche animée) | `HistoriqueSuppression.dc.html` |
| 29 · Réglages ; « Ton prénom », « Offrir un café » (capture 1.8.63 ; Réglages dans le menu : planche 44d ; carte « Petit bonhomme » : 45d et 45e, sur « Masqué » par défaut depuis la 1.8.130 : 57b et 57d ; carte « Écran pendant la séance » : 50a et 50b ; carte « Installer l'app » en tête : 54f et 55f ; carte « Une idée ? Un souci ? » de la 1.8.132 : pas de planche) | `Reglages.dc.html` |
| 29b · Réglages › Fond d'écran : images rangées par style + Aucun | `ReglagesFond.dc.html` |
| 29c · Réglages › Inviter quelqu'un : QR code et adresse | `ReglagesInviteQR.dc.html` |
| 37 · Version de test : pastille « TEST » (1.7.66) | `VersionTest.dc.html` |

- **Couleurs inversées** (1.8.52–1.8.54) : un seul gris inverse du thème (#E4E4E9 en sombre, #2E2E35 en clair) pour ce qui se pose sur l'écran (menu, série en cours, − / +, pastille cardio, pastilles d'exercice, gélules, boutons de Progression, Historique et Réglages, flèches retour).
- **Une seule règle de record**, commune aux bilans, trophées, « Records battus ce mois-ci », fenêtre de fin de séance et courbes de Progression ; toujours sur tout l'historique. Un premier passage n'est pas un record.
- **Interface agrandie** (1.8.34) : 110 % dès 412 px de large ; les captures de la maquette (390 px) sont à 104 %.

## Références, voiles et style unique

| Écran | Fichier |
|---|---|
| 30 · Couleurs de tuile et pastilles de séance | `Couleurs.dc.html` |
| 31 · Voile du fond, onglet Programmes (1.7.12) | `VoileProgrammes.dc.html` |
| 32 · Voile du fond, autres onglets (1.7.13) ; aussi l'éditeur et « Avec notre aide » | `VoileAutres.dc.html` |
| 33 · Image d'origine, sans voile | `VoileAucun.dc.html` |
| Fenêtres de confirmation et messages, style unique (1.7.29 ; double confirmation de la 1.8.116 : planches 51a à 51f ; étapes numérotées de la 1.8.131 : planches 54a à 55f ; liste des nouveautés de la 1.8.125 : planches 58d et 58h) | `Fenetres.dc.html` |

## Navigation 1.8.95 : la séance se range sous Programmes (planches 44b, 44d, 44e)

| Écran | Fichier |
|---|---|
| 44b · Séance ouverte depuis la tuile : flèche retour, Programmes allumé, chrono lancé (capture 1.8.95, ancienne icône du menu) | `NavSeance.dc.html` |
| 44d · Réglages dans le menu : onglet allumé, sans « Retour » (capture 1.8.95) | `NavReglages.dc.html` |
| 44e · Séance, sombre (capture 1.8.95) | `NavSeanceSombre.dc.html` |

- **Menu** : Programmes · Progression · Historique · Réglages ; plus de roue dentée en haut des écrans ; la pastille « mise à jour » est sur l'onglet Réglages. **Séance** : s'ouvre depuis la tuile, chrono lancé tout de suite ; la flèche retour ramène à l'accueil et la séance continue (bouton vert de la tuile « 12:34 → »).

## Petit bonhomme pixel (planches 45a à 45e ; 1.8.97–1.8.98)

| Écran | Fichier |
|---|---|
| 45a · Accueil : il s'entraîne entre l'accueil manuscrit et « Programme actif » (capture 1.8.97) | `BonhommeAccueil.dc.html` |
| 45b · Accueil, sombre (capture 1.8.97) | `BonhommeAccueilSombre.dc.html` |
| 45c · Avec le post-it du bilan : demi-tour avant le post-it, porte seulement à gauche (capture 1.8.98) | `BonhommePostit.dc.html` |
| 45d · Réglages : carte « Petit bonhomme », Affiché / Masqué (capture 1.8.97) | `BonhommeReglages.dc.html` |
| 45e · Réglages, sombre (capture 1.8.97) | `BonhommeReglagesSombre.dc.html` |

- Zone de 77 px ; une seule couleur, celle du texte ; 13 exercices, jamais deux fois le même de suite ; deux allers-retours avant de repartir par sa porte d'arrivée, absent 60 à 90 s (1.8.103) ; il dort quand la séance du jour est faite (1.8.113). Les animations ne se voient que dans l'app et dans la fiche du design system en ligne. **Masqué par défaut depuis la 1.8.130** (planches 57a à 57d) : les planches 45a à 45e le montrent avec « Affiché » choisi.

## « En mémoire » repliable (planches 46b et 46c ; 1.8.99)

| Écran | Fichier |
|---|---|
| 46b · « En mémoire » dépliée après un appui sur la ligne : flèche vers le haut (capture 1.8.99, nombre encore en gris) | `MemoireDepliee.dc.html` |
| 46c · « En mémoire » dépliée, sombre (capture 1.8.99) | `MemoireDeplieeSombre.dc.html` |

- Repliée à chaque ouverture de l'app (voir 49a) ; toute la ligne est le bouton (44 px) ; « En mémoire · 2 » (nombre en ambre depuis la 1.8.114) et flèche de 24 px. Mettre le programme actif en mémoire n'ouvre plus la liste (1.8.113) ; repliée, 8 px jusqu'à l'astuce ; dépliée, elle se replie seule après 8 s (1.8.118).

## Chrono et cadence des cardios (planches 47a à 47f ; 1.8.104–1.8.105)

| Écran | Fichier |
|---|---|
| 47a · Chrono arrêté : pastille jusqu'au bord du champ Distance, cadran, 0:00, ▶ | `ChronoArrete.dc.html` |
| 47b · Chrono en marche : l'arc et l'aiguille font un tour par minute, ❚❚ pour la pause | `ChronoMarche.dc.html` |
| 47c · Chrono en pause | `ChronoPause.dc.html` |
| 47d · Série validée : le temps passe dans Durée, la cadence remplace le chrono | `CadenceValidee.dc.html` |
| 47e · Chrono en marche, sombre | `ChronoMarcheSombre.dc.html` |
| 47f · Série validée, sombre | `CadenceValideeSombre.dc.html` |

- Cadence : « Allure » (rameur, ski, tapis), « Vitesse » (vélos), « Rythme » (stair climber) ; décocher fait revenir le chrono.

## Record du suivi cardio (planches 48a à 48d ; 1.8.112)

| Écran | Fichier |
|---|---|
| 48a · Record battu dans le programme choisi : médaille sur la séance, « Record 1:56 /500 m » sous la courbe | `CardioRecordPoint.dc.html` |
| 48b · Même chose, sombre | `CardioRecordPointSombre.dc.html` |
| 48c · Record détenu par un autre programme : pas de médaille sur la courbe, « Record 1:58 /500 m » sous la courbe | `CardioRecordAilleurs.dc.html` |
| 48d · Même chose, sombre | `CardioRecordAilleursSombre.dc.html` |

- Courbe du programme choisi, chaque point = meilleure série de la séance ; record de tout l'historique (même règle pour la Progression par exercice depuis la 1.8.111).

## Menu pendant la séance, haltère, nombre ambre (planches 49a à 49f ; 1.8.114)

Captures de l'app 1.8.114 (390 px, à 104 %), rangée y = 27356, titre « Menu pendant la séance, haltère, nombre « En mémoire » en ambre (1.8.114, appliqué) ». Rendu montré par captures du code prêt le 2 déc. 2026, une retouche demandée (haltère à 45°), puis validé ; planches ajoutées après coup, à sa demande.

| Écran | Fichier |
|---|---|
| 49a · Accueil : haltère penché vert sur son halo devant « Programme actif », haltère dans le menu, « En mémoire · 2 » en ambre | `MenuSeanceAccueil.dc.html` |
| 49b · Séance en cours : point vert clignotant et durée à la place de « Programmes » | `MenuSeanceEnCours.dc.html` |
| 49c · Autre onglet pendant la séance : haltère et point vert restent ; toucher Programmes ramène dans la séance | `MenuSeanceAutreOnglet.dc.html` |
| 49d · Accueil, sombre | `MenuSeanceAccueilSombre.dc.html` |
| 49e · Séance en cours, sombre | `MenuSeanceEnCoursSombre.dc.html` |
| 49f · Autre onglet pendant la séance, sombre | `MenuSeanceAutreOngletSombre.dc.html` |

- **Haltère** (`PROG_WEIGHT_SVG`, 20 px) : vert `live` sur un rond de 28 px vert pâle quand un programme est actif, gris `neutral` sans rond pour « Aucun programme actif ». Le même, à 24 px, dans le menu.
- **Pendant une séance** : l'onglet Programmes montre un point vert clignotant (16 px) et la durée à la place de « Programmes » ; la fin ou l'annulation de la séance remet « Programmes ». Depuis un autre onglet, Programmes ramène dans la séance ; depuis l'accueil ou la séance, à l'accueil.
- **Proposé, non choisi** : afficher aussi la durée (pas seulement le point) sur les autres onglets.

## Écran allumé pendant la séance (planches 50a et 50b ; 1.8.115)

Captures de l'app 1.8.115 (390 px, à 104 %, Réglages défilés jusqu'à « Petit bonhomme »), rangée y = 28616, titre « Écran allumé pendant la séance (1.8.115, appliqué) : carte des Réglages ». Rendu montré par captures du code prêt le 2 déc. 2026 et validé ; « activée par défaut » est son choix.

| Écran | Fichier |
|---|---|
| 50a · Réglages : carte « Écran pendant la séance » sous « Petit bonhomme », « Reste allumé » choisi (par défaut) | `ReglagesEcranAllume.dc.html` |
| 50b · Même chose, sombre | `ReglagesEcranAllumeSombre.dc.html` |

- Même choix segmenté que « Petit bonhomme » (« Reste allumé » / « Se met en veille ») et texte gris dessous ; aucun nouveau style. Navigateur sans cette possibilité : boutons grisés et « Ton navigateur ne permet pas de garder l'écran allumé » (pas de planche).

## Double confirmation avant de perdre la séance (planches 51a à 51f ; 1.8.116–1.8.117)

Captures de l'app 1.8.116 (390 px, à 104 %, séance en cours, un 2e programme « Force 5x5 » en mémoire), rangée y = 29876, titre « Double confirmation avant de perdre la séance en cours (1.8.116, appliqué) : « Activer » et mise en mémoire ». Rendu montré par captures du code prêt le 2 déc. 2026, une retouche demandée (« Non, revenir à la séance » sur les deux boutons d'annulation), puis validé ; planches ajoutées à sa demande ; 51c et 51f refaites en 1.8.117 (« Mettre en mémoire »).

| Écran | Fichier |
|---|---|
| 51a · « Activer » un programme en mémoire pendant une séance : 1er volet ambre, « Activer « Force 5x5 » ? », « Activer quand même » / « Non, revenir à la séance » | `VoletActiver.dc.html` |
| 51b · 2e volet rouge (commun à « Activer » et à la mise en mémoire) : « Perdre la séance en cours ? », « Oui, perdre la séance » / « Non, revenir à la séance » | `VoletPerdreSeance.dc.html` |
| 51c · Mise en mémoire (boîte d'archive) pendant une séance : 1er volet « Mettre en mémoire « Hypertrophie » ? », « Mettre en mémoire » / « Non, revenir à la séance » (1.8.117) | `VoletMettreEnPause.dc.html` |
| 51d · 51a, sombre | `VoletActiverSombre.dc.html` |
| 51e · 51b, sombre | `VoletPerdreSeanceSombre.dc.html` |
| 51f · 51c, sombre (1.8.117) | `VoletMettreEnPauseSombre.dc.html` |

- Volets du style unique (`askSheet`), aucun nouveau style : 1er volet ton « attention » (triangle ambre), 2e volet ton « danger » (corbeille, bouton rouge). Sans séance en cours, « Activer » et la mise en mémoire restent directs, sans volet.

## Pavé numérique du pop-up de saisie (planches 52a à 52f ; 1.8.122)

Captures de l'app 1.8.122 (390 px, à 104 %, téléphone simulé), rangée y = 31136, titre « Pavé numérique du pop-up de saisie (1.8.122, appliqué) : remplace le clavier du téléphone, choix gardé par exercice » (note `paveNumerique` à y = 30876). Rendu montré par captures du code prêt le 2 déc. 2026 et validé tel quel ; planches ajoutées à sa demande.

| Écran | Fichier |
|---|---|
| 52a · Développé couché : cases Charge (82,5 kg tapés, case cerclée) et Réps, pavé, haltère à gauche de « Remplir la série » | `PavePopup.dc.html` |
| 52b · Tractions : « Lest » avec ± (« PDC − 10 kg ») | `PaveTractions.dc.html` |
| 52c · Rameur : Durée tapée en chiffres (1530 → 15:30), Distance en m, virgule et ± grisés | `PaveRameur.dc.html` |
| 52d · 52a, sombre | `PavePopupSombre.dc.html` |
| 52e · 52b, sombre | `PaveTractionsSombre.dc.html` |
| 52f · 52c, sombre | `PaveRameurSombre.dc.html` |

- Le bouton en bas à gauche passe des pastilles (icône clavier) au pavé (icône haltère pour revenir) ; le dernier choix est gardé par exercice. Aucun nouveau style : fond `--qs-key` des ronds, coins 13 px, case choisie cerclée comme un choix de barre. Détail : `docs/SPEC_SAISIE_RAPIDE.md` §8.1 ; fiche « Pavé de saisie » du design system en ligne.

## Haltères du pop-up de saisie (planches 53a à 53f ; 1.8.124)

Captures de l'app 1.8.124 (390 px, à 104 %, téléphone simulé), rangée y = 32396, titre « Haltères du pop-up de saisie (1.8.124, appliqué) : second haltère en quinconce, poignée de taille fixe, « 2 côtés » pour le rowing unilatéral et le curl concentration » (note `halteresQuinconce` à y = 32136). Rendu montré par captures avant / après le 2 déc. 2026 et validé ; ses choix : garder « × 2 » sous les deux haltères, Curl concentration aussi × 2 ; planches ajoutées à sa demande.

| Écran | Fichier |
|---|---|
| 53a · Curl biceps, 4 kg : second haltère en quinconce derrière le premier, plus sombre, « × 2 », 8 kg en tête | `HalteresDeux4.dc.html` |
| 53b · Curl biceps, 30 kg : même poignée et même taille de dessin, seuls les disques grandissent ; 60 kg en tête | `HalteresDeux30.dc.html` |
| 53c · Rowing unilatéral, 12 kg : un seul haltère, « 2 côtés », 24 kg en tête (la série garde 12) | `HalteresDeuxCotes.dc.html` |
| 53d · 53a, sombre | `HalteresDeux4Sombre.dc.html` |
| 53e · 53b, sombre | `HalteresDeux30Sombre.dc.html` |
| 53f · 53c, sombre | `HalteresDeuxCotesSombre.dc.html` |

- Dessin à échelle fixe (poignée, bagues, ombre) ; en 1.8.124, disques et embouts en trois tailles selon le poids (jusqu'à 6 kg, 14 kg, au-delà), **remplacées en 1.8.128 par une taille en continu** (planches 56a à 56f). Aucun nouveau style. Les planches 40 à 40j montrent encore l'ancien dessin (un seul haltère qui grandit en entier). Les planches 53 montrent encore les ronds −1 / +1 et « Poids d'un haltère », retirés en 1.8.127.

## Installer l'app sur l'écran d'accueil (planches 54a à 55f ; 1.8.131)

Captures de l'app 1.8.131 (390 px, à 104 %, téléphones simulés par leur navigateur), rangées y = 33656 (clair, 54a à 54f, note `installApp` à y = 33396) et y = 34916 (sombre, 55a à 55f, note `installAppSombre` à y = 34656). Prototypes v1 à v3 montrés le 3 déc. 2026 ; ses choix : fenêtre avant l'écran du prénom, un seul bouton gris sur les guides (« C'est noté » et « Continuer ici » faisaient la même chose), 5e étape « C'est fait ? Ferme cette page, puis touche cette icône » avec l'icône, carte dans les Réglages ; planches faites à sa demande.

| Écran | Fichier |
|---|---|
| 54a · Safari iPhone (iOS 26), 1er lancement, devant l'écran du prénom : 5 étapes (⋯, Partager, « Sur l'écran d'accueil », « Ajouter », icône de l'app), « Continuer sans installer » | `InstallSafari.dc.html` |
| 54b · Chrome sur iPhone : Partager en haut à droite, 4 étapes | `InstallChromeIphone.dc.html` |
| 54c · Android sans signal d'installation (Firefox…) : menu ⋮, 4 étapes | `InstallAndroidGuide.dc.html` |
| 54d · Android avec le signal (Chrome, Edge, Samsung, Brave…) : « Installer l'app » (fenêtre du système) / « Plus tard » | `InstallAndroidBouton.dc.html` |
| 54e · Ouverte depuis une messagerie (Instagram) : « Ouvre l'app dans Safari », 2 étapes, « Copier le lien » / « Continuer ici » | `InstallMessagerie.dc.html` |
| 54f · Carte « Installer l'app » en tête des Réglages, tant que l'app n'est pas installée | `InstallReglages.dc.html` |
| 55a à 55f · Les mêmes, sombre | `…Sombre.dc.html` |

- Volets du style unique (`askSheet`) ; seuls ajouts : étapes numérotées (`.inst-steps`), petites icônes dans le texte (`.inst-ic`, 20 px) et icône de l'app (`.inst-app`, 56 px, coins 13 px). Autres variantes sans planche : Safari d'avant iOS 26 (Partager en bas, 4 étapes), autre navigateur iPhone, messagerie sur Android (« Ouvrir dans Chrome »). Pas encore de planche pour « L'app est déjà installée », « C'est installé ! » (1.8.133) ni « Garder tes séances sur ce téléphone » (1.8.134).

## Pop-up de saisie : fond gris, ombre, tailles, 0,5 et 1 kg (planches 56a à 56f ; 1.8.127–1.8.129)

Captures de l'app 1.8.129 (390 px, à 104 %, téléphone simulé), rangée y = 36176 (note `saisieFondGris` à y = 35916). Rendus montrés par captures du code prêt le 3 déc. 2026 (1.8.127 : « Tout garder tel quel » ; 1.8.128 : hauteur agrandie sans changer le fond gris, gris sombre gardé ; 1.8.129 : « Des haltères de 0,5 et 1 kg ») ; planches faites le 4 déc., à sa demande.

| Écran | Fichier |
|---|---|
| 56a · Curl biceps à 1 kg (« 2 kg » en tête) : râtelier qui commence à 0,5 kg, chevron gauche grisé ; fond gris, ombre au sol ; plus de « Poids d'un haltère » ni de ronds −1 / +1 | `HalteresUnKilo.dc.html` |
| 56b · Curl biceps à 30 kg : disques plus grands en largeur et en hauteur, poignée et cadre inchangés | `HalteresTrente.dc.html` |
| 56c · Développé couché : barre sur le même fond gris, ombre plus réaliste, plus d'intitulé « Ajouter un disque », corne raccourcie | `BarreFondGris.dc.html` |
| 56d à 56f · Les mêmes, sombre (fond gris sombre) | `…Sombre.dc.html` |

- Fond `--qs-scene` (`fill` en clair, `set-field` en sombre), coins 13 px ; gélule du poids de la barre en `--qs-scene-key`. Disques des haltères en continu, de 55 à 160 % en largeur et de 55 à 115 % en hauteur entre 0,5 et 60 kg. Haltères de 0,5 et 1 kg de la couleur de 2 kg (vert).

## Petit bonhomme masqué par défaut (planches 57a à 57d ; 1.8.130)

Captures de l'app 1.8.130 (390 px, à 104 %), rangée y = 37436 (note `bonhommeMasque` à y = 37176). Demande du 3 déc. 2026 : « Par défaut, le petit bonhomme est inactif. Et l'option ne pas se mettre en veille active. » ; planches faites le 4 déc., à sa demande.

| Écran | Fichier |
|---|---|
| 57a · Accueil sans le petit bonhomme ni sa zone | `AccueilSansBonhomme.dc.html` |
| 57b · Réglages : « Petit bonhomme » sur « Masqué », « Écran pendant la séance » sur « Reste allumé » (déjà le défaut depuis la 1.8.115) | `ReglagesBonhommeMasque.dc.html` |
| 57c, 57d · Les mêmes, sombre | `…Sombre.dc.html` |

- Vaut pour tous, y compris ceux qui n'avaient jamais touché au réglage ; « Affiché » le fait revenir (planches 45a à 45e).

## Tuile active, page détail et fenêtre « Nouvelle version » (planches 58a à 58h ; 1.8.118–1.8.125)

Captures de l'app 1.8.136 (390 px, à 104 %, données de test sans déload), rangée y = 38696 (note `tuileDetailMaj` à y = 38436), clair (58a à 58d) puis sombre (58e à 58h). Planches faites le 4 déc., à sa demande (ces écrans n'en avaient pas encore).

| Écran | Fichier |
|---|---|
| 58a · Tuile active 1.8.121 : sans « exercices · séries », nom de séance en 22 px, 183 px de haut ; accueil sans petit bonhomme (1.8.130) | `TuileActive.dc.html` |
| 58b · « + de détail » ouvre la page « Ton programme » (1.8.118) : séances qui tournent en boucle, durée estimée à droite (« ≈ 1 h 15 », 1.8.119), tous les exercices avec séries · réps | `PageDetail.dc.html` |
| 58c · Bas de la page détail : bloc « Origine » (« Créé par toi le … » ; aussi reçu, « Avec notre aide », récupéré du Drive, modifié le …) et « Retour » | `PageDetailOrigine.dc.html` |
| 58d · Fenêtre « Nouvelle version » (1.8.125), ici de la 1.8.125 à la 1.8.130 : nouveautés en phrases simples, « Installer maintenant » / « Plus tard », « Plus tard, tu la trouveras dans Réglages. » | `NouvelleVersion.dc.html` |
| 58e à 58h · Les mêmes, sombre | `…Sombre.dc.html` |

- Page détail : mêmes composants que la proposition d'« Avec notre aide » (aucun nouveau style, sauf `.sess-time` pour la durée). Fenêtre : volet du style unique avec une liste (`.news-list`) et une note (`ask-note`). Fiches « Tuile active » et « Mise à jour » du design system en ligne mises à jour le 4 déc.

## Vérification Google (Branding) et icône

| Écran | Fichier |
|---|---|
| 34 · Page de présentation publique (hors application, `presentation.html`) | `PagePresentation.dc.html` |
| 36 · Icône de l'application : disque de 10 kg, écran d'accueil Android et iPhone (1.7.53–1.7.54) | `Icone.dc.html` |

- **Icône** : disque de fonte de 10 kg avec ressort blanc, fond transparent (source 1600 px dans `icons/source/`) ; `icon-192`, `icon-512`, `apple-touch-icon` (180 px, sur fond blanc). Pas de variante Android « plein cadre » (écartée le 12 nov. 2026).

## Retiré le 2 décembre 2026 (dans l'historique de l'artifact)

Écran 1 · fonds (Kettlebell, Corde et fumée, Barre et brume, Aucun), 22a (en-tête de Séance sur fond uni), 24 (Séance sans rien d'actif, plus atteignable), « Pastilles de séance : 3 tailles », « Rationalisation, lot B », les 20 planches 42a à 43j (avant / après du nombre d'or, 1.8.90–1.8.91), 44a, 44c, 44f (ancienne icône du menu) et 46a (ancien écart, nombre gris).
