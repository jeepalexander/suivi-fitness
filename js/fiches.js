// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Fiches d'exercice (1.7.84, co-auteur : Claude) : comment bien faire chaque exercice du catalogue.
// Ouvertes par un toucher simple (1.8.118 ; appui long avant) sur n'importe quelle image d'exercice. Clé = id du catalogue (js/catalogue.js).
//   f : « Bien faire » (étapes, dans l'ordre du mouvement), depuis la position de départ (1.8.242 : installation, prise de la barre ou des haltères, puis le geste) · e : « À éviter » · m : muscles travaillés (gardé, plus affiché pour l'instant)
//   s : sources qui ont servi à rédiger ou vérifier les consignes, [libellé, adresse] (affichées en bas de la fiche)
// Conseils généraux de technique ; ils ne remplacent pas l'avis d'un coach ou d'un professionnel de santé.
const FICHES = {
  // ---------- Jambes ----------
  1: { f: ["Assis, dos et bassin bien plaqués contre le dossier.", "Pieds à largeur de hanches, au milieu de la plateforme, talons toujours en contact.", "Pousse la plateforme jusqu'aux jambes presque tendues et libère les sécurités s'il y en a.", "Descends jusqu'à ce que les genoux forment un angle droit environ, sans décoller le bas du dos.", "Remonte en poussant avec tout le pied, genoux dans l'axe des pieds, sans verrouiller ; s'il y a des sécurités, remets-les à la fin de la série."],
       e: ["Laisser les genoux rentrer vers l'intérieur.", "Descendre si bas que le bassin s'enroule.", "Verrouiller les genoux en extension."], m: "Quadriceps, fessiers, ischio-jambiers.",
       s: [["ACE : seated leg press", "https://www.acefitness.org/resources/everyone/exercise-library/154/seated-leg-press/"],
           ["NASM : leg press", "https://www.nasm.org/resource-center/exercise-library/leg-press"]] },
  2: { f: ["Barre sur le rack à hauteur du haut de la poitrine, mains un peu plus larges que les épaules.", "Passe sous la barre et pose-la sur le haut du dos, omoplates serrées, coudes vers le bas ; sors-la du rack et recule de deux ou trois pas.", "Pieds à largeur d'épaules, pointes légèrement ouvertes.", "Inspire, gaine le ventre, puis descends en poussant les hanches en arrière et les genoux vers l'avant, au moins jusqu'aux cuisses parallèles au sol, dos neutre.", "Remonte en poussant dans le sol ; à la fin de la série, avance jusqu'au rack pour reposer la barre."],
       e: ["Arrondir le bas du dos en bas du mouvement.", "Décoller les talons.", "Laisser les genoux rentrer en montant."], m: "Quadriceps, fessiers, adducteurs, lombaires.",
       s: [["ACE, « Back Squat »", "https://www.acefitness.org/resources/everyone/exercise-library/11/back-squat/"],
           ["Human Kinetics, technique du squat", "https://us.humankinetics.com/blogs/strength-conditioning-fitness/squat-technique"],
           ["Myer et al., 2014, étude sur le squat", "https://pmc.ncbi.nlm.nih.gov/articles/PMC4262933"]] },
  3: { f: ["Un haltère dans chaque main, bras le long du corps.", "Pieds entre la largeur des hanches et celle des épaules, pointes légèrement ouvertes, regard devant.", "Descends en poussant les hanches en arrière, buste droit, dos neutre.", "Remonte en poussant dans les talons et le milieu du pied."],
       e: ["Arrondir le dos pour aller plus bas.", "Laisser les genoux rentrer."], m: "Quadriceps, fessiers, adducteurs.",
       s: [["The Manual : how to do a dumbbell squat", "https://themanual.com/fitness/how-to-do-a-dumbbell-squat"]] },
  4: { f: ["Tiens un haltère ou une kettlebell contre la poitrine, coudes vers le bas.", "Pieds à largeur d'épaules environ, pointes un peu ouvertes.", "Descends entre tes jambes, buste droit, coudes près du corps.", "Remonte en gardant la charge collée au corps."],
       e: ["Laisser la charge s'éloigner de la poitrine.", "S'enrouler vers l'avant en bas."], m: "Quadriceps, fessiers, gainage.",
       s: [["ACE : goblet squat", "https://www.acefitness.org/resources/everyone/exercise-library/362/goblet-squat/"],
           ["NASM : goblet squat", "https://www.nasm.org/resource-center/exercise-library/goblet-squat"]] },
  5: { f: ["Debout dos au banc, un haltère dans chaque main, bras le long du corps.", "Pose le dessus du pied arrière sur le banc, pied avant assez loin devant, buste droit ou légèrement penché.", "Descends le genou arrière vers le sol, genou avant dans l'axe du pied.", "Remonte en poussant surtout avec tout le pied avant ; change de jambe à la fin de la série."],
       e: ["Pied avant trop proche du banc (genou qui part loin devant).", "Faire le travail avec la jambe arrière."], m: "Quadriceps, fessiers (jambe avant).",
       s: [["NASM : bulgarian split squat", "https://www.nasm.org/resource-center/exercise-library/bulgarian-split-squat"],
           ["ACE (366)", "https://acefitness.org/acefit/exercise-library-details/4/366"]] },
  6: { f: ["Dos et épaules bien calés contre le dossier, épaules sous les appuis.", "Pieds à largeur d'épaules environ, au milieu de la plateforme.", "Pousse jusqu'aux jambes presque tendues et libère les sécurités.", "Descends lentement jusqu'aux cuisses parallèles ou un peu plus bas.", "Remonte en poussant avec tout le pied, sans verrouiller les genoux ; remets les sécurités à la fin de la série."],
       e: ["Décoller les talons.", "Rebondir en bas du mouvement."], m: "Quadriceps, fessiers.",
       s: [["PureGym : hack squat", "https://www.puregym.com/exercises/legs/quad-exercises/squats/hack-squat/"],
           ["Healthline : hack squat", "https://www.healthline.com/health/fitness-exercise/hack-squat"]] },
  7: { f: ["Debout, un haltère dans chaque main.", "Fais un grand pas en avant.", "Descends jusqu'à ce que le genou arrière frôle le sol, buste droit.", "Repousse avec le pied avant pour revenir debout ; alterne ou enchaîne une jambe."],
       e: ["Pas trop court : le genou avant dépasse largement le pied.", "Laisser le genou avant rentrer vers l'intérieur."], m: "Quadriceps, fessiers, ischio-jambiers.",
       s: [["ACE : lunge", "https://www.acefitness.org/resources/everyone/exercise-library/363/lunge/"],
           ["ACE : forward lunge", "https://www.acefitness.org/resources/everyone/exercise-library/8/forward-lunge/"],
           ["NSCA : ptq 4.4.9 the undervalued lunge", "https://dxpprod.nsca.com/contentassets/24dd7222ed1b4caeb8a0a46b81bd11f3/ptq-4.4.9-the-undervalued-lunge.pdf"]] },
  8: { f: ["Debout, un haltère dans chaque main, buste droit, regard devant.", "Avance d'un pas assez long, sans exagérer, et descends le genou arrière vers le sol.", "Pousse sur le pied avant et enchaîne directement le pas suivant.", "Continue en alternant les jambes, à un rythme régulier."],
       e: ["Pas trop courts, exagérément longs ou trop rapides.", "Buste qui bascule vers l'avant."], m: "Quadriceps, fessiers, ischio-jambiers.",
       s: [["PureGym : walking lunges", "https://www.puregym.com/exercises/legs/quad-exercises/lunges/walking-lunges/"],
           ["ACE : 5 lunge variations for leaner legs", "https://www.acefitness.org/resources/everyone/blog/6971/5-lunge-variations-for-leaner-legs/"]] },
  9: { f: ["Debout face à un banc ou une box stable, pose tout un pied dessus.", "Monte en poussant dans le talon du pied posé sur le banc.", "Tends complètement la jambe en haut, sans t'aider de la jambe arrière.", "Redescends lentement en contrôlant ; alterne ou change de jambe à la fin de la série."],
       e: ["Pousser avec le pied resté au sol.", "Banc trop haut (genou plus haut que la hanche)."], m: "Quadriceps, fessiers.",
       s: [["Université du Sussex : 7 step ups", "https://www.sussex.ac.uk/sport/documents/7-step-ups.pdf"],
           ["PureGym : step ups", "https://one.puregym.com/exercises/glutes/step-ups"]] },
  10: { f: ["Pieds à largeur de hanches, barre au-dessus du milieu du pied.", "Attrape la barre, tibias contre la barre, dos plat, épaules au-dessus de la barre.", "Inspire, gaine, puis pousse dans le sol en gardant la barre collée aux jambes.", "Termine debout en serrant les fessiers ; redescends en poussant les hanches en arrière."],
        e: ["Arrondir le dos.", "Barre qui s'éloigne des jambes.", "Se cambrer en arrière en haut."], m: "Fessiers, ischio-jambiers, lombaires, dos, trapèzes.",
       s: [["NASM : barbell deadlift", "https://www.nasm.org/resource-center/exercise-library/barbell-deadlift"],
           ["ACE : deadlift", "https://www.acefitness.org/resources/everyone/exercise-library/6/deadlift"]] },
  11: { f: ["Barre posée sur un rack à hauteur du haut des cuisses ; pieds à largeur de hanches, contre la barre.", "Saisis-la mains à largeur d'épaules, paumes vers toi, et sors-la du rack : debout, bras tendus, barre contre les cuisses.", "Genoux légèrement fléchis, épaules en arrière, ventre gainé ; garde cet angle de genoux toute la série.", "Pousse les hanches en arrière en laissant glisser la barre le long des cuisses, dos plat, jusqu'à ce qu'elle passe sous les genoux (jusqu'au milieu des tibias si tu es souple), tant que le dos reste plat.", "Remonte en ramenant les hanches vers l'avant jusqu'à être debout, puis enchaîne."],
        e: ["Arrondir le dos pour descendre plus bas.", "Plier les genoux comme pour un squat.", "Poser la barre au sol pendant la série."], m: "Ischio-jambiers, fessiers, lombaires.",
       s: [["ACE : ace technique series romanian deadlift", "https://www.acefitness.org/continuing-education/prosource/january-2016/5767/ace-technique-series-romanian-deadlift/"],
           ["NSCA : Romanian deadlift (RDL)", "https://www.nsca.com/education/articles/kinetic-select/romanian-deadlift-rdl/"],
           ["NASM : Romanian deadlift barbell", "https://www.nasm.org/resource-center/exercise-library/romanian-deadlift-barbell"]] },
  12: { f: ["Barre sur un rack à hauteur des cuisses, ou au sol (soulève-la alors comme un soulevé de terre) ; pieds à largeur de hanches.", "Saisis-la mains à largeur d'épaules et redresse-toi : debout, bras tendus, jambes presque tendues.", "Bascule le buste vers l'avant en gardant le dos plat et la barre près des jambes.", "Descends jusqu'à l'étirement des ischio-jambiers, sans forcer.", "Remonte en contrôlant, hanches vers l'avant."],
        e: ["Arrondir le dos.", "Verrouiller les genoux complètement."], m: "Ischio-jambiers, fessiers, lombaires.",
       s: [["NFPT : how to do stiff leg deadlifts", "https://nfpt.com/how-to-do-stiff-leg-deadlifts/"]] },
  13: { f: ["Assis au sol, haut du dos contre le bord d'un banc, barre roulée sur le pli des hanches (avec une mousse).", "Pieds à plat, tibias verticaux en haut du mouvement.", "Pousse les hanches vers le haut jusqu'à l'alignement épaules-hanches-genoux.", "Serre les fessiers une seconde en haut, puis redescends en contrôlant."],
        e: ["Se cambrer pour monter plus haut.", "Pousser avec la pointe des pieds."], m: "Fessiers, ischio-jambiers.",
       s: [["PureGym : barbell hip thrust", "https://www.puregym.com/exercises/glutes/hip-thrusts/barbell-hip-thrust/"],
           ["ACE : understanding the barbell hip thrust", "https://www.acefitness.org/continuing-education/certified/november-2019/7403/understanding-the-barbell-hip-thrust/"]] },
  14: { f: ["Assis au sol, haut du dos contre le bord d'un banc, haltère posé sur le pli des hanches, tenu à deux mains.", "Pieds à plat, à largeur de hanches.", "Monte les hanches jusqu'à l'alignement épaules-hanches-genoux.", "Marque une pause en serrant les fessiers, puis redescends."],
        e: ["Cambrer le bas du dos en haut.", "Descendre trop vite."], m: "Fessiers, ischio-jambiers.",
       s: [["PureGym : dumbbell hip thrust", "https://www.puregym.com/exercises/glutes/hip-thrusts/dumbbell-hip-thrust"],
           ["PureGym : barbell hip thrust", "https://www.puregym.com/exercises/glutes/hip-thrusts/barbell-hip-thrust/"]] },
  15: { f: ["Règle le siège : genoux alignés avec l'axe de la machine.", "Boudin juste au-dessus des chevilles, dos contre le dossier.", "Tends les jambes jusqu'en haut et serre les cuisses une seconde.", "Redescends lentement, sans laisser la charge retomber."],
        e: ["Donner des à-coups.", "Décoller les fesses du siège."], m: "Quadriceps.",
       s: [["Art of Manliness : how to do leg extensions", "https://www.artofmanliness.com/strength/fitness/how-to-do-leg-extensions/"]] },
  16: { f: ["Même réglage que la leg extension, une seule jambe sur le boudin.", "Dos calé, mains sur les poignées.", "Tends la jambe complètement et marque une pause.", "Redescends lentement ; fais le même nombre de répétitions de chaque côté."],
        e: ["Compenser avec le bassin.", "Choisir une charge trop lourde pour la jambe la plus faible."], m: "Quadriceps (une jambe à la fois).",
       s: [["StrengthLog : one legged leg extension", "https://www.strengthlog.com/one-legged-leg-extension/"]] },
  17: { f: ["Allongé sur le ventre, genoux juste après le bord du banc.", "Boudin au-dessus des talons, bassin plaqué.", "Ramène les talons vers les fesses sans décoller le bassin.", "Redescends lentement jusqu'aux jambes presque tendues."],
        e: ["Décoller les hanches du banc.", "Laisser retomber la charge."], m: "Ischio-jambiers, mollets.",
       s: [["ACE : lying hamstrings curl", "https://www.acefitness.org/resources/everyone/exercise-library/153/lying-hamstrings-curl/"],
           ["NASM : lying leg curl", "https://www.nasm.org/resource-center/exercise-library/lying-leg-curl"]] },
  18: { f: ["Règle le siège : genoux alignés avec l'axe de la machine.", "Boudin au-dessus des talons, cuisses bloquées par l'appui.", "Ramène les talons sous le siège en contrôlant.", "Remonte lentement jusqu'aux jambes presque tendues."],
        e: ["Décoller les cuisses de l'appui.", "Mouvement trop rapide."], m: "Ischio-jambiers.",
       s: [["NASM : seated leg curl", "https://www.nasm.org/resource-center/exercise-library/seated-leg-curl"]] },
  19: { f: ["Assis, dos contre le dossier, coussins contre l'extérieur des genoux.", "Écarte les jambes en contrôlant le mouvement.", "Marque une courte pause jambes écartées.", "Reviens lentement sans laisser les plaques se toucher."],
        e: ["Balancer le buste pour aider.", "Laisser la charge claquer au retour."], m: "Moyen fessier, abducteurs.",
       s: [["PureGym : seated hip abduction", "https://puregym.com/exercises/legs/inner-outer-thigh/seated-hip-abduction"]] },
  20: { f: ["Assis, dos contre le dossier, coussins contre l'intérieur des genoux.", "Serre les jambes l'une vers l'autre en contrôlant.", "Marque une courte pause jambes serrées.", "Reviens lentement à l'ouverture de départ."],
        e: ["Ouverture de départ trop grande.", "Donner des à-coups."], m: "Adducteurs.",
       s: [["PureGym : seated hip adduction", "https://www.puregym.com/exercises/legs/inner-outer-thigh/seated-hip-adduction/"],
           ["Muscle & Strength : hip adduction machine.html", "https://www.muscleandstrength.com/exercises/hip-adduction-machine.html"]] },
  21: { f: ["Debout sous les épaulières de la machine, pointe des pieds sur le bord de la plateforme.", "Laisse descendre les talons pour étirer les mollets.", "Monte le plus haut possible sur la pointe des pieds.", "Marque une pause en haut, puis redescends lentement."],
        e: ["Rebondir en bas du mouvement.", "Plier les genoux pour aider."], m: "Mollets (gastrocnémiens).",
       s: [["Muscle & Strength : standing machine calf raise", "https://www.muscleandstrength.com/exercises/standing-machine-calf-raise"]] },
  22: { f: ["Assis, avant des pieds sur le repose-pied, coussin sur le bas des cuisses.", "Laisse descendre les talons pour étirer.", "Monte les talons le plus haut possible.", "Marque une pause, puis redescends lentement."],
        e: ["Amplitude trop courte.", "Rebondir en bas."], m: "Mollets (soléaire).",
       s: [["PureGym : seated calf raises", "https://www.puregym.com/exercises/legs/calf-exercises/seated-calf-raises/"]] },
  23: { f: ["Debout, un haltère dans chaque main ou dans une main avec appui.", "Pointe des pieds sur une marche, talons dans le vide.", "Monte sur la pointe des pieds le plus haut possible.", "Redescends lentement jusqu'à l'étirement."],
        e: ["Rebondir en bas.", "Perdre l'équilibre : tiens-toi d'une main si besoin."], m: "Mollets.",
       s: [["PureGym : calf raises", "https://puregym.com/exercises/legs/calf-exercises/calf-raises"],
           ["Sweat : standing dumbbell calf raise", "https://sweat.com/blogs/exercises/standing-dumbbell-calf-raise"]] },
  // ---------- Dos ----------
  25: { f: ["Debout, saisis la barre, mains un peu plus larges que les épaules.", "Assieds-toi, cuisses bloquées sous les boudins, bras tendus, buste légèrement en arrière.", "Tire la barre vers le haut de la poitrine en abaissant les épaules.", "Remonte lentement jusqu'aux bras tendus."],
        e: ["Tirer derrière la nuque.", "Se balancer en arrière pour aider."], m: "Grand dorsal, biceps, arrière des épaules.",
       s: [["ACE : seated lat pulldown", "https://www.acefitness.org/resources/everyone/exercise-library/158/seated-lat-pulldown/"],
           ["Mayo Clinic : vid 20084683", "https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/lat-pull-down/vid-20084683"],
           ["Étude (PMC11057623)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11057623/"]] },
  26: { f: ["Suspendu à la barre, prise un peu plus large que les épaules, paumes vers l'avant.", "Abaisse les épaules et gaine le ventre.", "Tire jusqu'à passer le menton au-dessus de la barre.", "Redescends en contrôlant jusqu'aux bras tendus."],
        e: ["Se balancer pour monter.", "Faire des demi-répétitions."], m: "Grand dorsal, biceps, trapèzes.",
       s: [["ACE : pull ups", "https://www.acefitness.org/resources/everyone/exercise-library/191/pull-ups/"]] },
  27: { f: ["Règle l'assistance : plus elle est lourde, plus c'est facile.", "Saisis les poignées, prise un peu plus large que les épaules, puis pose les genoux ou les pieds sur l'appui.", "Tire jusqu'au menton au-dessus de la barre en abaissant les épaules.", "Redescends lentement jusqu'aux bras tendus."],
        e: ["Garder trop d'assistance : diminue-la au fil des séances.", "Amplitude incomplète."], m: "Grand dorsal, biceps.",
       s: [["StrengthLog : assisted pull up", "https://www.strengthlog.com/assisted-pull-up/"]] },
  28: { f: ["Suspendu aux poignées parallèles, paumes face à face.", "Abaisse les épaules, gaine le ventre.", "Tire jusqu'au menton au-dessus des poignées, coudes près du corps.", "Redescends en contrôlant jusqu'aux bras tendus."],
        e: ["Se balancer.", "Lâcher la descente."], m: "Grand dorsal, biceps, brachial." },
  29: { f: ["Prends la barre sur un rack, ou au sol comme pour un soulevé de terre, mains à largeur d'épaules ou un peu plus, et redresse-toi, genoux légèrement fléchis.", "Penche le buste en pliant les hanches, à 45° environ, dos plat, bras tendus.", "Tire la barre vers le bas du ventre en serrant les omoplates.", "Redescends en contrôlant, sans redresser le buste."],
        e: ["Arrondir le dos.", "Se redresser à chaque répétition."], m: "Grand dorsal, rhomboïdes, trapèzes, biceps.",
       s: [["ACE : bent over row", "https://www.acefitness.org/resources/everyone/exercise-library/12/bent-over-row/"]] },
  30: { f: ["Debout, un haltère dans chaque main, genoux légèrement fléchis.", "Penche le buste à 45° environ en pliant les hanches, dos plat, bras tendus sous les épaules.", "Tire les haltères vers les hanches en serrant les omoplates.", "Redescends lentement."],
        e: ["Arrondir le dos.", "Tirer avec élan."], m: "Grand dorsal, rhomboïdes, biceps." },
  31: { f: ["Une main et un genou sur le banc, dos plat.", "Haltère dans l'autre main, bras tendu, épaule basse.", "Tire l'haltère vers la hanche, coude près du corps.", "Redescends lentement ; change de côté à la fin de la série."],
        e: ["Tourner le buste pour monter plus haut.", "Tirer vers l'épaule plutôt que vers la hanche."], m: "Grand dorsal, rhomboïdes, biceps.",
       s: [["ACE : single arm row", "https://www.acefitness.org/resources/everyone/exercise-library/126/single-arm-row/"]] },
  32: { f: ["Assis, pieds calés, genoux fléchis, buste droit, poitrine contre l'appui s'il y en a un.", "Saisis la poignée bras tendus.", "Tire vers le bas du ventre en serrant les omoplates.", "Reviens lentement, bras tendus, sans arrondir le dos."],
        e: ["Se balancer d'avant en arrière.", "Hausser les épaules."], m: "Grand dorsal, rhomboïdes, biceps.",
       s: [["ACE : seated row", "https://www.acefitness.org/resources/everyone/exercise-library/48/seated-row/"],
           ["Mayo Clinic : vid 20084688", "https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/seated-row/vid-20084688"]] },
  33: { f: ["Assis face à la poulie basse, genoux légèrement fléchis.", "Buste droit, poignée en main, bras tendus.", "Tire la poignée vers le ventre en serrant les omoplates.", "Reviens en contrôlant, épaules basses."],
        e: ["Se pencher en arrière pour tirer.", "Arrondir le dos au retour."], m: "Grand dorsal, rhomboïdes, biceps.",
       s: [["ACE : seated row", "https://www.acefitness.org/resources/everyone/exercise-library/48/seated-row/"],
           ["Mayo Clinic : vid 20084688", "https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/seated-row/vid-20084688"]] },
  34: { f: ["Debout face à la poulie haute, barre ou corde en main, bras presque tendus, genoux légèrement fléchis.", "Buste légèrement penché, ventre gainé.", "Ramène la barre vers les cuisses en gardant les bras tendus.", "Remonte lentement jusqu'à hauteur des yeux."],
        e: ["Plier les coudes (le mouvement devient un tirage).", "Se balancer."], m: "Grand dorsal.",
       s: [["ACE : straight arm pressdown", "https://www.acefitness.org/resources/everyone/exercise-library/334/straight-arm-pressdown/"]] },
  35: { f: ["Poulie à hauteur des yeux ou un peu plus haut, corde en main, paumes vers le bas.", "Recule d'un pas, bras tendus.", "Tire la corde vers le visage en écartant les mains, coudes à hauteur d'épaules, puis tourne les avant-bras vers l'arrière.", "Reviens lentement."],
        e: ["Charge trop lourde : tu t'aides des bras et hausses les épaules.", "Coudes qui descendent."], m: "Arrière des épaules, trapèzes, rotateurs de l'épaule.",
       s: [["NSCA : face pull machine", "https://www.nsca.com/education/articles/kinetic-select/face-pull-machine"],
           ["NASM : face pull", "https://www.nasm.org/resource-center/exercise-library/face-pull"]] },
  36: { f: ["Allongé en travers ou le long d'un banc, haltère tenu à deux mains au-dessus de la poitrine.", "Coudes légèrement fléchis, fixes.", "Descends l'haltère derrière la tête jusqu'à l'étirement, sans cambrer le bas du dos.", "Ramène-le au-dessus de la poitrine."],
        e: ["Descendre trop loin (épaules qui tirent).", "Plier et tendre les coudes pendant le mouvement."], m: "Grand dorsal, pectoraux.",
       s: [["Healthline : dumbbell pullover", "https://www.healthline.com/health/fitness/dumbbell-pullover"],
           ["ACE : lying pullovers", "https://www.acefitness.org/resources/everyone/exercise-library/37/lying-pullovers/"]] },
  37: { f: ["Debout, un haltère dans chaque main, bras le long du corps.", "Monte les épaules vers les oreilles.", "Marque une pause d'une seconde en haut.", "Redescends lentement."],
        e: ["Faire des rotations d'épaules.", "Plier les coudes."], m: "Trapèzes supérieurs.",
       s: [["ACE : standing shrug", "https://www.acefitness.org/education-and-resources/lifestyle/exercise-library/75/standing-shrug/"]] },
  38: { f: ["Debout, barre droite ou hexagonale tenue bras tendus.", "Monte les épaules vers les oreilles.", "Marque une pause d'une seconde en haut.", "Redescends lentement."],
        e: ["Rouler les épaules.", "Donner de l'élan avec les jambes."], m: "Trapèzes supérieurs.",
       s: [["ACE : shrug", "https://www.acefitness.org/resources/everyone/exercise-library/72/shrug/"]] },
  // ---------- Pectoraux ----------
  39: { f: ["Allongé, yeux sous la barre, pieds à plat au sol.", "Omoplates serrées et basses, légère cambrure, fessiers sur le banc.", "Mains un peu plus larges que les épaules, poignets droits ; décroche la barre et amène-la bras tendus au-dessus des épaules.", "Descends la barre jusqu'au bas des pectoraux, coudes à 45° environ.", "Pousse en expirant, jusqu'aux bras tendus sans verrouiller."],
        e: ["Faire rebondir la barre sur la poitrine.", "Décoller les fessiers du banc.", "Coudes écartés à 90° (épaules exposées).", "Pousser lourd sans pareur ni sécurités."], m: "Pectoraux, avant des épaules, triceps.",
       s: [["ACE : chest press", "https://www.acefitness.org/resources/everyone/exercise-library/5/chest-press/"],
           ["Cleveland Clinic : bench press form", "https://health.clevelandclinic.org/bench-press-form"],
           ["ACE : chest press", "https://www.acefitness.org/resources/everyone/exercise-library/19/chest-press/"]] },
  40: { f: ["Assis au bout du banc, haltères sur les cuisses ; allonge-toi et monte-les au-dessus de la poitrine.", "Omoplates serrées, pieds à plat.", "Descends les haltères sur les côtés de la poitrine, coudes à 45° environ.", "Pousse jusqu'aux bras tendus en rapprochant légèrement les haltères."],
        e: ["Descendre trop bas (épaules en avant).", "Choquer les haltères en haut."], m: "Pectoraux, avant des épaules, triceps.",
       s: [["ACE : chest press", "https://www.acefitness.org/resources/everyone/exercise-library/19/chest-press/"]] },
  41: { f: ["Banc incliné à 30° environ, allongé, yeux sous la barre, omoplates serrées.", "Mains un peu plus larges que les épaules ; décroche la barre et amène-la bras tendus au-dessus des épaules.", "Descends la barre vers le haut de la poitrine.", "Pousse jusqu'aux bras tendus sans verrouiller."],
        e: ["Banc trop incliné (le travail passe aux épaules).", "Décoller les fessiers."], m: "Haut des pectoraux, avant des épaules, triceps.",
       s: [["Étude (PMC7579505)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505/"],
           ["ACE : incline chest press", "https://www.acefitness.org/resources/everyone/exercise-library/25/incline-chest-press/"]] },
  42: { f: ["Banc incliné à 30° environ ; assis, haltères sur les cuisses, adosse-toi et monte-les au-dessus de la poitrine.", "Omoplates serrées, pieds à plat.", "Descends les haltères sur les côtés du haut de la poitrine.", "Pousse jusqu'aux bras tendus."],
        e: ["Banc trop incliné.", "Descente trop rapide."], m: "Haut des pectoraux, avant des épaules, triceps.",
       s: [["ACE : incline chest press", "https://www.acefitness.org/resources/everyone/exercise-library/25/incline-chest-press/"],
           ["Étude (PMC7579505)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505/"]] },
  43: { f: ["Banc décliné, jambes bien calées, yeux sous la barre.", "Omoplates serrées, mains un peu plus larges que les épaules ; décroche la barre avec ton pareur et amène-la au-dessus de la poitrine.", "Descends la barre vers le bas de la poitrine.", "Pousse jusqu'aux bras tendus ; ton pareur reste là toute la série."],
        e: ["Descendre vers le cou.", "Travailler seul avec une charge lourde."], m: "Bas des pectoraux, triceps.",
       s: [["Healthline : decline bench", "https://www.healthline.com/health/decline-bench"],
           ["NFPT : decline bench straight bar", "https://nfpt.com/decline-bench-straight-bar/"]] },
  44: { f: ["Mains sur les barres parallèles, bras tendus, épaules basses.", "Penche légèrement le buste vers l'avant.", "Descends jusqu'aux coudes à angle droit environ.", "Remonte presque bras tendus, sans claquer les coudes."],
        e: ["Descendre bien au-delà de l'angle droit.", "Hausser les épaules."], m: "Pectoraux, triceps, avant des épaules.",
       s: [["PureGym : dips", "https://www.puregym.com/exercises/chest/dips/"],
           ["Étude (PMC9603242)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC9603242/"]] },
  45: { f: ["Mains à largeur d'épaules ou un peu plus, corps aligné de la tête aux talons.", "Gaine le ventre et serre les fessiers.", "Descends la poitrine près du sol, coudes à 45° environ.", "Remonte jusqu'aux bras tendus."],
        e: ["Laisser le bassin s'affaisser.", "Coudes écartés à 90°."], m: "Pectoraux, triceps, avant des épaules, gainage.",
       s: [["ACE : push up", "https://www.acefitness.org/resources/everyone/exercise-library/41/push-up/"]] },
  46: { f: ["Lest sur le dos (gilet, ou disque tenu par un partenaire), corps aligné.", "Mains un peu plus larges que les épaules.", "Descends la poitrine près du sol, coudes à 45° environ.", "Remonte jusqu'aux bras tendus."],
        e: ["Lest mal calé qui glisse.", "Bassin qui s'affaisse."], m: "Pectoraux, triceps, avant des épaules.",
       s: [["Weight Training Guide : weighted push up", "https://weighttraining.guide/exercises/weighted-push-up"]] },
  47: { f: ["Allongé, haltères tenus au-dessus de la poitrine, paumes face à face, coudes légèrement fléchis.", "Ouvre les bras en arc de cercle, coudes fixes.", "Descends jusqu'à hauteur des épaules, sans aller plus bas.", "Ramène les haltères au-dessus de la poitrine comme pour serrer un arbre."],
        e: ["Tendre complètement les bras.", "Charge trop lourde (le mouvement devient un développé)."], m: "Pectoraux.",
       s: [["ACE : lying chest fly", "https://www.acefitness.org/resources/everyone/exercise-library/21/lying-chest-fly/"],
           ["Healthline : dumbbell chest fly", "https://www.healthline.com/health/exercise-fitness/dumbbell-chest-fly"]] },
  48: { f: ["Banc incliné à 30° environ, haltères au-dessus de la poitrine, paumes face à face, coudes légèrement fléchis.", "Ouvre les bras en arc de cercle, coudes fixes.", "Descends jusqu'à l'étirement du haut des pectoraux.", "Ramène les haltères au-dessus de la poitrine."],
        e: ["Descendre trop bas.", "Plier les coudes en cours de mouvement."], m: "Haut des pectoraux.",
       s: [["Healthline : dumbbell chest fly", "https://www.healthline.com/health/exercise-fitness/dumbbell-chest-fly"]] },
  49: { f: ["Entre deux poulies hautes, une poignée dans chaque main, un pied en avant.", "Coudes légèrement fléchis, buste stable, à peine penché.", "Ramène les mains devant toi en arc de cercle jusqu'à ce qu'elles se touchent.", "Reviens lentement jusqu'à l'étirement."],
        e: ["Plier les coudes pour tirer.", "Revenir trop loin en arrière."], m: "Pectoraux.",
       s: [["ACE : standing chest fly", "https://www.acefitness.org/resources/everyone/exercise-library/160/standing-chest-fly/"],
           ["ACE : standing incline cable flyes", "https://www.acefitness.org/resources/everyone/exercise-library/163/standing-incline-cable-flyes/"]] },
  50: { f: ["Face à la poulie haute, barre ou corde en main, bras presque tendus.", "Buste légèrement penché vers l'avant.", "Ramène la barre vers les cuisses en arc de cercle.", "Remonte lentement."],
        e: ["Plier les coudes.", "Se balancer."], m: "Pectoraux, grand dorsal.",
       s: [["ACE : straight arm pressdown", "https://www.acefitness.org/resources/everyone/exercise-library/334/straight-arm-pressdown/"]] },
  // ---------- Épaules ----------
  51: { f: ["Debout, pieds écartés de la largeur des hanches, un haltère dans chaque main à hauteur des épaules.", "Paumes vers l'avant, coudes sous les poignets, gaine le ventre et serre les fessiers.", "Pousse les haltères au-dessus de la tête sans les choquer.", "Termine bras tendus, puis redescends en contrôlant jusqu'aux épaules."],
        e: ["Se cambrer fortement.", "Laisser les haltères partir vers l'avant."], m: "Épaules, triceps, haut des pectoraux.",
       s: [["Université du Sussex : standing dumbbell press", "https://www.sussex.ac.uk/sport/documents/standing-dumbbell-press.pdf"]] },
  52: { f: ["Assis, dos contre le dossier, haltères posés sur les cuisses ; monte-les à hauteur des épaules.", "Paumes vers l'avant, coudes sous les poignets.", "Pousse les haltères au-dessus de la tête.", "Redescends en contrôlant jusqu'à hauteur des épaules."],
        e: ["Décoller le dos du dossier.", "Choquer les haltères en haut."], m: "Épaules, triceps.",
       s: [["ACE : seated overhead press", "https://www.acefitness.org/resources/everyone/exercise-library/45/seated-overhead-press/"]] },
  53: { f: ["Assis, haltères devant les épaules, paumes vers toi.", "Pousse vers le haut en tournant les paumes vers l'avant.", "Termine bras presque tendus au-dessus de la tête.", "Redescends en refaisant la rotation inverse."],
        e: ["Charge trop lourde pour contrôler la rotation.", "Se cambrer."], m: "Épaules (avant et côtés), triceps.",
       s: [["WebMD : how to do dumbbell arnold press", "https://webmd.com/fitness-exercise/how-to-do-dumbbell-arnold-press"]] },
  54: { f: ["Règle le siège : poignées à hauteur des épaules.", "Assis, dos contre le dossier, saisis les poignées.", "Pousse jusqu'aux bras presque tendus.", "Redescends lentement."],
        e: ["Décoller le dos.", "Verrouiller les coudes."], m: "Épaules, triceps.",
       s: [["ACE : seated shoulder press", "https://www.acefitness.org/resources/everyone/exercise-library/186/seated-shoulder-press/"]] },
  55: { f: ["Debout, haltères le long du corps, coudes légèrement fléchis.", "Monte les bras sur les côtés en menant avec les coudes.", "Arrête-toi à la hauteur des épaules, pouces très légèrement vers le haut.", "Redescends lentement."],
        e: ["Se balancer pour monter.", "Monter au-dessus des épaules en haussant les trapèzes."], m: "Épaules (faisceau latéral).",
       s: [["ACE : lateral raise", "https://www.acefitness.org/resources/everyone/exercise-library/26/lateral-raise/"]] },
  56: { f: ["Debout, haltères devant les cuisses, coudes légèrement fléchis.", "Monte un bras ou les deux devant toi jusqu'à hauteur des épaules.", "Marque un court arrêt en haut, sans élan du buste.", "Redescends lentement."],
        e: ["Se pencher en arrière.", "Donner de l'élan."], m: "Avant des épaules.",
       s: [["ACE : front raise", "https://www.acefitness.org/resources/everyone/exercise-library/54/front-raise/"]] },
  57: { f: ["Debout, un haltère dans chaque main, genoux légèrement fléchis.", "Penche le buste vers l'avant, dos plat, haltères sous la poitrine, coudes légèrement fléchis.", "Ouvre les bras sur les côtés jusqu'à la hauteur des épaules.", "Redescends lentement."],
        e: ["Se redresser pendant le mouvement.", "Donner de l'élan avec une charge trop lourde."], m: "Arrière des épaules, rhomboïdes.",
       s: [["ACE (34)", "https://www.acefitness.org/exercise-library-details/3/34/"],
           ["Healthline : rear lateral raises", "https://www.healthline.com/health/rear-lateral-raises"]] },
  58: { f: ["Debout, barre, haltères ou kettlebell devant les cuisses, prise à largeur d'épaules.", "Monte la charge le long du corps, coudes devant et plus hauts que les mains.", "Arrête-toi quand les coudes arrivent à hauteur des épaules.", "Redescends lentement."],
        e: ["Prise trop serrée.", "Continuer si l'épaule fait mal."], m: "Épaules, trapèzes.",
       s: [["Étude (22362088)", "https://pubmed.ncbi.nlm.nih.gov/22362088/"],
           ["Schoenfeld et al., tirage menton", "https://www.lookgreatnaked.com/articles/upright_row_implications_for_preventing_subacromial_impingement.pdf"]] },
  // ---------- Bras ----------
  59: { f: ["Debout, haltères le long du corps, paumes vers l'avant.", "Coudes collés au buste.", "Monte les haltères vers les épaules en serrant les biceps.", "Redescends lentement jusqu'aux bras tendus."],
        e: ["Balancer le buste.", "Avancer les coudes."], m: "Biceps.",
       s: [["ACE : bicep curl", "https://www.acefitness.org/resources/everyone/exercise-library/70/bicep-curl/"]] },
  60: { f: ["Debout, barre EZ en main sur les poignées inclinées.", "Coudes collés au buste.", "Monte la barre vers les épaules.", "Redescends lentement jusqu'aux bras presque tendus."],
        e: ["Se cambrer pour monter.", "Lâcher la descente."], m: "Biceps, brachial.",
       s: [["Human Kinetics : build strength with the cable ez bar biceps curl", "https://us.humankinetics.com/blogs/excerpt/build-strength-with-the-cable-ez-bar-biceps-curl"]] },
  62: { f: ["Assis sur un banc incliné à 45° environ, bras pendants.", "Paumes vers l'avant.", "Monte les haltères sans avancer les coudes.", "Redescends lentement jusqu'à l'étirement complet."],
        e: ["Décoller le dos du banc.", "Avancer les coudes."], m: "Biceps (chef long).",
       s: [["Healthline : incline dumbbell curl", "https://www.healthline.com/health/incline-dumbbell-curl"],
           ["PureGym : incline bicep curls", "https://www.puregym.com/exercises/arms-and-shoulders/bicep-curl/incline-bicep-curls/"]] },
  63: { f: ["Debout, haltères le long du corps, paumes face à face.", "Coudes collés au buste.", "Monte les haltères en gardant les paumes face à face.", "Redescends lentement."],
        e: ["Balancer les haltères.", "Tourner les poignets."], m: "Brachial, biceps, avant-bras.",
       s: [["ACE : hammer curl", "https://www.acefitness.org/resources/everyone/exercise-library/10/hammer-curl/"]] },
  64: { f: ["Face à la poulie basse, barre ou corde en main.", "Coudes collés au buste.", "Monte vers les épaules en serrant les biceps.", "Redescends lentement, la tension reste constante."],
        e: ["Bouger les coudes.", "Se pencher en arrière."], m: "Biceps.",
       s: [["Human Kinetics : build strength with the cable ez bar biceps curl", "https://us.humankinetics.com/blogs/excerpt/build-strength-with-the-cable-ez-bar-biceps-curl"]] },
  65: { f: ["Assis, arrière du bras appuyé contre l'intérieur de la cuisse.", "Haltère en main, bras tendu.", "Monte l'haltère vers l'épaule.", "Redescends lentement ; change de bras à la fin de la série."],
        e: ["Décoller le coude de la cuisse.", "Aider avec l'épaule."], m: "Biceps.",
       s: [["ACE : build your biceps workout", "https://www.acefitness.org/resources/everyone/blog/5694/build-your-biceps-workout/"]] },
  66: { f: ["Face à la poulie haute, barre ou corde en main.", "Coudes collés au buste, fixes.", "Pousse vers le bas jusqu'aux bras tendus, sans verrouiller.", "Remonte lentement sans laisser les coudes avancer."],
        e: ["Écarter les coudes.", "Se pencher au-dessus de la charge."], m: "Triceps.",
       s: [["ACE : triceps pushdowns", "https://www.acefitness.org/resources/everyone/exercise-library/185/triceps-pushdowns"]] },
  68: { f: ["Assis ou debout, haltère tenu à deux mains au-dessus de la tête.", "Coudes pointés vers le haut, près de la tête.", "Descends l'haltère derrière la tête.", "Remonte jusqu'aux bras tendus, sans verrouiller."],
        e: ["Écarter les coudes.", "Se cambrer."], m: "Triceps (chef long).",
       s: [["WebMD : how to do triceps extension", "https://www.webmd.com/fitness-exercise/cm/how-to-do-triceps-extension"]] },
  69: { f: ["Allongé sur un banc, barre EZ ou haltères bras tendus au-dessus du front.", "Coudes fixes, pointés vers le plafond.", "Descends la charge vers le front en pliant les coudes.", "Remonte jusqu'aux bras tendus."],
        e: ["Laisser les coudes s'écarter.", "Bouger les épaules."], m: "Triceps.",
       s: [["ACE : lying barbell triceps extensions", "https://www.acefitness.org/resources/everyone/exercise-library/36/lying-barbell-triceps-extensions/"]] },
  70: { f: ["Buste penché, une main en appui, haltère dans l'autre main.", "Bras collé au corps, coude plié à angle droit.", "Tends le bras vers l'arrière.", "Reviens lentement ; change de côté."],
        e: ["Bouger le coude.", "Donner de l'élan."], m: "Triceps.",
       s: [["ACE : dumbbell triceps kickback", "https://acefitness.org/exerciselibrary/55/dumbbell-triceps-kickback"]] },
  71: { f: ["Mains sur les barres parallèles ou un banc (sur un banc, descends peu), buste droit.", "Coudes près du corps.", "Descends jusqu'aux coudes à angle droit environ.", "Remonte jusqu'aux bras tendus."],
        e: ["Pencher le buste en avant (le travail passe aux pectoraux).", "Descendre trop bas si les épaules tirent."], m: "Triceps, pectoraux.",
       s: [["Étude (PMC9603242)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC9603242/"],
           ["E3 Rehab : how to perform dips", "https://e3rehab.com/how-to-perform-dips/"]] },
  // ---------- Abdos ----------
  72: { f: ["Allongé, genoux fléchis, pieds au sol, mains derrière la tête sans tirer.", "Expire et enroule le haut du dos en décollant les épaules.", "Marque un court arrêt en haut, sans tirer sur la nuque.", "Redescends lentement."],
        e: ["Tirer sur la nuque.", "Se relever avec élan."], m: "Grands droits de l'abdomen.",
       s: [["ACE : crunch", "https://www.acefitness.org/resources/everyone/exercise-library/52/crunch/"]] },
  73: { f: ["À genoux face à la poulie haute, corde tenue près de la tête.", "Expire et enroule le buste vers le sol en rapprochant les côtes du bassin.", "Marque un court arrêt en bas, hanches immobiles.", "Remonte lentement sans relâcher la tension."],
        e: ["Tirer avec les bras.", "Bouger les hanches au lieu d'enrouler le buste."], m: "Grands droits de l'abdomen.",
       s: [["ExRx : CBKneelingCrunch", "https://exrx.net/WeightExercises/RectusAbdominis/CBKneelingCrunch"]] },
  74: { f: ["Suspendu à la barre, bras tendus, épaules basses.", "Monte les genoux ou les jambes tendues vers la poitrine.", "Enroule le bassin en haut.", "Redescends lentement sans te balancer."],
        e: ["Se balancer.", "Monter les jambes sans enrouler le bassin."], m: "Abdominaux, fléchisseurs de hanche.",
       s: [["Healthline : hanging knee raises", "https://www.healthline.com/health/fitness/hanging-knee-raises"]] },
  75: { f: ["Allongé sur le dos, mains sous les fesses ou le long du corps.", "Bas du dos plaqué au sol.", "Monte les jambes jusqu'à la verticale.", "Redescends lentement sans toucher le sol."],
        e: ["Cambrer le bas du dos.", "Laisser retomber les jambes."], m: "Bas des abdominaux, fléchisseurs de hanche.",
       s: [["Cleveland Clinic : how to do leg lifts", "https://health.clevelandclinic.org/how-to-do-leg-lifts/"]] },
  76: { f: ["Appui sur les avant-bras, coudes sous les épaules.", "Corps aligné de la tête aux talons.", "Serre les fessiers et gaine le ventre.", "Respire normalement et tiens la position."],
        e: ["Laisser le bassin s'affaisser.", "Lever les fesses trop haut."], m: "Gainage abdominal, transverse.",
       s: [["ACE : front plank", "https://acefitness.org/resources/everyone/exercise-library/32/front-plank/"]] },
  77: { f: ["Sur le côté, appui sur l'avant-bras, coude sous l'épaule.", "Pieds l'un sur l'autre, corps aligné.", "Monte le bassin et tiens la position.", "Change de côté à mi-temps."],
        e: ["Laisser le bassin descendre.", "Tourner le buste vers le sol."], m: "Obliques, gainage latéral.",
       s: [["ACE : side plank with straight leg", "https://acefitness.org/exerciselibrary/101/side-plank-with-straight-leg"],
           ["Université du Michigan : abk4454", "https://uofmhealth.org/health-library/abk4454"]] },
  78: { f: ["Assis, genoux fléchis, pieds au sol (décolle-les quand c'est devenu facile).", "Buste incliné en arrière, dos droit, mains jointes ou charge tenue devant la poitrine.", "Tourne le buste d'un côté puis de l'autre.", "Reviens au centre en contrôlant, sans arrondir le dos."],
        e: ["Arrondir le dos.", "Bouger seulement les bras."], m: "Obliques, abdominaux.",
       s: [["NASM : russian twist", "https://www.nasm.org/resource-center/exercise-library/russian-twist"]] },
  79: { f: ["À genoux, mains sur la roue sous les épaules.", "Gaine le ventre, dos neutre.", "Fais rouler la roue vers l'avant aussi loin que tu restes gainé.", "Reviens en contractant les abdominaux."],
        e: ["Cambrer le bas du dos.", "Aller trop loin trop tôt."], m: "Abdominaux, gainage, grand dorsal.",
       s: [["Université du Sussex : ab wheel roll out", "https://www.sussex.ac.uk/sport/documents/ab-wheel-roll-out.pdf"]] },
  // ---------- Cardio ----------
  24: { f: ["Corde réglée : poignées à hauteur des aisselles, pied posé au milieu.", "Coudes près du corps, la rotation vient des poignets.", "Saute bas, sur l'avant des pieds.", "Garde un rythme régulier et respire."],
        e: ["Sauter trop haut.", "Tourner la corde avec les bras."], m: "Mollets, cardio.",
       s: [["Medibank : skipping rope workout", "https://www.medibank.com.au/livebetter/be-magazine/exercise/skipping-rope-workout/"]] },
  80: { f: ["Pieds sanglés, poignée en main, bras tendus.", "Pousse d'abord avec les jambes, puis bascule le buste, puis tire les bras.", "Reviens dans l'ordre inverse : bras, buste, jambes.", "Garde un rythme régulier (24 à 30 coups par minute)."],
        e: ["Tirer avec les bras avant de pousser les jambes.", "Arrondir le dos."], m: "Jambes, dos, bras, cardio.",
       s: [["Concept2 : understanding stroke rate", "https://www.concept2.com/products/understanding-stroke-rate"],
           ["British Rowing : perfect your technique", "https://www.britishrowing.org/indoor-rowing/go-row/how-to-indoor-row/perfect-your-technique/"]] },
  81: { f: ["Règle la selle : jambe presque tendue en bas du coup de pédale.", "Buste détendu, mains légères sur le guidon.", "Garde une cadence régulière.", "Ajoute de la résistance quand pédaler devient trop facile."],
        e: ["Selle trop basse.", "Se balancer sur la selle."], m: "Quadriceps, fessiers, cardio.",
       s: [["UMass : SelectingandEffectivelyUsingAStationaryBicycle", "https://websites.umass.edu/bodyshop/files/2009/07/SelectingandEffectivelyUsingAStationaryBicycle.pdf"],
           ["HSS : set up exercise bike", "https://www.hss.edu/health-library/move-better/set-up-exercise-bike"]] },
  82: { f: ["Démarre doucement puis augmente la vitesse.", "Buste droit, regard devant.", "Pose le pied sous le corps, foulée naturelle.", "Garde les mains libres ; ne touche les barres que pour retrouver l'équilibre."],
        e: ["Se tenir aux barres.", "Courir au bord du tapis."], m: "Jambes, cardio.",
       s: [["Kaiser Permanente : he.fitness machines.ta2040", "https://healthy.kaiserpermanente.org/health-wellness/health-encyclopedia/he.fitness-machines.ta2040"],
           ["ASICS : running on a treadmill", "https://www.asics.com/ie/en-ie/running-advice/running-on-a-treadmill/"]] },
  85: { f: ["Debout face à la machine, mains un peu au-dessus des yeux, coudes fléchis.", "Tire en basculant le buste aux hanches, genoux souples.", "Termine mains près des cuisses.", "Remonte en contrôlant."],
        e: ["Tirer seulement avec les bras.", "Arrondir le dos."], m: "Dos, bras, gainage, cardio.",
       s: [["Concept2 : skierg technique", "https://www.concept2.com/training/skierg-technique"]] },
  86: { f: ["Pieds posés sur les pédales ; le talon peut se soulever un peu.", "Buste droit, mains sur les poignées mobiles.", "Pousse et tire avec les bras en même temps que les jambes.", "Garde une cadence régulière."],
        e: ["Se pencher sur les poignées."], m: "Jambes, bras, cardio.",
       s: [["Sunny Health & Fitness : elliptical proper form workout", "https://sunnyhealthfitness.com/blogs/products/elliptical-proper-form-workout"]] },
  87: { f: ["Monte en posant tout le pied sur la marche.", "Buste droit, mains légères sur les rampes.", "Garde une vitesse que tu tiens toute la durée.", "Respire régulièrement."],
        e: ["S'appuyer de tout son poids sur les rampes.", "Monter sur la pointe des pieds."], m: "Jambes, fessiers, cardio.",
       s: [["UMass : SelectingandEffectivelyUsingaStairStepper Climber", "https://websites.umass.edu/bodyshop/files/2009/07/SelectingandEffectivelyUsingaStairStepper-Climber.pdf"]] },
  83: { f: ["Debout, buste droit.", "Monte les genoux à hauteur de hanches en alternant.", "Atterris sur l'avant du pied.", "Accompagne avec les bras."],
        e: ["Se pencher en arrière.", "Atterrir sur les talons."], m: "Fléchisseurs de hanche, mollets, cardio.",
       s: [["Université de Calgary : high knees", "https://ucalgary.ca/shred-injuries/all-sports/soccer/high-knees"],
           ["Marathon Handbook : high knees exercise guide", "https://marathonhandbook.com/high-knees-exercise-guide/"]] },
  84: { f: ["Debout, accroupis-toi et pose les mains au sol.", "Lance les pieds en arrière en position de pompe.", "Ramène les pieds vers les mains.", "Saute bras en l'air, puis enchaîne."],
        e: ["Laisser le bassin s'affaisser en planche.", "Atterrir jambes tendues."], m: "Tout le corps, cardio.",
       s: [["Cleveland Clinic : how to do burpee", "https://health.clevelandclinic.org/how-to-do-burpee/"]] },
  94: { f: ["Dos calé contre le dossier, juste sous les omoplates ; le boudin sur le pli des hanches, pas sur le ventre.", "Pieds à plat sur la plateforme, écartés comme les hanches : tibias à peu près verticaux en haut.", "Menton rentré, pousse dans les talons et monte les hanches jusqu'à aligner épaules, hanches et genoux.", "Marque un temps en haut en serrant les fessiers, puis redescends en contrôlant."],
        e: ["Cambrer le bas du dos pour monter plus haut.", "Pousser sur la pointe des pieds."], m: "Fessiers, ischio-jambiers.",
       s: [["Gravitus : machine hip thrust", "https://gravitus.com/guides/exercises/machine-hip-thrust"]] },
  95: { f: ["Élastique autour des cuisses, juste au-dessus des genoux.", "Haut du dos appuyé sur le banc, pieds à plat, écartés comme les hanches.", "Menton rentré, pousse dans les talons et monte les hanches, les genoux écartant l'élastique.", "En haut, bascule le bassin et serre les fessiers, puis redescends lentement."],
        e: ["Cambrer le bas du dos.", "Laisser les genoux rentrer sous la tension de l'élastique."], m: "Fessiers, ischio-jambiers.",
       s: [["The Prehab Guys : hip thrust with band around knees", "https://theprehabguys.com/vimeo-video/hip-thrust-band/"]] },
  96: { f: ["Élastique juste au-dessus des genoux, pieds à largeur d'épaules.", "Gaine le ventre, bras devant toi pour l'équilibre.", "Descends en poussant les hanches en arrière, genoux poussés vers l'extérieur contre l'élastique.", "Remonte en poussant dans tout le pied et serre les fessiers."],
        e: ["Laisser les genoux rentrer.", "Prendre un élastique trop fort qui dégrade le mouvement."], m: "Fessiers, quadriceps, adducteurs.",
       s: [["Healthline : banded squats", "https://www.healthline.com/nutrition/banded-squats"]] },
  97: { f: ["Élastique autour des chevilles ou au-dessus des genoux, pieds écartés comme les hanches.", "Fléchis les genoux en demi-squat, buste droit.", "Fais un pas sur le côté en gardant l'élastique tendu.", "Ramène l'autre pied en contrôlant, sans laisser l'élastique se détendre ; fais autant de pas dans chaque sens."],
        e: ["Laisser les genoux rentrer.", "Se redresser ou se dandiner à chaque pas."], m: "Fessiers, quadriceps.",
       s: [["Hinge Health : monster walk", "https://www.hingehealth.com/resources/articles/monster-walk/"]] },
  98: { f: ["Poulie en bas, sangle à la cheville, face à la machine, mains sur un appui.", "Buste légèrement penché, ventre gainé, jambe d'appui un peu fléchie.", "Pousse la jambe vers l'arrière et le haut en serrant le fessier, sans tourner le bassin.", "Reviens lentement ; fais toutes les répétitions d'un côté, puis change."],
        e: ["Cambrer le bas du dos ou ouvrir la hanche.", "Donner de l'élan."], m: "Fessiers, ischio-jambiers.",
       s: [["StrengthLog : cable glute kickback", "https://www.strengthlog.com/cable-glute-kickback/"]] },
  99: { f: ["Debout sur la plateforme, entre les poignées, pieds à largeur d'épaules.", "Descends et attrape les poignées, dos plat, poitrine sortie.", "Pousse dans les pieds et relève-toi, bras tendus.", "Redescends jusqu'aux genoux à angle droit environ, en contrôlant."],
        e: ["Arrondir le dos.", "Tirer avec les bras au lieu de pousser avec les jambes."], m: "Fessiers, quadriceps, adducteurs.",
       s: [["Exercise.com : Hammer Strength ground base squat", "https://exercise.com/exercises/hammer-strength-ground-base-squat"]] },
  100: { f: ["Bosu dôme vers le haut ; monte prudemment, un pied puis l'autre, près d'un appui si besoin.", "Pieds de part et d'autre du centre, regard devant, ventre gainé.", "Descends en poussant les hanches en arrière, genoux dans l'axe des pieds.", "Remonte lentement en gardant l'équilibre."],
        e: ["Laisser les genoux rentrer.", "Descendre vite et perdre l'équilibre."], m: "Fessiers, quadriceps, adducteurs.",
       s: [["Bodybuilding.com : Bosu ball squat", "https://bodybuilding.com/exercises/bosu-ball-squat"]] },
  101: { f: ["Bosu dôme vers le haut, pied avant posé au centre.", "Recule l'autre jambe, sur la pointe du pied, buste droit.", "Descends le genou arrière vers le sol, genou avant au-dessus du pied.", "Remonte en poussant sur le pied avant ; fais toutes les répétitions d'un côté, puis change."],
        e: ["Laisser le genou avant rentrer ou dépasser largement le pied.", "Arrondir le dos ou aller trop vite."], m: "Fessiers, quadriceps, ischio-jambiers.",
       s: [["Garage Gym Reviews : Bosu ball lunges", "https://www.garagegymreviews.com/bosu-ball-lunges"]] },
  104: { f: ["Mains sur les montants, bras tendus ou fléchis, épaules face aux mains.", "Buste penché, dos droit, ventre gainé.", "Pousse à petits pas, sur l'avant des pieds, sans t'arrêter.", "Une répétition = un trajet ; souffle entre les trajets."],
        e: ["Faire de très grandes foulées.", "Arrondir le dos."], m: "Fessiers, quadriceps, mollets.",
       s: [["Gymshark : guide to the sled push", "https://www.gymshark.com/blog/article/guide-to-the-sled-push"]] },
  105: { f: ["Face au traîneau, la corde à deux mains, recule jusqu'à la tendre.", "Pieds à largeur d'épaules, quart de squat, poitrine haute.", "Recule à petits pas rapides en poussant dans le milieu du pied, coudes près du corps.", "Garde la corde tendue jusqu'au bout ; une répétition = un trajet."],
        e: ["Se pencher trop en arrière.", "Tirer avec une corde molle ou bloquer la respiration."], m: "Quadriceps, fessiers, ischio-jambiers.",
       s: [["Gymshark : how to sled pull", "https://www.gymshark.com/blog/article/how-to-sled-pull"]] },
  102: { f: ["Élastique fixé à hauteur de tête à un poteau solide, un brin dans chaque main.", "Recule jusqu'à le tendre, bras devant, ventre gainé.", "Tire vers le visage, coudes hauts, en serrant les omoplates.", "Marque un temps, puis reviens lentement."],
        e: ["Élastique trop fort : le haut du dos hausse les épaules.", "Se pencher ou cambrer pour tirer."], m: "Arrière d'épaules, trapèzes.",
       s: [["Healthline : face pulls", "https://www.healthline.com/health/face-pulls"]] },
  103: { f: ["Face au traîneau, la corde à deux mains, recule jusqu'à la tendre, bras tendus.", "Descends en demi-squat, dos droit, ventre gainé.", "Tire la corde vers le bas de la poitrine, coudes près du corps, en serrant les omoplates.", "Quand le traîneau s'arrête, recule pour retendre la corde et recommence."],
        e: ["Arrondir le dos.", "Tirer en se relevant d'un coup sec."], m: "Grand dorsal, trapèzes, biceps, arrière d'épaules, quadriceps.",
       s: [["Brookbush Institute : squat to row sled pull", "https://brookbushinstitute.com/video/squat-to-row-sled-pull"]] },
  106: { f: ["Bosu posé sur le dôme, face plate vers le haut.", "Mains sur les bords du plateau, un peu plus larges que les épaules, corps aligné.", "Descends la poitrine vers le plateau en le gardant à l'horizontale.", "Pousse jusqu'aux bras presque tendus ; sur les genoux si c'est trop dur."],
        e: ["Laisser le bassin s'affaisser.", "Verrouiller les coudes d'un coup."], m: "Pectoraux, avant d'épaules, triceps, abdos.",
       s: [["Trainwell : Bosu push-up", "https://trainwell.net/exercises/bosu-push-up"]] },
  107: { f: ["Élastique fixé à hauteur de poitrine ; place-toi de profil, pieds à largeur d'épaules, genoux souples.", "Mains jointes contre la poitrine, recule jusqu'à tendre l'élastique.", "Tends les bras droit devant et tiens un instant sans laisser le buste tourner.", "Ramène lentement ; fais autant de répétitions de chaque côté."],
        e: ["Laisser le buste ou les hanches pivoter vers l'ancrage.", "Cambrer le dos."], m: "Abdos (obliques).",
       s: [["Dick's Pro Tips : Pallof press", "https://www.dickssportinggoods.com/protips/sports-and-activities/exercise-and-fitness/how-to-do-the-palloff-press"]] },
  108: { f: ["En planche bras tendus, mains sous les épaules, corps aligné.", "Gaine le ventre, hanches basses et stables.", "Amène un genou vers la poitrine, sans rebondir.", "Repose le pied et change de jambe, à un rythme régulier."],
        e: ["Monter les fesses ou laisser le bassin tomber.", "Laisser les épaules partir derrière les mains."], m: "Abdos, quadriceps.",
       s: [["Experience Life : mountain climber", "https://experiencelife.lifetime.life/article/break-it-down-the-mountain-climber/"]] },
  109: { f: ["Allongé sur le dos, bras tendus vers le plafond, jambes tendues et levées.", "Plaque le bas du dos au sol et rentre le menton.", "Descends lentement les bras vers l'arrière et les jambes vers le sol, sans décoller le bas du dos.", "Reviens à la position de départ en soufflant."],
        e: ["Laisser le bas du dos se creuser.", "Descendre plus bas que ce que tu contrôles."], m: "Abdos.",
       s: [["Hinge Health : hollow body hold", "https://www.hingehealth.com/resources/articles/hollow-body-hold"]] },
  110: { f: ["Allongé sur le dos, bras tendus derrière la tête, jambes tendues et serrées.", "Gaine le ventre et décolle légèrement les pieds.", "En soufflant, monte en même temps le buste et les jambes pour toucher tes pieds.", "Redescends lentement sans reposer complètement les pieds."],
        e: ["Prendre de l'élan.", "Creuser le bas du dos ; au besoin, plie les genoux."], m: "Abdos, quadriceps.",
       s: [["WebMD : how to do V-ups", "https://www.webmd.com/fitness-exercise/how-to-do-v-ups"]] },
  112: { f: ["Une extrémité dans chaque main, corde ancrée devant toi, sans la tendre complètement.", "Demi-squat, dos droit, ventre gainé.", "Monte et baisse les bras en alternance pour envoyer des vagues jusqu'à l'ancrage.", "Garde un rythme régulier et respire."],
        e: ["Rester jambes tendues.", "Arrondir le dos ou hausser les épaules."], m: "Épaules, bras, gainage, cardio.",
       s: [["NSCA : utilizing battling rope exercises", "https://www.nsca.com/contentassets/e4cffa69998c475d81bd7e390559a81b/ptq3.1-utilizing-battling-rope-exercises-for-hiit-smit.pdf"]] },
  111: { f: ["Mains sur le Bosu, corps en planche, pieds au sol sur la pointe.", "Épaules au-dessus des mains, ventre gainé.", "Amène un genou vers la poitrine, repose-le, puis l'autre.", "Accélère seulement tant que le Bosu reste stable."],
        e: ["Monter les fesses ou laisser le bassin tomber.", "Aller si vite que les mains bougent."], m: "Abdos, épaules, cardio.",
       s: [["Sweat : Bosu ball mountain climber", "https://www.sweat.com/exercises/bosu-ball-mountain-climber"]] }
};

// ---------- Fiche d'un exercice : toucher simple (1.8.118) ou appui long sur n'importe quelle image d'exercice ----------
// Couche à part (au-dessus des volets) : la fiche peut s'ouvrir depuis la liste « Ajouter un exercice » sans la fermer.
function ficheHtml(e) {
  const en = getLang() === 'en';
  // Exercice personnalisé : la fiche est le texte saisi à sa création (js/exercices_perso.js), sans source
  const lignes = t => (t ? t.split('\n') : []);
  const fiche = FICHES[e.id] ? Object.assign({}, FICHES[e.id], en ? FICHES_EN[e.id] : null)
    : e.custom && (e.how || e.avoid) ? { f: lignes(e.how), e: lignes(e.avoid) } : null;
  const chips = [en ? GROUPS_EN[e.group] || e.group : e.group];
  if (e.poly) chips.push(en ? 'Compound' : 'Polyarticulaire');
  if (!e.cardio && e.rest) chips.push((en ? 'Rest ' : 'Repos ') + formatRestDuration(e.rest));
  else if (e.cardio && e.group !== 'Cardio') chips.push('Cardio');  // 1.8.88 : le groupe dit déjà « Cardio » (pastille en double)
  let html = `<div class="exf-hero"><div class="ex-icon-badge">${getIcon(e.name, true)}</div></div>
    <h2 class="sheet-title center" id="fiche-title">${escapeHtml(exLabel(e.id || e.name))}</h2>${exOtherLabelHtml(e)}
    ${e.custom ? `<p class="exf-perso"><span>${en ? 'Custom exercise' : 'Exercice personnalisé'}</span>${fiche ? `<small>${en ? 'Guide not checked against a source' : 'Fiche non vérifiée par une source'}</small>` : ''}</p>` : ''}
    <div class="exf-chips">${chips.map(c => `<span class="exf-chip">${escapeHtml(c)}</span>`).join('')}</div>`;
  if (fiche) {
    // texte saisi par l'usager : jamais traduit (lang)
    const own = e.custom ? ' lang="und"' : '';
    if (fiche.f.length) html += `<h3 class="exf-h">${en ? 'Do' : 'Bien faire'}</h3><ol class="exf-list"${own}>${fiche.f.map(t => `<li>${escapeHtml(t)}</li>`).join('')}</ol>`;
    if (fiche.e && fiche.e.length) html += `<h3 class="exf-h">${en ? 'Avoid' : 'À éviter'}</h3><ul class="exf-list avoid"${own}>${fiche.e.map(t => `<li>${escapeHtml(t)}</li>`).join('')}</ul>`;
    if (fiche.s && fiche.s.length) html += `<div class="exf-src"><span>${fiche.s.length > 1 ? 'Sources' : 'Source'}</span><ul>${fiche.s.map(([t, u]) => `<li><a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t)}</a></li>`).join('')}</ul></div>`;
  }
  // 1.8.19 : « Fermer » fixe en bas, en noir (couleurs inversées), sur un halo comme sous le menu
  html += `<div class="fiche-foot">${canEditCustom(e) ? `<button type="button" class="btn btn-secondary fiche-edit-btn" data-onclick="openCustomEditor(${e.id})">${en ? 'Edit exercise' : 'Modifier l’exercice'}</button>` : ''}<button type="button" class="btn fiche-close-btn" data-onclick="closeFiche()">${en ? 'Close' : 'Fermer'}</button></div>`;
  return html;
}

function openFiche(ref) {
  const e = exInfo(ref);
  if (!e || !e.name) return;
  let overlay = document.getElementById('fiche-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'fiche-overlay';
    overlay.className = 'sheet-overlay fiche-overlay';
    overlay.addEventListener('click', ev => { if (ev.target === overlay) closeFiche(); });
    document.body.appendChild(overlay);
  }
  // 1.8.19 : pleine page, sans croix (« Fermer » fixe en bas)
  overlay.innerHTML = `<div class="sheet tall fiche-sheet" role="dialog" aria-modal="true" aria-labelledby="fiche-title">${ficheHtml(e)}</div>`;
  overlay.classList.add('open');
}

function closeFiche() {
  const overlay = document.getElementById('fiche-overlay');
  if (overlay) { overlay.classList.remove('open'); overlay.innerHTML = ''; }
}

// 1.8.249 (accessibilité, son choix du 15 déc.) : la fiche se zoome à deux doigts comme le reste de l'app
// (le blocage du pincer et du geste iOS de la 1.8.118 est retiré) ; le double toucher ne zoome pas (style.css).

document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') { const o = document.getElementById('fiche-overlay'); if (o && o.classList.contains('open')) { ev.stopPropagation(); closeFiche(); } }
}, true);

// Image d'exercice, partout dans l'app : 1.8.118 (co-auteur : Claude), le toucher simple ouvre la fiche, à la place
// de l'effet de la ligne (ouvrir l'exercice en séance, cocher dans « Ajouter un exercice »…), que le reste de la
// ligne garde. L'appui long (≈ 0,5 s) ouvre toujours la fiche ; le clic qui suit est alors ignoré.
(function bindFicheLongPress() {
  const LONG_MS = 500, MOVE_PX = 10;
  let timer = null, startX = 0, startY = 0, fired = false, firedUp = 0;
  const cancel = () => { clearTimeout(timer); timer = null; };
  document.addEventListener('pointerdown', ev => {
    // 1.8.22 : un nouvel appui annule le blocage du clic (sur téléphone, le relâché d'un appui long ne produit
    // pas toujours de clic : le blocage restait armé et avalait le premier appui sur « Fermer »)
    if (fired && Date.now() - firedUp > 50) fired = false;
    const badge = ev.target.closest && ev.target.closest('.ex-icon-badge');
    if (!badge || badge.closest('.fiche-sheet')) return;
    const src = badge.querySelector('[data-ex]');
    if (!src) return;
    fired = false; startX = ev.clientX; startY = ev.clientY;
    cancel();
    timer = setTimeout(() => {
      timer = null; fired = true;
      try { if (navigator.vibrate) navigator.vibrate(15); } catch (_) {}
      openFiche(src.dataset.ex);
    }, LONG_MS);
  }, true);
  document.addEventListener('pointermove', ev => { if (timer && Math.hypot(ev.clientX - startX, ev.clientY - startY) > MOVE_PX) cancel(); }, true);
  ['pointerup', 'pointercancel', 'scroll'].forEach(t => document.addEventListener(t, ev => { if (fired && t !== 'scroll') firedUp = Date.now(); cancel(); }, true));
  // seul le clic qui suit immédiatement le relâché de l'appui long est ignoré
  document.addEventListener('click', ev => {
    if (fired) { const recent = Date.now() - firedUp < 600; fired = false; if (recent) { ev.stopPropagation(); ev.preventDefault(); return; } }
    const badge = ev.target.closest && ev.target.closest('.ex-icon-badge');
    if (!badge || badge.closest('.fiche-sheet')) return;
    const src = badge.querySelector('[data-ex]');
    if (!src) return;
    ev.stopPropagation(); ev.preventDefault(); cancel();
    if (openDayMenu(badge)) return; // pendant la séance : fiche ou remplacer (js/seance_jour.js)
    openFiche(src.dataset.ex);
  }, true);
  document.addEventListener('contextmenu', ev => { if (ev.target.closest && ev.target.closest('.ex-icon-badge')) ev.preventDefault(); }, true);
})();
