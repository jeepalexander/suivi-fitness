"""Lance les tests (code de sortie 0 = tout est bon).

  python3 tests/run_tests.py                  tous les tests
  python3 tests/run_tests.py seance           seulement un groupe (plusieurs possibles : seance programmes)
  python3 tests/run_tests.py test_rameur.py   un ou plusieurs fichiers précis
  python3 tests/run_tests.py -j 3 seance      3 tests en parallèle (par défaut : 2)
  python3 tests/run_tests.py --liste          affiche les groupes
  python3 tests/run_tests.py --auto           les tests concernés par les modifications (voir selection.py)
  python3 tests/run_tests.py --auto --quoi    affiche seulement ce choix et sa raison
  python3 tests/run_tests.py --auto HEAD~1    choix d'après les modifications depuis une autre référence git

1.7.45 (co-auteur : Claude) : groupes par onglet et exécution en parallèle, pour ne lancer que les tests
concernés par une modification. Chaque test démarre son propre serveur sur un port libre : ils peuvent
tourner en même temps.
"""
import subprocess, sys, time, os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
TESTS = ['test_csp.py', 'test_ouverture_animee.py', 'test_bilan_annee.py', 'test_carte_progression.py', 'test_drive_espace.py', 'test_format_donnees.py', 'test_seance_jour.py', 'test_compteur.py', 'test_zoom.py', 'test_donnees_sures.py', 'test_langue.py', 'test_exercices_perso.py', 'test_pause_cardio_perso.py', 'test_contenu_externe.py', 'test_stockage_securise.py', 'test_sauvegarde_rappel.py', 'test_muscles.py', 'test_validation.py', 'test_rameur.py', 'test_chrono_cardio.py', 'test_drive_reset.py', 'test_supprimer_seance.py', 'test_annuler_seance.py', 'test_brouillon.py', 'test_poids_brouillon.py', 'test_chrono.py', 'test_pause_bandeau.py', 'test_derniere_serie.py', 'test_mise_a_jour.py', 'test_telechargements.py', 'test_reglages.py', 'test_drive_compte.py', 'test_drive_sauvegarde.py', 'test_drive_versions.py', 'test_drive_installee.py', 'test_drive_android.py', 'test_drive_reconnexion.py', 'test_programmes.py', 'test_editeur_deplacer.py', 'test_fond_ecran.py', 'test_invitation.py', 'test_accueil.py', 'test_fin_seance.py', 'test_editeur_incomplet.py', 'test_fenetres.py', 'test_pause_actif.py', 'test_activer_seance.py', 'test_mise_en_page.py', 'test_poly_1rm.py', 'test_noms_seance.py', 'test_barres_programme.py', 'test_periode.py', 'test_fleches_exercice.py', 'test_poids_du_corps.py', 'test_titre_seance.py', 'test_pastille_1x.py', 'test_contraste.py', 'test_presentation.py', 'test_partage.py', 'test_choix_espace.py', 'test_premier_lancement.py', 'test_doublons.py', 'test_sauvegarde_fichier.py', 'test_prod_test.py', 'test_nouvelle_adresse.py', 'test_demenagement.py', 'test_trophees.py', 'test_meta.py', 'test_filtres.py', 'test_ecart_memoire.py', 'test_marges_doublees.py', 'test_alignement_titres.py', 'test_exercice_retire.py', 'test_fiches.py', 'test_stockage_persistant.py', 'test_scanner_jsqr.py', 'test_recu_seance.py', 'test_fond_defaut.py', 'test_soutien.py', 'test_credits.py', 'test_progression_seance.py', 'test_toucher_points.py', 'test_sauvegarde_historique.py', 'test_couleurs_inversees.py', 'test_aide.py', 'test_modifier_pause.py', 'test_plein_ecran.py', 'test_agrandissement.py', 'test_decoupage.py', 'test_saisie_logique.py', 'test_saisie_rapide.py', 'test_entree_clavier.py', 'test_navigation.py', 'test_glisser.py', 'test_bonhomme.py', 'test_ecran_allume.py', 'test_rappel_montre.py', 'test_installation.py', 'test_retours.py', 'test_theme_defaut.py', 'test_ouverture.py', 'test_ecrans.py', 'test_accessibilite.py']

# Un test peut appartenir à plusieurs groupes.
GROUPES = {
    'seance': ['test_fiches.py', 'test_seance_jour.py', 'test_alignement_titres.py', 'test_ouverture_animee.py', 'test_validation.py', 'test_rameur.py', 'test_chrono_cardio.py', 'test_annuler_seance.py', 'test_brouillon.py', 'test_poids_brouillon.py',
               'test_chrono.py', 'test_pause_bandeau.py', 'test_derniere_serie.py', 'test_fin_seance.py', 'test_titre_seance.py', 'test_poids_du_corps.py', 'test_doublons.py', 'test_saisie_logique.py', 'test_saisie_rapide.py', 'test_entree_clavier.py'],
    'programmes': ['test_ouverture.py', 'test_exercices_perso.py', 'test_pause_cardio_perso.py', 'test_contenu_externe.py', 'test_aide.py', 'test_premier_lancement.py', 'test_exercice_retire.py', 'test_ecart_memoire.py', 'test_marges_doublees.py', 'test_partage.py', 'test_scanner_jsqr.py', 'test_recu_seance.py', 'test_programmes.py', 'test_editeur_deplacer.py', 'test_editeur_incomplet.py', 'test_pause_actif.py', 'test_activer_seance.py',
                   'test_accueil.py', 'test_pastille_1x.py', 'test_doublons.py', 'test_navigation.py', 'test_glisser.py', 'test_bonhomme.py'],
    'progression': ['test_bilan_annee.py', 'test_carte_progression.py', 'test_muscles.py', 'test_periode.py', 'test_poly_1rm.py', 'test_noms_seance.py', 'test_barres_programme.py', 'test_fleches_exercice.py', 'test_poids_du_corps.py', 'test_pastille_1x.py', 'test_trophees.py', 'test_meta.py', 'test_filtres.py', 'test_progression_seance.py', 'test_toucher_points.py'],
    'historique': ['test_contenu_externe.py', 'test_stockage_securise.py', 'test_sauvegarde_rappel.py', 'test_supprimer_seance.py', 'test_modifier_pause.py', 'test_sauvegarde_fichier.py', 'test_sauvegarde_historique.py'],
    'reglages': ['test_langue.py', 'test_credits.py', 'test_soutien.py', 'test_fond_defaut.py', 'test_reglages.py', 'test_stockage_persistant.py', 'test_prod_test.py', 'test_nouvelle_adresse.py', 'test_demenagement.py', 'test_compteur.py', 'test_fond_ecran.py', 'test_invitation.py', 'test_mise_a_jour.py', 'test_telechargements.py', 'test_presentation.py', 'test_ecran_allume.py', 'test_rappel_montre.py', 'test_installation.py', 'test_retours.py', 'test_theme_defaut.py'],
    'drive': ['test_format_donnees.py', 'test_drive_espace.py', 'test_donnees_sures.py', 'test_drive_reset.py', 'test_drive_compte.py', 'test_drive_sauvegarde.py', 'test_drive_versions.py',
              'test_drive_installee.py', 'test_drive_android.py', 'test_drive_reconnexion.py', 'test_sauvegarde_historique.py'],
    'style': ['test_csp.py', 'test_zoom.py', 'test_ecrans.py', 'test_fenetres.py', 'test_mise_en_page.py', 'test_choix_espace.py', 'test_pastille_1x.py', 'test_titre_seance.py', 'test_contraste.py', 'test_plein_ecran.py', 'test_agrandissement.py', 'test_couleurs_inversees.py', 'test_decoupage.py', 'test_accessibilite.py'],
}


def lancer(t):
    debut = time.time()
    r = subprocess.run([sys.executable, str(HERE / t)], cwd=HERE, capture_output=True, text=True)
    return t, r.returncode, time.time() - debut, r.stdout + r.stderr


def main(args):
    jobs = 2
    if '-j' in args:
        i = args.index('-j'); jobs = max(1, int(args[i + 1])); del args[i:i + 2]
    if '--liste' in args:
        for g, ts in GROUPES.items(): print(f'{g:12} {len(ts):2} tests  ' + ', '.join(t[5:-3] for t in ts))
        return 0
    if '--auto' in args:
        from selection import choisir
        i = args.index('--auto'); quoi = '--quoi' in args
        ref = args[i + 1] if i + 1 < len(args) and not args[i + 1].startswith('-') else None
        args = [a for a in args if a not in ('--auto', '--quoi', ref)]
        auto, raisons, tout = choisir(ref)
        print('Choix automatique :'); [print('  ' + r) for r in raisons]
        if not auto and not tout:
            print('Aucun test concerné.'); return 0
        print('  => ' + ('suite complète' if tout else ', '.join(auto)), flush=True)
        if quoi:
            return 0
        args = args + (list(GROUPES) if tout else auto)
    choisis = []
    for a in args:
        lot = GROUPES.get(a) or ([a] if a in TESTS else [a + '.py'] if a + '.py' in TESTS else ['test_' + a + '.py'] if 'test_' + a + '.py' in TESTS else None)
        if lot is None:
            print(f'Groupe ou test inconnu : {a} (voir --liste)'); return 2
        choisis += [t for t in lot if t not in choisis]
    choisis = choisis or TESTS
    print(f'{len(choisis)} test(s), {jobs} en parallèle', flush=True)
    debut = time.time(); echecs = []
    with ThreadPoolExecutor(max_workers=jobs) as ex:
        for t, code, duree, sortie in ex.map(lancer, choisis):
            dernier = [l for l in sortie.strip().splitlines() if l.strip()][-1:] or ['']
            print(f"{'OK   ' if code == 0 else 'ÉCHEC'} {t:30} {duree:5.0f} s  {dernier[0].strip()[:60]}", flush=True)
            if code != 0:
                echecs.append(t); print(sortie[-3000:])
    print(f"\n{'TOUS LES TESTS PASSENT' if not echecs else 'ÉCHECS : ' + ', '.join(echecs)}  ({time.time() - debut:.0f} s)")
    return 1 if echecs else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
