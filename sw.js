// Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
// SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
// Service Worker - Suivi Fitness
// APP_VERSION doit être incrémenté à chaque release (en même temps que
// manifest.json) : le navigateur ne réinstalle le service worker que si
// le contenu de ce fichier change.
const APP_VERSION = '1.8.341';
// 1.7.64 (co-auteur : Claude) : production (…/suivi-fitness/) et test (…/suivi-fitness/dev/) sont sur le même
// domaine et partagent le stockage des caches : chaque version nomme ses caches d'après son dossier et ne
// supprime que les siens (plus les anciens caches sans dossier, d'avant la 1.7.64).
const SCOPE_PATH = new URL(self.registration ? self.registration.scope : self.location.href).pathname;
const CACHE_PREFIX = 'suivi-fitness:' + SCOPE_PATH + ':';
const CACHE_NAME = CACHE_PREFIX + APP_VERSION;
const isLegacyCache = (k) => /^suivi-fitness-\d/.test(k);
const ASSETS = [
  './',
  './index.html',
  './app.js',
  './js/theme.js',
  './js/chronos.js',
  './js/chrono_tenu.js',
  './js/seance.js',
  './js/seance_jour.js',
  './js/exercices_perso.js',
  './js/quick_logic.js',
  './js/quick_pile.js',
  './js/quick_input.js',
  './js/historique.js',
  './js/graphiques.js',
  './js/analyse.js',
  './js/drive.js',
  './js/sauvegarde.js',
  './js/mises-a-jour.js',
  './style.css',
  './manifest.json',
  './nouveautes.json',
  './data.json',
  './js/chart.umd.min.js',
  './js/qrcode.js',
  './js/security.js',
  './js/demarrage.js',
  './js/evenements.js',
  './js/zoom.js',
  './js/catalogue.js',
  './js/programmes.js',
  './js/bonhomme.js',
  './js/records.js',
  './js/partage.js',
  './js/aide.js',
  './js/jsqr.min.js',
  './js/fiches.js',
  './js/langue.js',
  './js/textes_en.js',
  './js/fiches_en.js',
  './js/installation.js',
  './js/periode.js',
  './js/trophees.js',
  './js/meta.js',
  './js/muscles.js',
  './js/carte.js',
  './js/annee.js',
  './js/glisser.js',
  './js/demenagement.js',
  './js/compteur.js',
  './icons/demenagement-ancienne-android.webp',
  './icons/demenagement-nouvelle-android.webp',
  './icons/demenagement-ancienne-iphone.webp',
  './icons/demenagement-nouvelle-iphone.webp',
  './carte/barre.webp',
  './carte/baleine.webp',
  './carte/elephant.webp',
  './carte/rhinoceros.webp',
  './carte/cheval.webp',
  './carte/gorille.webp',
  './carte/chrono.webp',
  './carte/casque_volume.webp',
  './carte/regularite.webp',
  './carte/halteres.webp',
  './carte/haltere_seul.webp',
  './carte/machine.webp',
  './carte/poulie.webp',
  './carte/velo.webp',
  './carte/ski.webp',
  './carte/rameur.webp',
  './carte/stair.webp',
  './carte/tapis.webp',
  './carte/corde.webp',
  './carte/elliptique.webp',
  './carte/traction.webp',
  './carte/dips.webp',
  './carte/bras.webp',
  './carte/kettle.webp',
  './carte/casque.png',
  './carte/lion.png',
  './carte/calendrier.png',
  './carte/kettle.png',
  './carte/logo.webp',
  './fonts/barlow-latin-900-normal.woff2',
  './fonts/barlow-condensed-latin-700-normal.woff2',
  './fonts/barlow-condensed-latin-800-normal.woff2',
  './fonts/old-standard-tt-latin-700-normal.woff2',
  './js/retours.js',
  './css/fonts.css',
  './fonts/saira-semi-condensed-latin-600-normal.woff2',
  './fonts/saira-semi-condensed-latin-700-normal.woff2',
  './fonts/saira-semi-condensed-latin-400-normal.woff2',
  './fonts/saira-semi-condensed-latin-500-normal.woff2',
  './fonts/caveat-latin-600-normal.woff2',
  './wallpapers/barre.jpg',
  './wallpapers/barre-mini.jpg',
  './wallpapers/halteres.jpg',
  './wallpapers/halteres-mini.jpg',
  './wallpapers/kettlebell.jpg',
  './wallpapers/kettlebell-mini.jpg',
  './wallpapers/bienvenue.jpg',
  './wallpapers/bienvenue-mini.jpg',
  './wallpapers/intro-debut.jpg',
  './wallpapers/ratelier.jpg',
  './wallpapers/ratelier-mini.jpg',
  './wallpapers/squat.jpg',
  './wallpapers/squat-mini.jpg',
  './wallpapers/poigne.jpg',
  './wallpapers/poigne-mini.jpg',
  './wallpapers/disques.jpg',
  './wallpapers/disques-mini.jpg',
  './wallpapers/geometrie.jpg',
  './wallpapers/geometrie-mini.jpg',
  './wallpapers/salle.jpg',
  './wallpapers/salle-mini.jpg',
  './wallpapers/cordes.jpg',
  './wallpapers/cordes-mini.jpg',
  './wallpapers/fente.jpg',
  './wallpapers/fente-mini.jpg',
  './wallpapers/rack.jpg',
  './wallpapers/rack-mini.jpg',
  './wallpapers/slamball.jpg',
  './wallpapers/slamball-mini.jpg',
  './wallpapers/frontsquat.jpg',
  './wallpapers/frontsquat-mini.jpg',
  './wallpapers/minimal.jpg',
  './wallpapers/minimal-mini.jpg',
  './wallpapers/saut.jpg',
  './wallpapers/saut-mini.jpg',
  './wallpapers/desert.jpg',
  './wallpapers/desert-mini.jpg',
  './wallpapers/kbrouge.jpg',
  './wallpapers/kbrouge-mini.jpg',
  './wallpapers/doree.jpg',
  './wallpapers/doree-mini.jpg',
  './wallpapers/turquoise.jpg',
  './wallpapers/turquoise-mini.jpg',
  './wallpapers/encre.jpg',
  './wallpapers/encre-mini.jpg',
  './wallpapers/cercle.jpg',
  './wallpapers/cercle-mini.jpg',
  './wallpapers/jaguar.jpg',
  './wallpapers/jaguar-mini.jpg',
  './wallpapers/louve.jpg',
  './wallpapers/louve-mini.jpg',
  './wallpapers/brasier.jpg',
  './wallpapers/brasier-mini.jpg',
  './wallpapers/comete.jpg',
  './wallpapers/comete-mini.jpg',
  './wallpapers/curl.jpg',
  './wallpapers/curl-mini.jpg',
  './wallpapers/magnesie.jpg',
  './wallpapers/magnesie-mini.jpg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/bienvenue.webp',
  './icons/apple-touch-icon.png',
  './icons/bmc-tasse.png',
  './icons/bench_press.webp',
  './icons/biceps_curl.webp',
  './icons/calf_raise.webp',
  './icons/deadlift.webp',
  './icons/dips.webp',
  './icons/dumbbell_row.webp',
  './icons/incline_dumbbell_press.webp',
  './icons/lat_pulldown.webp',
  './icons/lateral_raise.webp',
  './icons/leg_curl.webp',
  './icons/leg_extension.webp',
  './icons/leg_press.webp',
  './icons/overhead_press.webp',
  './icons/pull_up.webp',
  './icons/reverse_fly.webp',
  './icons/rower.webp',
  './icons/seated_row.webp',
  './icons/triceps_extension.webp',
  './icons/walking_lunge.webp',
  './icons/cable_curl.webp',
  './icons/dumbbell_triceps_extension.webp',
  './icons/cable_crunch.webp',
  './icons/decline_bench.webp',
  './icons/cable_fly.webp',
  './icons/incline_curl.webp',
  './icons/russian_twist.webp',
  './icons/treadmill.webp',
  './icons/side_plank.webp',
  './icons/dumbbell_fly.webp',
  './icons/incline_dumbbell_fly.webp',
  './icons/weighted_push_ups.webp',
  './icons/bench_dips.webp',
  './icons/skull_crusher.webp',
  './icons/arnold_press.webp',
  './icons/machine_shoulder_press.webp',
  './icons/upright_row.webp',
  './icons/ez_bar_curl.webp',
  './icons/ab_wheel.webp',
  './icons/barbell_shrugs.webp',
  './icons/pullover.webp',
  './icons/dumbbell_calf_raise.webp',
  './icons/incline_bench.webp',
  './icons/cable_row.webp',
  './icons/face_pull.webp',
  './icons/dumbbell_shrugs.webp',
  './icons/assisted_pull_up.webp',
  './icons/neutral_grip_pull_up.webp',
  './icons/bent_over_dumbbell_row.webp',
  './icons/straight_arm_pulldown.webp',
  './icons/hanging_leg_raises.webp',
  './icons/burpees.webp',
  './icons/ski_erg.webp',
  './icons/elliptical.webp',
  './icons/stair_climber.webp',
  './icons/barbell_row.webp',
  './icons/barbell_squat.webp',
  './icons/bulgarian_split_squat.webp',
  './icons/cable_pullover.webp',
  './icons/concentration_curl.webp',
  './icons/crunch.webp',
  './icons/dumbbell_bench_press.webp',
  './icons/dumbbell_hip_thrust.webp',
  './icons/bosu_mountain_climbers.webp',
  './icons/battle_rope.webp',
  './icons/v_up.webp',
  './icons/abs_fly.webp',
  './icons/floor_knee_drive.webp',
  './icons/pallof_press.webp',
  './icons/bosu_push_ups.webp',
  './icons/sled_row.webp',
  './icons/band_face_pull.webp',
  './icons/sled_pull.webp',
  './icons/sled_push.webp',
  './icons/bosu_reverse_lunge.webp',
  './icons/bosu_squat.webp',
  './icons/ground_base_squat.webp',
  './icons/cable_kickback.webp',
  './icons/monster_walk.webp',
  './icons/band_squat.webp',
  './icons/band_hip_thrust.webp',
  './icons/hip_thrust_machine.webp',
  './icons/dumbbell_squat.webp',
  './icons/front_raises.webp',
  './icons/goblet_squat.webp',
  './icons/hack_squat.webp',
  './icons/hammer_curl.webp',
  './icons/hip_abduction.webp',
  './icons/hip_adduction.webp',
  './icons/hip_thrust.webp',
  './icons/jump_rope.webp',
  './icons/lunges.webp',
  './icons/lying_leg_raises.webp',
  './icons/mountain_climbers.webp',
  './icons/plank.webp',
  './icons/push_ups.webp',
  './icons/romanian_deadlift.webp',
  './icons/seated_calf_raise.webp',
  './icons/seated_dumbbell_press.webp',
  './icons/seated_leg_curl.webp',
  './icons/single_leg_extension.webp',
  './icons/stationary_bike.webp',
  './icons/step_up.webp',
  './icons/stiff_leg_deadlift.webp',
  './icons/triceps_kickback.webp',
  './muscles/femme/clair/arriere/adducteurs_intense.webp',
  './muscles/femme/clair/arriere/adducteurs_normal.webp',
  './muscles/femme/clair/arriere/adducteurs_un_peu.webp',
  './muscles/femme/clair/arriere/avant_bras_intense.webp',
  './muscles/femme/clair/arriere/avant_bras_normal.webp',
  './muscles/femme/clair/arriere/avant_bras_un_peu.webp',
  './muscles/femme/clair/arriere/deltoides_arriere_intense.webp',
  './muscles/femme/clair/arriere/deltoides_arriere_normal.webp',
  './muscles/femme/clair/arriere/deltoides_arriere_un_peu.webp',
  './muscles/femme/clair/arriere/fessiers_intense.webp',
  './muscles/femme/clair/arriere/fessiers_normal.webp',
  './muscles/femme/clair/arriere/fessiers_un_peu.webp',
  './muscles/femme/clair/arriere/grand_dorsal_intense.webp',
  './muscles/femme/clair/arriere/grand_dorsal_normal.webp',
  './muscles/femme/clair/arriere/grand_dorsal_un_peu.webp',
  './muscles/femme/clair/arriere/ischio_intense.webp',
  './muscles/femme/clair/arriere/ischio_normal.webp',
  './muscles/femme/clair/arriere/ischio_un_peu.webp',
  './muscles/femme/clair/arriere/lombaires_intense.webp',
  './muscles/femme/clair/arriere/lombaires_normal.webp',
  './muscles/femme/clair/arriere/lombaires_un_peu.webp',
  './muscles/femme/clair/arriere/mollets_intense.webp',
  './muscles/femme/clair/arriere/mollets_normal.webp',
  './muscles/femme/clair/arriere/mollets_un_peu.webp',
  './muscles/femme/clair/arriere/trapezes_intense.webp',
  './muscles/femme/clair/arriere/trapezes_normal.webp',
  './muscles/femme/clair/arriere/trapezes_un_peu.webp',
  './muscles/femme/clair/arriere/triceps_intense.webp',
  './muscles/femme/clair/arriere/triceps_normal.webp',
  './muscles/femme/clair/arriere/triceps_un_peu.webp',
  './muscles/femme/clair/arriere_base.webp',
  './muscles/femme/clair/avant/abdominaux_intense.webp',
  './muscles/femme/clair/avant/abdominaux_normal.webp',
  './muscles/femme/clair/avant/abdominaux_un_peu.webp',
  './muscles/femme/clair/avant/adducteurs_intense.webp',
  './muscles/femme/clair/avant/adducteurs_normal.webp',
  './muscles/femme/clair/avant/adducteurs_un_peu.webp',
  './muscles/femme/clair/avant/avant_bras_intense.webp',
  './muscles/femme/clair/avant/avant_bras_normal.webp',
  './muscles/femme/clair/avant/avant_bras_un_peu.webp',
  './muscles/femme/clair/avant/biceps_intense.webp',
  './muscles/femme/clair/avant/biceps_normal.webp',
  './muscles/femme/clair/avant/biceps_un_peu.webp',
  './muscles/femme/clair/avant/deltoides_avant_intense.webp',
  './muscles/femme/clair/avant/deltoides_avant_normal.webp',
  './muscles/femme/clair/avant/deltoides_avant_un_peu.webp',
  './muscles/femme/clair/avant/fessiers_intense.webp',
  './muscles/femme/clair/avant/fessiers_normal.webp',
  './muscles/femme/clair/avant/fessiers_un_peu.webp',
  './muscles/femme/clair/avant/mollets_intense.webp',
  './muscles/femme/clair/avant/mollets_normal.webp',
  './muscles/femme/clair/avant/mollets_un_peu.webp',
  './muscles/femme/clair/avant/pectoraux_intense.webp',
  './muscles/femme/clair/avant/pectoraux_normal.webp',
  './muscles/femme/clair/avant/pectoraux_un_peu.webp',
  './muscles/femme/clair/avant/quadriceps_intense.webp',
  './muscles/femme/clair/avant/quadriceps_normal.webp',
  './muscles/femme/clair/avant/quadriceps_un_peu.webp',
  './muscles/femme/clair/avant/trapezes_intense.webp',
  './muscles/femme/clair/avant/trapezes_normal.webp',
  './muscles/femme/clair/avant/trapezes_un_peu.webp',
  './muscles/femme/clair/avant_base.webp',
  './muscles/femme/sombre/arriere/adducteurs_intense.webp',
  './muscles/femme/sombre/arriere/adducteurs_normal.webp',
  './muscles/femme/sombre/arriere/adducteurs_un_peu.webp',
  './muscles/femme/sombre/arriere/avant_bras_intense.webp',
  './muscles/femme/sombre/arriere/avant_bras_normal.webp',
  './muscles/femme/sombre/arriere/avant_bras_un_peu.webp',
  './muscles/femme/sombre/arriere/deltoides_arriere_intense.webp',
  './muscles/femme/sombre/arriere/deltoides_arriere_normal.webp',
  './muscles/femme/sombre/arriere/deltoides_arriere_un_peu.webp',
  './muscles/femme/sombre/arriere/fessiers_intense.webp',
  './muscles/femme/sombre/arriere/fessiers_normal.webp',
  './muscles/femme/sombre/arriere/fessiers_un_peu.webp',
  './muscles/femme/sombre/arriere/grand_dorsal_intense.webp',
  './muscles/femme/sombre/arriere/grand_dorsal_normal.webp',
  './muscles/femme/sombre/arriere/grand_dorsal_un_peu.webp',
  './muscles/femme/sombre/arriere/ischio_intense.webp',
  './muscles/femme/sombre/arriere/ischio_normal.webp',
  './muscles/femme/sombre/arriere/ischio_un_peu.webp',
  './muscles/femme/sombre/arriere/lombaires_intense.webp',
  './muscles/femme/sombre/arriere/lombaires_normal.webp',
  './muscles/femme/sombre/arriere/lombaires_un_peu.webp',
  './muscles/femme/sombre/arriere/mollets_intense.webp',
  './muscles/femme/sombre/arriere/mollets_normal.webp',
  './muscles/femme/sombre/arriere/mollets_un_peu.webp',
  './muscles/femme/sombre/arriere/trapezes_intense.webp',
  './muscles/femme/sombre/arriere/trapezes_normal.webp',
  './muscles/femme/sombre/arriere/trapezes_un_peu.webp',
  './muscles/femme/sombre/arriere/triceps_intense.webp',
  './muscles/femme/sombre/arriere/triceps_normal.webp',
  './muscles/femme/sombre/arriere/triceps_un_peu.webp',
  './muscles/femme/sombre/arriere_base.webp',
  './muscles/femme/sombre/avant/abdominaux_intense.webp',
  './muscles/femme/sombre/avant/abdominaux_normal.webp',
  './muscles/femme/sombre/avant/abdominaux_un_peu.webp',
  './muscles/femme/sombre/avant/adducteurs_intense.webp',
  './muscles/femme/sombre/avant/adducteurs_normal.webp',
  './muscles/femme/sombre/avant/adducteurs_un_peu.webp',
  './muscles/femme/sombre/avant/avant_bras_intense.webp',
  './muscles/femme/sombre/avant/avant_bras_normal.webp',
  './muscles/femme/sombre/avant/avant_bras_un_peu.webp',
  './muscles/femme/sombre/avant/biceps_intense.webp',
  './muscles/femme/sombre/avant/biceps_normal.webp',
  './muscles/femme/sombre/avant/biceps_un_peu.webp',
  './muscles/femme/sombre/avant/deltoides_avant_intense.webp',
  './muscles/femme/sombre/avant/deltoides_avant_normal.webp',
  './muscles/femme/sombre/avant/deltoides_avant_un_peu.webp',
  './muscles/femme/sombre/avant/fessiers_intense.webp',
  './muscles/femme/sombre/avant/fessiers_normal.webp',
  './muscles/femme/sombre/avant/fessiers_un_peu.webp',
  './muscles/femme/sombre/avant/mollets_intense.webp',
  './muscles/femme/sombre/avant/mollets_normal.webp',
  './muscles/femme/sombre/avant/mollets_un_peu.webp',
  './muscles/femme/sombre/avant/pectoraux_intense.webp',
  './muscles/femme/sombre/avant/pectoraux_normal.webp',
  './muscles/femme/sombre/avant/pectoraux_un_peu.webp',
  './muscles/femme/sombre/avant/quadriceps_intense.webp',
  './muscles/femme/sombre/avant/quadriceps_normal.webp',
  './muscles/femme/sombre/avant/quadriceps_un_peu.webp',
  './muscles/femme/sombre/avant/trapezes_intense.webp',
  './muscles/femme/sombre/avant/trapezes_normal.webp',
  './muscles/femme/sombre/avant/trapezes_un_peu.webp',
  './muscles/femme/sombre/avant_base.webp',
  './muscles/homme/clair/arriere/adducteurs_intense.webp',
  './muscles/homme/clair/arriere/adducteurs_normal.webp',
  './muscles/homme/clair/arriere/adducteurs_un_peu.webp',
  './muscles/homme/clair/arriere/avant_bras_intense.webp',
  './muscles/homme/clair/arriere/avant_bras_normal.webp',
  './muscles/homme/clair/arriere/avant_bras_un_peu.webp',
  './muscles/homme/clair/arriere/deltoides_arriere_intense.webp',
  './muscles/homme/clair/arriere/deltoides_arriere_normal.webp',
  './muscles/homme/clair/arriere/deltoides_arriere_un_peu.webp',
  './muscles/homme/clair/arriere/fessiers_intense.webp',
  './muscles/homme/clair/arriere/fessiers_normal.webp',
  './muscles/homme/clair/arriere/fessiers_un_peu.webp',
  './muscles/homme/clair/arriere/grand_dorsal_intense.webp',
  './muscles/homme/clair/arriere/grand_dorsal_normal.webp',
  './muscles/homme/clair/arriere/grand_dorsal_un_peu.webp',
  './muscles/homme/clair/arriere/ischio_intense.webp',
  './muscles/homme/clair/arriere/ischio_normal.webp',
  './muscles/homme/clair/arriere/ischio_un_peu.webp',
  './muscles/homme/clair/arriere/lombaires_intense.webp',
  './muscles/homme/clair/arriere/lombaires_normal.webp',
  './muscles/homme/clair/arriere/lombaires_un_peu.webp',
  './muscles/homme/clair/arriere/mollets_intense.webp',
  './muscles/homme/clair/arriere/mollets_normal.webp',
  './muscles/homme/clair/arriere/mollets_un_peu.webp',
  './muscles/homme/clair/arriere/trapezes_intense.webp',
  './muscles/homme/clair/arriere/trapezes_normal.webp',
  './muscles/homme/clair/arriere/trapezes_un_peu.webp',
  './muscles/homme/clair/arriere/triceps_intense.webp',
  './muscles/homme/clair/arriere/triceps_normal.webp',
  './muscles/homme/clair/arriere/triceps_un_peu.webp',
  './muscles/homme/clair/arriere_base.webp',
  './muscles/homme/clair/avant/abdominaux_intense.webp',
  './muscles/homme/clair/avant/abdominaux_normal.webp',
  './muscles/homme/clair/avant/abdominaux_un_peu.webp',
  './muscles/homme/clair/avant/adducteurs_intense.webp',
  './muscles/homme/clair/avant/adducteurs_normal.webp',
  './muscles/homme/clair/avant/adducteurs_un_peu.webp',
  './muscles/homme/clair/avant/avant_bras_intense.webp',
  './muscles/homme/clair/avant/avant_bras_normal.webp',
  './muscles/homme/clair/avant/avant_bras_un_peu.webp',
  './muscles/homme/clair/avant/biceps_intense.webp',
  './muscles/homme/clair/avant/biceps_normal.webp',
  './muscles/homme/clair/avant/biceps_un_peu.webp',
  './muscles/homme/clair/avant/deltoides_avant_intense.webp',
  './muscles/homme/clair/avant/deltoides_avant_normal.webp',
  './muscles/homme/clair/avant/deltoides_avant_un_peu.webp',
  './muscles/homme/clair/avant/fessiers_intense.webp',
  './muscles/homme/clair/avant/fessiers_normal.webp',
  './muscles/homme/clair/avant/fessiers_un_peu.webp',
  './muscles/homme/clair/avant/mollets_intense.webp',
  './muscles/homme/clair/avant/mollets_normal.webp',
  './muscles/homme/clair/avant/mollets_un_peu.webp',
  './muscles/homme/clair/avant/pectoraux_intense.webp',
  './muscles/homme/clair/avant/pectoraux_normal.webp',
  './muscles/homme/clair/avant/pectoraux_un_peu.webp',
  './muscles/homme/clair/avant/quadriceps_intense.webp',
  './muscles/homme/clair/avant/quadriceps_normal.webp',
  './muscles/homme/clair/avant/quadriceps_un_peu.webp',
  './muscles/homme/clair/avant/trapezes_intense.webp',
  './muscles/homme/clair/avant/trapezes_normal.webp',
  './muscles/homme/clair/avant/trapezes_un_peu.webp',
  './muscles/homme/clair/avant_base.webp',
  './muscles/homme/sombre/arriere/adducteurs_intense.webp',
  './muscles/homme/sombre/arriere/adducteurs_normal.webp',
  './muscles/homme/sombre/arriere/adducteurs_un_peu.webp',
  './muscles/homme/sombre/arriere/avant_bras_intense.webp',
  './muscles/homme/sombre/arriere/avant_bras_normal.webp',
  './muscles/homme/sombre/arriere/avant_bras_un_peu.webp',
  './muscles/homme/sombre/arriere/deltoides_arriere_intense.webp',
  './muscles/homme/sombre/arriere/deltoides_arriere_normal.webp',
  './muscles/homme/sombre/arriere/deltoides_arriere_un_peu.webp',
  './muscles/homme/sombre/arriere/fessiers_intense.webp',
  './muscles/homme/sombre/arriere/fessiers_normal.webp',
  './muscles/homme/sombre/arriere/fessiers_un_peu.webp',
  './muscles/homme/sombre/arriere/grand_dorsal_intense.webp',
  './muscles/homme/sombre/arriere/grand_dorsal_normal.webp',
  './muscles/homme/sombre/arriere/grand_dorsal_un_peu.webp',
  './muscles/homme/sombre/arriere/ischio_intense.webp',
  './muscles/homme/sombre/arriere/ischio_normal.webp',
  './muscles/homme/sombre/arriere/ischio_un_peu.webp',
  './muscles/homme/sombre/arriere/lombaires_intense.webp',
  './muscles/homme/sombre/arriere/lombaires_normal.webp',
  './muscles/homme/sombre/arriere/lombaires_un_peu.webp',
  './muscles/homme/sombre/arriere/mollets_intense.webp',
  './muscles/homme/sombre/arriere/mollets_normal.webp',
  './muscles/homme/sombre/arriere/mollets_un_peu.webp',
  './muscles/homme/sombre/arriere/trapezes_intense.webp',
  './muscles/homme/sombre/arriere/trapezes_normal.webp',
  './muscles/homme/sombre/arriere/trapezes_un_peu.webp',
  './muscles/homme/sombre/arriere/triceps_intense.webp',
  './muscles/homme/sombre/arriere/triceps_normal.webp',
  './muscles/homme/sombre/arriere/triceps_un_peu.webp',
  './muscles/homme/sombre/arriere_base.webp',
  './muscles/homme/sombre/avant/abdominaux_intense.webp',
  './muscles/homme/sombre/avant/abdominaux_normal.webp',
  './muscles/homme/sombre/avant/abdominaux_un_peu.webp',
  './muscles/homme/sombre/avant/adducteurs_intense.webp',
  './muscles/homme/sombre/avant/adducteurs_normal.webp',
  './muscles/homme/sombre/avant/adducteurs_un_peu.webp',
  './muscles/homme/sombre/avant/avant_bras_intense.webp',
  './muscles/homme/sombre/avant/avant_bras_normal.webp',
  './muscles/homme/sombre/avant/avant_bras_un_peu.webp',
  './muscles/homme/sombre/avant/biceps_intense.webp',
  './muscles/homme/sombre/avant/biceps_normal.webp',
  './muscles/homme/sombre/avant/biceps_un_peu.webp',
  './muscles/homme/sombre/avant/deltoides_avant_intense.webp',
  './muscles/homme/sombre/avant/deltoides_avant_normal.webp',
  './muscles/homme/sombre/avant/deltoides_avant_un_peu.webp',
  './muscles/homme/sombre/avant/fessiers_intense.webp',
  './muscles/homme/sombre/avant/fessiers_normal.webp',
  './muscles/homme/sombre/avant/fessiers_un_peu.webp',
  './muscles/homme/sombre/avant/mollets_intense.webp',
  './muscles/homme/sombre/avant/mollets_normal.webp',
  './muscles/homme/sombre/avant/mollets_un_peu.webp',
  './muscles/homme/sombre/avant/pectoraux_intense.webp',
  './muscles/homme/sombre/avant/pectoraux_normal.webp',
  './muscles/homme/sombre/avant/pectoraux_un_peu.webp',
  './muscles/homme/sombre/avant/quadriceps_intense.webp',
  './muscles/homme/sombre/avant/quadriceps_normal.webp',
  './muscles/homme/sombre/avant/quadriceps_un_peu.webp',
  './muscles/homme/sombre/avant/trapezes_intense.webp',
  './muscles/homme/sombre/avant/trapezes_normal.webp',
  './muscles/homme/sombre/avant/trapezes_un_peu.webp',
  './muscles/homme/sombre/avant_base.webp'
];

// EMPREINTES (écrites par tools/empreintes.py à chaque release : ne pas modifier à la main)
const EMPREINTES = {"./":"f85366d19487","./index.html":"f85366d19487","./app.js":"6749b356282f","./js/theme.js":"ead82003d453","./js/chronos.js":"3811ba2c37d2","./js/chrono_tenu.js":"189c683112d5","./js/seance.js":"c5760fa5edb6","./js/seance_jour.js":"139513415472","./js/exercices_perso.js":"efc181905ddb","./js/quick_logic.js":"6b05a555c94c","./js/quick_pile.js":"0d39ef5f5b06","./js/quick_input.js":"51c710fd5bce","./js/historique.js":"28baf6e4edb4","./js/graphiques.js":"1ec5b275e5e4","./js/analyse.js":"19c652e59a54","./js/drive.js":"2e5107172a20","./js/sauvegarde.js":"ca6d858b86eb","./js/mises-a-jour.js":"34f737c54e21","./style.css":"d754dab4001b","./manifest.json":"1bb72850c87e","./nouveautes.json":"671dac37008a","./data.json":"0d69ce4d5064","./js/chart.umd.min.js":"74401d738dd3","./js/qrcode.js":"79ec86f82856","./js/security.js":"9ccdfa7f1f24","./js/demarrage.js":"1f322ef23ade","./js/evenements.js":"20cf3dbf5931","./js/zoom.js":"021e4c80dcf7","./js/catalogue.js":"37bcc4d50b68","./js/programmes.js":"fa78bf819d91","./js/bonhomme.js":"b047a0c6e2bf","./js/records.js":"57ee95c2b5a6","./js/partage.js":"df5d5089471a","./js/aide.js":"fbc2025942ed","./js/jsqr.min.js":"68a525385a7a","./js/fiches.js":"b57c3d07c3b5","./js/langue.js":"f8fe991b2c58","./js/textes_en.js":"87d554bc0d60","./js/fiches_en.js":"a97f36692cdb","./js/installation.js":"230d81f44010","./js/periode.js":"b34aed2fb5c8","./js/trophees.js":"9dfb1a17db14","./js/meta.js":"becea181e151","./js/muscles.js":"324e4e28d417","./js/carte.js":"37e9cffcbaa3","./js/annee.js":"676eb140189a","./js/glisser.js":"d04dc9d6d585","./js/demenagement.js":"a6ee7a3a13ff","./js/compteur.js":"6688eb39939e","./icons/demenagement-ancienne-android.webp":"8e8ba70f4605","./icons/demenagement-nouvelle-android.webp":"2f7f73104e7e","./icons/demenagement-ancienne-iphone.webp":"2fa51d197cfa","./icons/demenagement-nouvelle-iphone.webp":"768a03e227d4","./carte/barre.webp":"4307b00d8921","./carte/baleine.webp":"a279b2ef4d2e","./carte/elephant.webp":"ed71769d93d4","./carte/rhinoceros.webp":"7743b63ff32a","./carte/cheval.webp":"03fcecd78707","./carte/gorille.webp":"8ef3e586bced","./carte/chrono.webp":"41345ce8402b","./carte/casque_volume.webp":"3bbe2503aad3","./carte/regularite.webp":"c28bc1597aaf","./carte/halteres.webp":"a4a54e2fc77f","./carte/haltere_seul.webp":"deccd2c1baf5","./carte/machine.webp":"c6e07ece095c","./carte/poulie.webp":"84d1272f8c31","./carte/velo.webp":"8d5ae46d6a5e","./carte/ski.webp":"cc6dd6964c66","./carte/rameur.webp":"4d05c1a0db0b","./carte/stair.webp":"81870c51268c","./carte/tapis.webp":"b266dca7d49c","./carte/corde.webp":"1126c36bac28","./carte/elliptique.webp":"0d90923ea98e","./carte/traction.webp":"ba6960e188f2","./carte/dips.webp":"0e83ac755d29","./carte/bras.webp":"f676894abf76","./carte/kettle.webp":"4f366b539418","./carte/casque.png":"8ae1b57ae8db","./carte/lion.png":"8c3a1ee40bff","./carte/calendrier.png":"1dd345143c79","./carte/kettle.png":"2f1aec0bec54","./carte/logo.webp":"d8df68515728","./fonts/barlow-latin-900-normal.woff2":"6f5d995ccc4d","./fonts/barlow-condensed-latin-700-normal.woff2":"3787a5a41917","./fonts/barlow-condensed-latin-800-normal.woff2":"2515494e8cc2","./fonts/old-standard-tt-latin-700-normal.woff2":"c2f2e80290b4","./js/retours.js":"9e960553b3ae","./css/fonts.css":"337188cb69f7","./fonts/saira-semi-condensed-latin-600-normal.woff2":"2c55a397b6bf","./fonts/saira-semi-condensed-latin-700-normal.woff2":"0a9365135efb","./fonts/saira-semi-condensed-latin-400-normal.woff2":"03d1f8a4c3b2","./fonts/saira-semi-condensed-latin-500-normal.woff2":"3bd819578b96","./fonts/caveat-latin-600-normal.woff2":"d51e2283010e","./wallpapers/barre.jpg":"60f96f7529e9","./wallpapers/barre-mini.jpg":"b0adee86028e","./wallpapers/halteres.jpg":"501b7dae48e9","./wallpapers/halteres-mini.jpg":"ccb005d6dc05","./wallpapers/kettlebell.jpg":"d9ea8641f89d","./wallpapers/kettlebell-mini.jpg":"0939a3fcbe7e","./wallpapers/bienvenue.jpg":"bd2bfc49b5d5","./wallpapers/bienvenue-mini.jpg":"729ffa37703d","./wallpapers/intro-debut.jpg":"db058243839c","./wallpapers/ratelier.jpg":"53d25e3a6df9","./wallpapers/ratelier-mini.jpg":"9471284822e0","./wallpapers/squat.jpg":"1cc09bdbe2e7","./wallpapers/squat-mini.jpg":"ec9189e4d832","./wallpapers/poigne.jpg":"b2dd15d116b7","./wallpapers/poigne-mini.jpg":"42542eda819d","./wallpapers/disques.jpg":"3d02f2c49804","./wallpapers/disques-mini.jpg":"1a6be18367f1","./wallpapers/geometrie.jpg":"736d7ae41fbe","./wallpapers/geometrie-mini.jpg":"4457c609bd15","./wallpapers/salle.jpg":"e2c721ed99df","./wallpapers/salle-mini.jpg":"20914a614ebf","./wallpapers/cordes.jpg":"16c6c1928003","./wallpapers/cordes-mini.jpg":"27768931c6f6","./wallpapers/fente.jpg":"abd2b4912c6a","./wallpapers/fente-mini.jpg":"81e3308ae1e0","./wallpapers/rack.jpg":"81d6692ff240","./wallpapers/rack-mini.jpg":"5f3ab222d151","./wallpapers/slamball.jpg":"7fd38f1741a6","./wallpapers/slamball-mini.jpg":"05a3d28e4296","./wallpapers/frontsquat.jpg":"4a2e448d6846","./wallpapers/frontsquat-mini.jpg":"bbff2dac36f0","./wallpapers/minimal.jpg":"6c50658d6759","./wallpapers/minimal-mini.jpg":"c9281348d9e5","./wallpapers/saut.jpg":"c81e328c2f17","./wallpapers/saut-mini.jpg":"5ac9461aa5ef","./wallpapers/desert.jpg":"29ec2ebfacad","./wallpapers/desert-mini.jpg":"b962f69171ae","./wallpapers/kbrouge.jpg":"fa91eef18939","./wallpapers/kbrouge-mini.jpg":"0c776aebcbfa","./wallpapers/doree.jpg":"fe41047cd67d","./wallpapers/doree-mini.jpg":"c7129cadb702","./wallpapers/turquoise.jpg":"78147ee9539f","./wallpapers/turquoise-mini.jpg":"d028ae3cd58c","./wallpapers/encre.jpg":"e4114cef35c0","./wallpapers/encre-mini.jpg":"86f6e72a9e09","./wallpapers/cercle.jpg":"68d994bb418b","./wallpapers/cercle-mini.jpg":"9fbafb6efee6","./wallpapers/jaguar.jpg":"cd88f3343d58","./wallpapers/jaguar-mini.jpg":"76dd15d8199b","./wallpapers/louve.jpg":"02b53ceff946","./wallpapers/louve-mini.jpg":"7b66d00deec0","./wallpapers/brasier.jpg":"f7d9e5f0f3ae","./wallpapers/brasier-mini.jpg":"92090ddee131","./wallpapers/comete.jpg":"f8a166b30602","./wallpapers/comete-mini.jpg":"848af1b6333b","./wallpapers/curl.jpg":"0cb864e87cf0","./wallpapers/curl-mini.jpg":"54f421ca5e13","./wallpapers/magnesie.jpg":"558f6977010f","./wallpapers/magnesie-mini.jpg":"ff4a9241496b","./icons/icon-192.png":"7eab0ee978b8","./icons/icon-512.png":"26301c889d82","./icons/bienvenue.webp":"4392c7394e99","./icons/apple-touch-icon.png":"c0d90c075ea1","./icons/bmc-tasse.png":"bdcfd745fc24","./icons/bench_press.webp":"b65b7047e089","./icons/biceps_curl.webp":"e24ce29437d8","./icons/calf_raise.webp":"067fc6aa2ac9","./icons/deadlift.webp":"1d40b63cfe50","./icons/dips.webp":"6729ca0c0053","./icons/dumbbell_row.webp":"03bde1d0b4a2","./icons/incline_dumbbell_press.webp":"238b13a8548f","./icons/lat_pulldown.webp":"aaa4667040c7","./icons/lateral_raise.webp":"2782668d8d8d","./icons/leg_curl.webp":"de976ff2d257","./icons/leg_extension.webp":"0640063e4735","./icons/leg_press.webp":"8064e5d1f056","./icons/overhead_press.webp":"b81c770f33ce","./icons/pull_up.webp":"5c71de56aa24","./icons/reverse_fly.webp":"f51a98ef88f0","./icons/rower.webp":"34c1ced20c9b","./icons/seated_row.webp":"697db9e05812","./icons/triceps_extension.webp":"3847d3dbcb32","./icons/walking_lunge.webp":"3e5c40bde6ff","./icons/cable_curl.webp":"3e40f7ab5c1b","./icons/dumbbell_triceps_extension.webp":"5e4e767bd721","./icons/cable_crunch.webp":"e08f45ef8518","./icons/decline_bench.webp":"94229325819f","./icons/cable_fly.webp":"3c915abe1029","./icons/incline_curl.webp":"0e63bb6bcadd","./icons/russian_twist.webp":"31d286a5c8e0","./icons/treadmill.webp":"950277a364e8","./icons/side_plank.webp":"2470cc3c18ee","./icons/dumbbell_fly.webp":"6af6adcd00a5","./icons/incline_dumbbell_fly.webp":"5901705fdb63","./icons/weighted_push_ups.webp":"a352c935d099","./icons/bench_dips.webp":"f3db39313d6f","./icons/skull_crusher.webp":"e115bc2e2239","./icons/arnold_press.webp":"89760b7541f5","./icons/machine_shoulder_press.webp":"a277c75d6f01","./icons/upright_row.webp":"50af34737564","./icons/ez_bar_curl.webp":"06dcc2bb65f7","./icons/ab_wheel.webp":"dece74c99020","./icons/barbell_shrugs.webp":"463f4e3eac8e","./icons/pullover.webp":"aaadf81fcd9e","./icons/dumbbell_calf_raise.webp":"e63d46ac7d07","./icons/incline_bench.webp":"ffbbc65ea525","./icons/cable_row.webp":"900b43034262","./icons/face_pull.webp":"1d3c933b0ba1","./icons/dumbbell_shrugs.webp":"4072680db639","./icons/assisted_pull_up.webp":"eff6cb6a0fd7","./icons/neutral_grip_pull_up.webp":"7b509c846332","./icons/bent_over_dumbbell_row.webp":"aef97243d93b","./icons/straight_arm_pulldown.webp":"9b94a24c45d7","./icons/hanging_leg_raises.webp":"033635da9abc","./icons/burpees.webp":"6986a5cb0b22","./icons/ski_erg.webp":"478b5b27e0f7","./icons/elliptical.webp":"a54a8f382d15","./icons/stair_climber.webp":"2263f7d40c1b","./icons/barbell_row.webp":"2aa2ab7c747c","./icons/barbell_squat.webp":"352bfc3eabdd","./icons/bulgarian_split_squat.webp":"e49c3f24151d","./icons/cable_pullover.webp":"6eb37af864c5","./icons/concentration_curl.webp":"3cdad0e6edda","./icons/crunch.webp":"5f0f7449feb9","./icons/dumbbell_bench_press.webp":"cac187b52900","./icons/dumbbell_hip_thrust.webp":"e657d9754fbc","./icons/bosu_mountain_climbers.webp":"e2c2cb9918b6","./icons/battle_rope.webp":"41664a4937d4","./icons/v_up.webp":"2d8de00cd3f6","./icons/abs_fly.webp":"b1ea83cbfa86","./icons/floor_knee_drive.webp":"e7782d20ea7e","./icons/pallof_press.webp":"9ad2cbbc1e65","./icons/bosu_push_ups.webp":"d9953ed1516f","./icons/sled_row.webp":"c1583f23c9fe","./icons/band_face_pull.webp":"cb9d24db27a0","./icons/sled_pull.webp":"822239518921","./icons/sled_push.webp":"8601ff3a9f43","./icons/bosu_reverse_lunge.webp":"766806daa16d","./icons/bosu_squat.webp":"a454180e9461","./icons/ground_base_squat.webp":"7cbb8baeee35","./icons/cable_kickback.webp":"f24f12af54ed","./icons/monster_walk.webp":"e5fcfa225c45","./icons/band_squat.webp":"6a94df189e18","./icons/band_hip_thrust.webp":"2d2f65bff87b","./icons/hip_thrust_machine.webp":"ff9de701e51c","./icons/dumbbell_squat.webp":"5598bdbb0005","./icons/front_raises.webp":"fd55b1c11626","./icons/goblet_squat.webp":"13e4718d0507","./icons/hack_squat.webp":"f0d9241918be","./icons/hammer_curl.webp":"bbe5f05f6d76","./icons/hip_abduction.webp":"431b049442d4","./icons/hip_adduction.webp":"04a345b84074","./icons/hip_thrust.webp":"f87e7e5b94cf","./icons/jump_rope.webp":"698cbcb00acc","./icons/lunges.webp":"3dd74f3993d1","./icons/lying_leg_raises.webp":"94859ed27b48","./icons/mountain_climbers.webp":"d577a78524d4","./icons/plank.webp":"4c9d09fb48d6","./icons/push_ups.webp":"28e713d06bca","./icons/romanian_deadlift.webp":"554eea67085b","./icons/seated_calf_raise.webp":"2b0b4e2eff01","./icons/seated_dumbbell_press.webp":"118c353fa4c7","./icons/seated_leg_curl.webp":"7136e5b4f799","./icons/single_leg_extension.webp":"1af7d089c1f1","./icons/stationary_bike.webp":"0227d27fdea8","./icons/step_up.webp":"591a75de670e","./icons/stiff_leg_deadlift.webp":"a5d9d12e3f5a","./icons/triceps_kickback.webp":"864ff13a19eb","./muscles/femme/clair/arriere/adducteurs_intense.webp":"048d1fd86c93","./muscles/femme/clair/arriere/adducteurs_normal.webp":"31a7606f8260","./muscles/femme/clair/arriere/adducteurs_un_peu.webp":"721ae1c81737","./muscles/femme/clair/arriere/avant_bras_intense.webp":"84748a0bd4bd","./muscles/femme/clair/arriere/avant_bras_normal.webp":"1f55cc786ff3","./muscles/femme/clair/arriere/avant_bras_un_peu.webp":"61395137446c","./muscles/femme/clair/arriere/deltoides_arriere_intense.webp":"9672d284f561","./muscles/femme/clair/arriere/deltoides_arriere_normal.webp":"9aac5a8ebe10","./muscles/femme/clair/arriere/deltoides_arriere_un_peu.webp":"236a721ddb6e","./muscles/femme/clair/arriere/fessiers_intense.webp":"4e61c75811be","./muscles/femme/clair/arriere/fessiers_normal.webp":"47e6299b1c40","./muscles/femme/clair/arriere/fessiers_un_peu.webp":"6741746b6827","./muscles/femme/clair/arriere/grand_dorsal_intense.webp":"71b8997dfe4c","./muscles/femme/clair/arriere/grand_dorsal_normal.webp":"0ae75d7de098","./muscles/femme/clair/arriere/grand_dorsal_un_peu.webp":"961a1c78eaf7","./muscles/femme/clair/arriere/ischio_intense.webp":"3b455363183b","./muscles/femme/clair/arriere/ischio_normal.webp":"04563b366374","./muscles/femme/clair/arriere/ischio_un_peu.webp":"0668f708f6ee","./muscles/femme/clair/arriere/lombaires_intense.webp":"4150ae07f776","./muscles/femme/clair/arriere/lombaires_normal.webp":"586828b5222d","./muscles/femme/clair/arriere/lombaires_un_peu.webp":"98321a3fc2d6","./muscles/femme/clair/arriere/mollets_intense.webp":"add2ad67a1c3","./muscles/femme/clair/arriere/mollets_normal.webp":"d9fc8e9ed0f3","./muscles/femme/clair/arriere/mollets_un_peu.webp":"47d233f48abd","./muscles/femme/clair/arriere/trapezes_intense.webp":"bf32ef77efc2","./muscles/femme/clair/arriere/trapezes_normal.webp":"a79321805a86","./muscles/femme/clair/arriere/trapezes_un_peu.webp":"0568c15a0f47","./muscles/femme/clair/arriere/triceps_intense.webp":"ebd4a793edf7","./muscles/femme/clair/arriere/triceps_normal.webp":"6b2ac8699512","./muscles/femme/clair/arriere/triceps_un_peu.webp":"d48a85224ae9","./muscles/femme/clair/arriere_base.webp":"81cbffebda68","./muscles/femme/clair/avant/abdominaux_intense.webp":"e58b38f8264e","./muscles/femme/clair/avant/abdominaux_normal.webp":"1e0549373076","./muscles/femme/clair/avant/abdominaux_un_peu.webp":"e287203d2b53","./muscles/femme/clair/avant/adducteurs_intense.webp":"fd1bec84a9ea","./muscles/femme/clair/avant/adducteurs_normal.webp":"601d0ac697d2","./muscles/femme/clair/avant/adducteurs_un_peu.webp":"154c476de059","./muscles/femme/clair/avant/avant_bras_intense.webp":"cd7077203daf","./muscles/femme/clair/avant/avant_bras_normal.webp":"ad4f05aa56af","./muscles/femme/clair/avant/avant_bras_un_peu.webp":"d5a3c78ac028","./muscles/femme/clair/avant/biceps_intense.webp":"1679192be81d","./muscles/femme/clair/avant/biceps_normal.webp":"5200dfb06c1d","./muscles/femme/clair/avant/biceps_un_peu.webp":"6e5304ccf6e4","./muscles/femme/clair/avant/deltoides_avant_intense.webp":"056d863c4534","./muscles/femme/clair/avant/deltoides_avant_normal.webp":"aee443dfcc84","./muscles/femme/clair/avant/deltoides_avant_un_peu.webp":"17cb96967184","./muscles/femme/clair/avant/fessiers_intense.webp":"84958eedbe6c","./muscles/femme/clair/avant/fessiers_normal.webp":"b21660016883","./muscles/femme/clair/avant/fessiers_un_peu.webp":"5f0d43ffaacf","./muscles/femme/clair/avant/mollets_intense.webp":"60f1da4f5805","./muscles/femme/clair/avant/mollets_normal.webp":"2b1c980ab0c5","./muscles/femme/clair/avant/mollets_un_peu.webp":"6a79f05a9be4","./muscles/femme/clair/avant/pectoraux_intense.webp":"1decf93d18a0","./muscles/femme/clair/avant/pectoraux_normal.webp":"bedc348ed47b","./muscles/femme/clair/avant/pectoraux_un_peu.webp":"0f2e0481881a","./muscles/femme/clair/avant/quadriceps_intense.webp":"c1d91443c9c4","./muscles/femme/clair/avant/quadriceps_normal.webp":"9c5434abdd50","./muscles/femme/clair/avant/quadriceps_un_peu.webp":"86f3a059d221","./muscles/femme/clair/avant/trapezes_intense.webp":"eaef30d11694","./muscles/femme/clair/avant/trapezes_normal.webp":"b15176a6c43d","./muscles/femme/clair/avant/trapezes_un_peu.webp":"717fba2061cd","./muscles/femme/clair/avant_base.webp":"3121bc217d24","./muscles/femme/sombre/arriere/adducteurs_intense.webp":"2d7b11a13588","./muscles/femme/sombre/arriere/adducteurs_normal.webp":"ef5248e1b51b","./muscles/femme/sombre/arriere/adducteurs_un_peu.webp":"216fbde6ecc5","./muscles/femme/sombre/arriere/avant_bras_intense.webp":"fdaba080b319","./muscles/femme/sombre/arriere/avant_bras_normal.webp":"c469654774ef","./muscles/femme/sombre/arriere/avant_bras_un_peu.webp":"a0fc85e21409","./muscles/femme/sombre/arriere/deltoides_arriere_intense.webp":"93891880d91b","./muscles/femme/sombre/arriere/deltoides_arriere_normal.webp":"1aa68556ed8b","./muscles/femme/sombre/arriere/deltoides_arriere_un_peu.webp":"fe659281fa3d","./muscles/femme/sombre/arriere/fessiers_intense.webp":"f14d7dbda64a","./muscles/femme/sombre/arriere/fessiers_normal.webp":"1bf0e3a563cc","./muscles/femme/sombre/arriere/fessiers_un_peu.webp":"70ed6292f5a8","./muscles/femme/sombre/arriere/grand_dorsal_intense.webp":"9f4f2417587b","./muscles/femme/sombre/arriere/grand_dorsal_normal.webp":"ecece46f4d4a","./muscles/femme/sombre/arriere/grand_dorsal_un_peu.webp":"bd3e2974d18c","./muscles/femme/sombre/arriere/ischio_intense.webp":"42341024ba5a","./muscles/femme/sombre/arriere/ischio_normal.webp":"dc1a9559f6c2","./muscles/femme/sombre/arriere/ischio_un_peu.webp":"ea80978fcc58","./muscles/femme/sombre/arriere/lombaires_intense.webp":"6d119125877f","./muscles/femme/sombre/arriere/lombaires_normal.webp":"35e486b4694d","./muscles/femme/sombre/arriere/lombaires_un_peu.webp":"71bec20edf63","./muscles/femme/sombre/arriere/mollets_intense.webp":"a82855d77d97","./muscles/femme/sombre/arriere/mollets_normal.webp":"3db65bf9a904","./muscles/femme/sombre/arriere/mollets_un_peu.webp":"a0dc3b6b5c4c","./muscles/femme/sombre/arriere/trapezes_intense.webp":"72f608fbb561","./muscles/femme/sombre/arriere/trapezes_normal.webp":"5ade8908382f","./muscles/femme/sombre/arriere/trapezes_un_peu.webp":"0207e8dc4089","./muscles/femme/sombre/arriere/triceps_intense.webp":"6d4e1696b3f4","./muscles/femme/sombre/arriere/triceps_normal.webp":"869d0f693c07","./muscles/femme/sombre/arriere/triceps_un_peu.webp":"6e14a7f67338","./muscles/femme/sombre/arriere_base.webp":"61f783977eb2","./muscles/femme/sombre/avant/abdominaux_intense.webp":"0be3a297f2aa","./muscles/femme/sombre/avant/abdominaux_normal.webp":"3c67c63f98a1","./muscles/femme/sombre/avant/abdominaux_un_peu.webp":"86db34ce102b","./muscles/femme/sombre/avant/adducteurs_intense.webp":"190bee500e4e","./muscles/femme/sombre/avant/adducteurs_normal.webp":"c014f66b773c","./muscles/femme/sombre/avant/adducteurs_un_peu.webp":"48f3eaa31d50","./muscles/femme/sombre/avant/avant_bras_intense.webp":"e5de47ee4828","./muscles/femme/sombre/avant/avant_bras_normal.webp":"9dee03914aea","./muscles/femme/sombre/avant/avant_bras_un_peu.webp":"fac0d7dc856b","./muscles/femme/sombre/avant/biceps_intense.webp":"cb5c4662057e","./muscles/femme/sombre/avant/biceps_normal.webp":"81b49a60f24c","./muscles/femme/sombre/avant/biceps_un_peu.webp":"a86d230ad727","./muscles/femme/sombre/avant/deltoides_avant_intense.webp":"fdf712d14f54","./muscles/femme/sombre/avant/deltoides_avant_normal.webp":"8dc0b33b083d","./muscles/femme/sombre/avant/deltoides_avant_un_peu.webp":"7a1d12410876","./muscles/femme/sombre/avant/fessiers_intense.webp":"9a4f6f0081d7","./muscles/femme/sombre/avant/fessiers_normal.webp":"01eeef43beae","./muscles/femme/sombre/avant/fessiers_un_peu.webp":"e6c5a9343d04","./muscles/femme/sombre/avant/mollets_intense.webp":"e8d74c94ccde","./muscles/femme/sombre/avant/mollets_normal.webp":"d95148933014","./muscles/femme/sombre/avant/mollets_un_peu.webp":"5d4adfd3803f","./muscles/femme/sombre/avant/pectoraux_intense.webp":"cd185de59539","./muscles/femme/sombre/avant/pectoraux_normal.webp":"1bff4f5ddeb7","./muscles/femme/sombre/avant/pectoraux_un_peu.webp":"8c3ef49eb13d","./muscles/femme/sombre/avant/quadriceps_intense.webp":"eef9b67550b0","./muscles/femme/sombre/avant/quadriceps_normal.webp":"d0f97dda77b9","./muscles/femme/sombre/avant/quadriceps_un_peu.webp":"32d259aee171","./muscles/femme/sombre/avant/trapezes_intense.webp":"1b537ab6b447","./muscles/femme/sombre/avant/trapezes_normal.webp":"45c805398a6e","./muscles/femme/sombre/avant/trapezes_un_peu.webp":"76e6203718c2","./muscles/femme/sombre/avant_base.webp":"b09e6c8177f8","./muscles/homme/clair/arriere/adducteurs_intense.webp":"4b103402790d","./muscles/homme/clair/arriere/adducteurs_normal.webp":"2126798a7886","./muscles/homme/clair/arriere/adducteurs_un_peu.webp":"07fb3d4f84a3","./muscles/homme/clair/arriere/avant_bras_intense.webp":"7ebdf586c45f","./muscles/homme/clair/arriere/avant_bras_normal.webp":"7574b6ca7392","./muscles/homme/clair/arriere/avant_bras_un_peu.webp":"4f493ffb3cb8","./muscles/homme/clair/arriere/deltoides_arriere_intense.webp":"7c9663a049ea","./muscles/homme/clair/arriere/deltoides_arriere_normal.webp":"2bb8e45e6f34","./muscles/homme/clair/arriere/deltoides_arriere_un_peu.webp":"437beef62552","./muscles/homme/clair/arriere/fessiers_intense.webp":"1be2a92161f3","./muscles/homme/clair/arriere/fessiers_normal.webp":"782d7d0d45c5","./muscles/homme/clair/arriere/fessiers_un_peu.webp":"00f14f8d4870","./muscles/homme/clair/arriere/grand_dorsal_intense.webp":"4682e84054fc","./muscles/homme/clair/arriere/grand_dorsal_normal.webp":"03d8b1956abe","./muscles/homme/clair/arriere/grand_dorsal_un_peu.webp":"1a6f2bda0324","./muscles/homme/clair/arriere/ischio_intense.webp":"535408c5d573","./muscles/homme/clair/arriere/ischio_normal.webp":"07762576516a","./muscles/homme/clair/arriere/ischio_un_peu.webp":"8409c83ee016","./muscles/homme/clair/arriere/lombaires_intense.webp":"77bdab183429","./muscles/homme/clair/arriere/lombaires_normal.webp":"c47669e40c18","./muscles/homme/clair/arriere/lombaires_un_peu.webp":"42288d9daaec","./muscles/homme/clair/arriere/mollets_intense.webp":"4aa1d4aadead","./muscles/homme/clair/arriere/mollets_normal.webp":"50a5ba529f65","./muscles/homme/clair/arriere/mollets_un_peu.webp":"200c5a2a97c2","./muscles/homme/clair/arriere/trapezes_intense.webp":"4fd183fe7fb5","./muscles/homme/clair/arriere/trapezes_normal.webp":"8ab267f5497a","./muscles/homme/clair/arriere/trapezes_un_peu.webp":"22c8d32c579e","./muscles/homme/clair/arriere/triceps_intense.webp":"1d2081317849","./muscles/homme/clair/arriere/triceps_normal.webp":"c2d0d44f9b1d","./muscles/homme/clair/arriere/triceps_un_peu.webp":"c1fdcd9cc9b3","./muscles/homme/clair/arriere_base.webp":"6eaf55e73e37","./muscles/homme/clair/avant/abdominaux_intense.webp":"e5be7ff244f1","./muscles/homme/clair/avant/abdominaux_normal.webp":"28926485fe1b","./muscles/homme/clair/avant/abdominaux_un_peu.webp":"a38bccae7c6a","./muscles/homme/clair/avant/adducteurs_intense.webp":"d80d1d963820","./muscles/homme/clair/avant/adducteurs_normal.webp":"1551821609a7","./muscles/homme/clair/avant/adducteurs_un_peu.webp":"fce4a2265a05","./muscles/homme/clair/avant/avant_bras_intense.webp":"17a7f46867b2","./muscles/homme/clair/avant/avant_bras_normal.webp":"fc2f4b8db30d","./muscles/homme/clair/avant/avant_bras_un_peu.webp":"f10135f44a1e","./muscles/homme/clair/avant/biceps_intense.webp":"ef552a47a0da","./muscles/homme/clair/avant/biceps_normal.webp":"87c59d8b6247","./muscles/homme/clair/avant/biceps_un_peu.webp":"6b7b1b54c02d","./muscles/homme/clair/avant/deltoides_avant_intense.webp":"17a5ffa8388e","./muscles/homme/clair/avant/deltoides_avant_normal.webp":"5b74212ae7db","./muscles/homme/clair/avant/deltoides_avant_un_peu.webp":"666abd62c1a3","./muscles/homme/clair/avant/fessiers_intense.webp":"f38bd6f488ec","./muscles/homme/clair/avant/fessiers_normal.webp":"d95476a1db40","./muscles/homme/clair/avant/fessiers_un_peu.webp":"16157204581a","./muscles/homme/clair/avant/mollets_intense.webp":"fa5ab97fee41","./muscles/homme/clair/avant/mollets_normal.webp":"08ac5c75aab2","./muscles/homme/clair/avant/mollets_un_peu.webp":"66702d065084","./muscles/homme/clair/avant/pectoraux_intense.webp":"520cbcd8230c","./muscles/homme/clair/avant/pectoraux_normal.webp":"0c21730a60f3","./muscles/homme/clair/avant/pectoraux_un_peu.webp":"9f432747bc4f","./muscles/homme/clair/avant/quadriceps_intense.webp":"0dbe42298031","./muscles/homme/clair/avant/quadriceps_normal.webp":"38b430a40d5a","./muscles/homme/clair/avant/quadriceps_un_peu.webp":"bef0766b6e91","./muscles/homme/clair/avant/trapezes_intense.webp":"c0da9f7490a2","./muscles/homme/clair/avant/trapezes_normal.webp":"97111b27fabf","./muscles/homme/clair/avant/trapezes_un_peu.webp":"70f9ffed9af8","./muscles/homme/clair/avant_base.webp":"dd98052c8636","./muscles/homme/sombre/arriere/adducteurs_intense.webp":"903bf281ec9d","./muscles/homme/sombre/arriere/adducteurs_normal.webp":"56f40859397a","./muscles/homme/sombre/arriere/adducteurs_un_peu.webp":"96bf45e50aea","./muscles/homme/sombre/arriere/avant_bras_intense.webp":"8c2c71dbed07","./muscles/homme/sombre/arriere/avant_bras_normal.webp":"3d9530491a9e","./muscles/homme/sombre/arriere/avant_bras_un_peu.webp":"c342bd2536e4","./muscles/homme/sombre/arriere/deltoides_arriere_intense.webp":"51c9b90facc2","./muscles/homme/sombre/arriere/deltoides_arriere_normal.webp":"c71cd521ca7d","./muscles/homme/sombre/arriere/deltoides_arriere_un_peu.webp":"d2b515acb7a5","./muscles/homme/sombre/arriere/fessiers_intense.webp":"e05c362ed2eb","./muscles/homme/sombre/arriere/fessiers_normal.webp":"46b54b3f3544","./muscles/homme/sombre/arriere/fessiers_un_peu.webp":"e302bab5eea1","./muscles/homme/sombre/arriere/grand_dorsal_intense.webp":"8b18d5576d8a","./muscles/homme/sombre/arriere/grand_dorsal_normal.webp":"4476854f21bc","./muscles/homme/sombre/arriere/grand_dorsal_un_peu.webp":"fd01fd7678ca","./muscles/homme/sombre/arriere/ischio_intense.webp":"a34f1f124db6","./muscles/homme/sombre/arriere/ischio_normal.webp":"e5952cd2e4b3","./muscles/homme/sombre/arriere/ischio_un_peu.webp":"3b8b519fa352","./muscles/homme/sombre/arriere/lombaires_intense.webp":"649037d3de65","./muscles/homme/sombre/arriere/lombaires_normal.webp":"e9cfc91fbe55","./muscles/homme/sombre/arriere/lombaires_un_peu.webp":"cc4df032ba60","./muscles/homme/sombre/arriere/mollets_intense.webp":"c69affce746c","./muscles/homme/sombre/arriere/mollets_normal.webp":"f7745aa5e982","./muscles/homme/sombre/arriere/mollets_un_peu.webp":"016e6ccd19cb","./muscles/homme/sombre/arriere/trapezes_intense.webp":"4a5e3fa9fd58","./muscles/homme/sombre/arriere/trapezes_normal.webp":"4f978e9ad43e","./muscles/homme/sombre/arriere/trapezes_un_peu.webp":"640cd1f80fc8","./muscles/homme/sombre/arriere/triceps_intense.webp":"e21ad9ec266b","./muscles/homme/sombre/arriere/triceps_normal.webp":"4e8b80c21683","./muscles/homme/sombre/arriere/triceps_un_peu.webp":"004a61536c70","./muscles/homme/sombre/arriere_base.webp":"95b466493f2c","./muscles/homme/sombre/avant/abdominaux_intense.webp":"d961a5bd0ff9","./muscles/homme/sombre/avant/abdominaux_normal.webp":"93bbade53b12","./muscles/homme/sombre/avant/abdominaux_un_peu.webp":"274475533bc0","./muscles/homme/sombre/avant/adducteurs_intense.webp":"0d9ca29fbf4f","./muscles/homme/sombre/avant/adducteurs_normal.webp":"96c587d5a5be","./muscles/homme/sombre/avant/adducteurs_un_peu.webp":"fa8831516aa2","./muscles/homme/sombre/avant/avant_bras_intense.webp":"b8cfaed538c4","./muscles/homme/sombre/avant/avant_bras_normal.webp":"1f43b58e3259","./muscles/homme/sombre/avant/avant_bras_un_peu.webp":"9e8a37e9a2b6","./muscles/homme/sombre/avant/biceps_intense.webp":"90e74ae8d844","./muscles/homme/sombre/avant/biceps_normal.webp":"09ffddff4f9c","./muscles/homme/sombre/avant/biceps_un_peu.webp":"d9881607e813","./muscles/homme/sombre/avant/deltoides_avant_intense.webp":"fa6eba734818","./muscles/homme/sombre/avant/deltoides_avant_normal.webp":"d1a09b4ce7bc","./muscles/homme/sombre/avant/deltoides_avant_un_peu.webp":"0009340c2cc1","./muscles/homme/sombre/avant/fessiers_intense.webp":"79c7fc63fa43","./muscles/homme/sombre/avant/fessiers_normal.webp":"7269ab7674c5","./muscles/homme/sombre/avant/fessiers_un_peu.webp":"b19226353a77","./muscles/homme/sombre/avant/mollets_intense.webp":"74d8725abbdf","./muscles/homme/sombre/avant/mollets_normal.webp":"2b2255bc1304","./muscles/homme/sombre/avant/mollets_un_peu.webp":"6c326654d057","./muscles/homme/sombre/avant/pectoraux_intense.webp":"a5ec240e6462","./muscles/homme/sombre/avant/pectoraux_normal.webp":"719de22721cc","./muscles/homme/sombre/avant/pectoraux_un_peu.webp":"22bfc072c811","./muscles/homme/sombre/avant/quadriceps_intense.webp":"8c90012d68af","./muscles/homme/sombre/avant/quadriceps_normal.webp":"dd3da95d12af","./muscles/homme/sombre/avant/quadriceps_un_peu.webp":"4fc3a77d7960","./muscles/homme/sombre/avant/trapezes_intense.webp":"b4ea7c467f69","./muscles/homme/sombre/avant/trapezes_normal.webp":"9bfc32257035","./muscles/homme/sombre/avant/trapezes_un_peu.webp":"7dcb087321d7","./muscles/homme/sombre/avant_base.webp":"327c8b343b2e"};
// FIN DES EMPREINTES

// 1.8.102 (co-auteur : Claude) : téléchargements plus courts.
// - Mise à jour : un fichier dont l'empreinte n'a pas changé est repris de l'ancien cache, sans réseau ;
//   seuls les fichiers nouveaux ou modifiés sont téléchargés.
// - Première installation : seul l'essentiel (code, styles, polices, fond « Bienvenue ») est attendu ;
//   icônes d'exercices et autres fonds se téléchargent ensuite en arrière-plan (pendant le film d'accueil),
//   à la demande de la page (message COMPLETER_CACHE, renvoyé à chaque lancement jusqu'à ce que tout y soit).
const LISTE = './__empreintes__.json';
const estEssentiel = (url) => !/^\.\/(muscles\/|icons\/(?!icon-192|apple-touch|bmc-tasse|bienvenue|demenagement)|wallpapers\/(?!bienvenue|intro-debut))/.test(url);
const EN_PARALLELE = 4; // pour ne pas gêner le film d'accueil, lu en même temps

async function telecharger(cache, urls, tolerant) {
  const file = urls.slice();
  const travail = async () => {
    while (file.length) {
      const url = file.shift();
      try {
        const r = await fetch(new Request(url, { cache: 'no-cache' }));
        if (!r.ok || !reponseValide(url, r)) throw new Error(url + ' : ' + r.status);
        await cache.put(url, r);
      } catch (e) { if (!tolerant) throw e; }
    }
  };
  await Promise.all(Array.from({ length: EN_PARALLELE }, travail));
}

// Caches des versions précédentes de ce dossier, avec leurs empreintes (avant la 1.8.102 : aucune)
async function anciensCaches() {
  const noms = (await caches.keys()).filter((k) => k !== CACHE_NAME && k.startsWith(CACHE_PREFIX));
  const res = [];
  for (const nom of noms) {
    try {
      const c = await caches.open(nom);
      const l = await c.match(LISTE);
      if (l) res.push({ c, emp: await l.json() });
    } catch (e) {}
  }
  return res;
}

// 1.8.222 (co-auteur : Claude) : une feuille de style gardée sans le type text/css est refusée par le navigateur
// (app affichée sans aucun style sur son téléphone le 13 déc.) : on ne la reprend pas, on ne la sert pas, on la retélécharge.
const estCss = (url) => /\.css(\?|$)/.test(url);
const reponseValide = (url, r) => !!r && (!estCss(url) || /text\/css/i.test(r.headers.get('Content-Type') || ''));

// 1.8.223 : fichiers abîmés gardés en cache depuis la 1.8.220 / 1.8.221 sur son téléphone (styles, puis Progression
// vide) : la 1.8.223 ne reprenait rien des anciens caches ; reprise rétablie en 1.8.224.
const REPRISE_PERMISE = true;
async function reprendre(cache, url, anciens) {
  if (!REPRISE_PERMISE) return false;
  for (const { c, emp } of anciens) {
    if (!emp[url] || emp[url] !== EMPREINTES[url]) continue;
    const r = await c.match(url);
    if (r && !estCss(url) && reponseValide(url, r)) { await cache.put(url, r); return true; }   // styles : toujours retéléchargés
  }
  return false;
}

async function installer() {
  const cache = await caches.open(CACHE_NAME);
  const anciens = await anciensCaches();
  const manquants = [];
  for (const url of ASSETS) {
    if (reponseValide(url, await cache.match(url))) continue;
    if (EMPREINTES[url] && await reprendre(cache, url, anciens)) continue;
    if (estEssentiel(url)) manquants.push(url);
  }
  await telecharger(cache, manquants, false); // un essentiel qui manque fait échouer l'installation, comme avant
  await cache.put(LISTE, new Response(JSON.stringify(EMPREINTES), { headers: { 'Content-Type': 'application/json' } }));
}

let completion = null;
function completerCache() {
  if (!completion) {
    completion = (async () => {
      const cache = await caches.open(CACHE_NAME);
      const manquants = [];
      for (const url of ASSETS) if (!(await cache.match(url))) manquants.push(url);
      await telecharger(cache, manquants, true);
    })().catch(() => {}).finally(() => { completion = null; });
  }
  return completion;
}

// 1.8.125 (co-auteur : Claude) : une nouvelle version attend l'accord de l'usager.
// Ce service worker s'active tout de suite, mais continue de servir les fichiers de la version ACCEPTÉE
// (son cache est gardé) tant que l'usager n'a pas touché « Installer maintenant » dans la fenêtre
// « Nouvelle version » (message ACCEPTER) ; « Plus tard » garde l'ancienne version, même après une fermeture.
// Le nom du cache accepté est rangé dans le cache « etat ». Sans ce nom (installation neuve, ou téléphone
// qui vient d'une version d'avant la 1.8.125, dont le code ne sait pas afficher la fenêtre), la nouvelle
// version est acceptée d'office ; dans ce dernier cas, « depuis » garde l'ancienne version pour que la page
// montre ensuite ce qui a changé (fenêtre « Nouvelle version installée »).
const ETAT_CACHE = CACHE_PREFIX + 'etat';
const ACCEPTEE = './__acceptee__';
const versionDuCache = (nom) => (nom && nom.startsWith(CACHE_PREFIX) ? nom.slice(CACHE_PREFIX.length) : null);
let acceptee = null;   // nom du cache servi
let depuis = null;     // version d'avant une acceptation d'office (à montrer une fois)

async function lireEtat() {
  try {
    const r = await (await caches.open(ETAT_CACHE)).match(ACCEPTEE);
    return r ? await r.json() : null;
  } catch (e) { return null; }
}
async function ecrireEtat(e) {
  const c = await caches.open(ETAT_CACHE);
  await c.put(ACCEPTEE, new Response(JSON.stringify(e), { headers: { 'Content-Type': 'application/json' } }));
}
async function cacheServi() {
  if (!acceptee) { const e = await lireEtat(); acceptee = (e && e.cache) || CACHE_NAME; depuis = (e && e.depuis) || null; }
  if (acceptee !== CACHE_NAME && !(await caches.has(acceptee))) acceptee = CACHE_NAME;
  return acceptee;
}
// Supprime les caches de ce dossier qui ne servent plus (ni la version acceptée, ni la nouvelle, ni l'état)
// (jamais le cache d'une version plus récente, peut-être en cours d'installation)
const plusRecenteQue = (v, w) => { const a = String(v).split('.').map(Number), b = String(w).split('.').map(Number); for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return false; };
async function nettoyer() {
  const garder = new Set([CACHE_NAME, acceptee, ETAT_CACHE]);
  const keys = await caches.keys();
  await Promise.all(keys.filter((k) => !garder.has(k) && (k.startsWith(CACHE_PREFIX) || isLegacyCache(k))
    && !(/^\d+\.\d+\.\d+$/.test(versionDuCache(k) || '') && plusRecenteQue(versionDuCache(k), APP_VERSION))).map((k) => caches.delete(k)));
}
async function accepter() {
  acceptee = CACHE_NAME;
  await ecrireEtat({ cache: CACHE_NAME, depuis });
  await nettoyer();
}

self.addEventListener('install', (event) => {
  event.waitUntil(installer().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const e = await lireEtat();
    const keys = await caches.keys();
    // 1.8.222–1.8.223 : les 1.8.220 à 1.8.222 ont gardé des fichiers abîmés sur son téléphone : remplacées d'office, sans attendre l'accord
    const aRemplacer = e && /:1\.8\.22[012]$/.test(e.cache || '');
    if (e && e.cache && e.cache !== CACHE_NAME && keys.includes(e.cache) && !aRemplacer) {
      acceptee = e.cache; depuis = e.depuis || null;          // l'ancienne version reste servie
    } else {
      // Acceptée d'office : on note la version d'avant (cache le plus récent de ce dossier) pour la page
      const num = (v) => v.split('.').map(Number);
      const plusRecente = (x, y) => { const a = num(x), b = num(y); for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0) ? x : y; return x; };
      const avant = e ? null : keys.filter((k) => k !== CACHE_NAME && k !== ETAT_CACHE && k.startsWith(CACHE_PREFIX))
        .map(versionDuCache).filter((v) => /^\d+\.\d+\.\d+$/.test(v)).reduce((m, v) => (m ? plusRecente(m, v) : v), null);
      acceptee = CACHE_NAME; depuis = avant || (e && e.cache === CACHE_NAME ? e.depuis || null : null);
      await ecrireEtat({ cache: CACHE_NAME, depuis });
    }
    await nettoyer();
    await self.clients.claim();
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach((c) => c.postMessage({ type: 'SW_ACTIVATED', version: APP_VERSION }));
    completerCache(); // sans attendre : la page relance la demande au prochain lancement si besoin
  })());
});

// Lit les nouveautés de la nouvelle version (son propre cache, même si l'ancienne est encore servie)
async function nouveautes() {
  try { const r = await (await caches.open(CACHE_NAME)).match('./nouveautes.json'); return r ? await r.json() : {}; } catch (e) { return {}; }
}

self.addEventListener('message', (event) => {
  const d = event.data || {};
  const repondre = (m) => { if (event.ports && event.ports[0]) event.ports[0].postMessage(m); };
  if (d.type === 'COMPLETER_CACHE') event.waitUntil(completerCache());
  // État des versions : celle de ce service worker, celle servie, la version d'avant une acceptation d'office
  if (d.type === 'ETAT_MAJ') event.waitUntil((async () => {
    await cacheServi();
    repondre({ type: 'ETAT_MAJ', version: APP_VERSION, servie: versionDuCache(acceptee), depuis, nouveautes: await nouveautes() });
  })());
  if (d.type === 'ACCEPTER') event.waitUntil(accepter().then(() => repondre({ type: 'ACCEPTEE', version: APP_VERSION })));
  // La page a montré « Nouvelle version installée » : on oublie la version d'avant
  if (d.type === 'DEPUIS_VU') event.waitUntil((async () => {
    await cacheServi(); depuis = null;
    if (acceptee === CACHE_NAME) await ecrireEtat({ cache: CACHE_NAME, depuis: null });
    repondre({ type: 'OK' });
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  try {
    const u = new URL(event.request.url);
    if (u.origin !== self.location.origin) return;
    // la version de test (dossier dev/) a son propre service worker : la production ne s'en mêle pas
    if (u.pathname.startsWith(SCOPE_PATH + 'dev/')) return;
    // 1.8.72 : le film d'accueil (lu une seule fois, par plages d'octets) passe par le réseau, hors cache : Safari refuse une vidéo servie en entier depuis le cache
    if (u.pathname.endsWith('.mp4')) return;
  } catch (e) { return; }
  event.respondWith(
    cacheServi().then((nom) => caches.open(nom)).then((cache) =>
      cache.match(event.request).then((cached) => {
        if (cached && reponseValide(event.request.url, cached)) return cached;
        return fetch(event.request).then((response) => {
          if (response.ok && reponseValide(event.request.url, response)) {
            cache.put(event.request, response.clone());
          }
          return response;
        }).catch(() => cached);
      })
    )
  );
});
