"""Choix automatique des tests selon ce qui a changé (1.8.87, co-auteur : Claude).

Compare le dépôt à une référence (par défaut origin/dev, sinon HEAD) : fichiers modifiés et, pour app.js, les
sections touchées (« // 9. ÉCRAN SÉANCE … »). Chaque fichier ou section renvoie à des groupes ou des tests de
run_tests.py. test_ecrans.py (tour rapide des écrans) et test_decoupage.py (garde-fou du découpage en fichiers) sont
toujours ajoutés dès que le code de l'app change.

  python3 tests/run_tests.py --auto            lance les tests choisis
  python3 tests/run_tests.py --auto --quoi     affiche seulement le choix et sa raison
"""
import re, subprocess
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
BASE = 'test_ecrans.py'
DECOUPAGE = 'test_decoupage.py'  # 1.8.90 : garde-fou du découpage en fichiers, quelques secondes
TOUT = '*'

# Sections de app.js : mot-clé du titre -> tests (ordre : le premier mot-clé trouvé l'emporte)
SECTIONS = [
    ('FIN DE SÉANCE', ['test_fin_seance.py', 'test_sauvegarde_historique.py']),
    ('GOOGLE DRIVE', ['drive']),
    ('SAUVEGARDE, IMPORT', ['historique', 'test_drive_reset.py']),
    ('CONSTANTES', ['seance', 'programmes']),
    ("ÉTAT DE L'APPLICATION", ['seance', 'programmes']),
    ('THÈME', ['style']),
    ('DONNÉES', ['historique', 'drive']),
    ('DÉLOAD', ['test_programmes.py']),
    ('ÉCRAN PROGRAMME', ['programmes']),
    ('CHRONOS', ['test_chrono.py', 'test_titre_seance.py', 'test_pause_actif.py']),
    ('BROUILLON', ['test_brouillon.py', 'test_poids_brouillon.py']),
    ('ÉCRAN SÉANCE', ['seance']),
    ('HISTORIQUE', ['historique']),
    ('GRAPHIQUES', ['progression']),
    ('ANALYSE MENSUELLE', ['test_trophees.py', 'test_periode.py']),
    ('NAVIGATION', ['style', 'test_reglages.py', 'test_fond_ecran.py']),
    ('MISES À JOUR', ['test_mise_a_jour.py', 'test_telechargements.py', 'test_reglages.py']),
    ('DÉMARRAGE', ['test_stockage_securise.py', 'test_sauvegarde_rappel.py', 'test_premier_lancement.py', 'test_accueil.py', 'test_fond_defaut.py', 'test_stockage_persistant.py', 'test_donnees_sures.py']),
]

# Fichier (ou début de chemin) -> tests. None = ne demande aucun test (documentation).
FICHIERS = [
    ('js/aide.js', ['test_aide.py']),
    ('js/exercices_perso.js', ['test_exercices_perso.py', 'test_pause_cardio_perso.py', 'test_partage.py', 'test_retours.py', 'test_langue.py']),
    ('js/drive.js', ['drive']),
    ('js/theme.js', ['style', 'test_nouvelle_adresse.py', 'test_fond_ecran.py', 'test_fond_defaut.py', 'test_credits.py', 'test_theme_defaut.py']),
    ('js/chrono_tenu.js', ['test_chrono_cardio.py', 'test_saisie_rapide.py', 'test_brouillon.py']),
    ('js/chronos.js', ['test_ecran_allume.py', 'test_rappel_montre.py', 'test_chrono.py', 'test_pause_bandeau.py', 'test_titre_seance.py', 'test_pause_actif.py', 'test_brouillon.py', 'test_poids_brouillon.py']),
    ('js/mises-a-jour.js', ['test_mise_a_jour.py', 'test_reglages.py']),
    ('js/seance_jour.js', ['test_seance_jour.py', 'test_brouillon.py', 'test_fiches.py']),
    ('js/seance.js', ['seance', 'test_fin_seance.py', 'test_rappel_montre.py', 'test_sauvegarde_historique.py']),
    ('js/quick_logic.js', ['test_saisie_logique.py', 'test_saisie_rapide.py']),
    ('js/quick_pile.js', ['test_saisie_rapide.py']),
    ('js/quick_input.js', ['test_saisie_rapide.py']),
    ('tests/quick_logic.test.mjs', ['test_saisie_logique.py']),
    ('js/historique.js', ['historique']),
    ('js/sauvegarde.js', ['historique', 'test_drive_reset.py', 'test_sauvegarde_rappel.py', 'test_donnees_sures.py']),
    ('js/graphiques.js', ['progression', 'test_accessibilite.py']),
    ('js/analyse.js', ['test_trophees.py', 'test_periode.py']),
    ('js/programmes.js', ['programmes']),
    ('js/bonhomme.js', ['test_bonhomme.py', 'test_programmes.py']),
    ('js/partage.js', ['test_contenu_externe.py', 'test_partage.py', 'test_scanner_jsqr.py', 'test_recu_seance.py']),
    ('js/records.js', ['test_trophees.py', 'test_periode.py']),
    ('js/catalogue.js', ['seance', 'test_aide.py', 'test_programmes.py']),
    ('js/fiches.js', ['test_fiches.py']),
    ('js/fiches_en.js', ['test_langue.py', 'test_fiches.py']),
    ('js/textes_en.js', ['test_langue.py']),
    ('js/langue.js', ['test_langue.py', 'test_programmes.py', 'test_reglages.py']),
    ('js/installation.js', ['test_installation.py']),
    ('js/periode.js', ['test_periode.py', 'test_progression_seance.py']),
    ('js/trophees.js', ['test_trophees.py', 'test_periode.py']),
    ('js/meta.js', ['test_meta.py']),
    ('js/retours.js', ['test_retours.py']),
    ('js/muscles.js', ['test_muscles.py', 'test_reglages.py']),
    ('js/demenagement.js', ['test_demenagement.py', 'test_nouvelle_adresse.py']),
    ('js/compteur.js', ['test_compteur.py', 'test_reglages.py']),
    ('js/glisser.js', ['test_glisser.py', 'test_navigation.py']),
    ('js/annee.js', ['test_bilan_annee.py', 'test_carte_progression.py']),
    ('js/carte.js', ['test_bilan_annee.py', 'test_carte_progression.py', 'test_nouvelle_adresse.py', 'test_fin_seance.py', 'test_trophees.py']),
    ('carte/', ['test_fin_seance.py', 'test_telechargements.py']),
    ('muscles/', ['test_muscles.py', 'test_telechargements.py']),
    ('js/qrcode.js', ['test_invitation.py', 'test_partage.py']),
    ('js/jsqr.min.js', ['test_scanner_jsqr.py']),
    ('js/security.js', ['test_contenu_externe.py', 'test_programmes.py', 'test_sauvegarde_fichier.py', 'test_drive_sauvegarde.py']),
    ('js/demarrage.js', ['test_ouverture.py', 'test_theme_defaut.py', 'test_langue.py', 'test_agrandissement.py', 'test_fond_ecran.py', 'test_csp.py']),
    ('js/evenements.js', ['test_csp.py', 'test_contenu_externe.py', 'test_fenetres.py', 'test_mise_a_jour.py', 'test_telechargements.py']),
    ('js/zoom.js', ['test_zoom.py', 'test_csp.py', 'test_decoupage.py']),
    ('js/chart.umd.min.js', ['progression']),
    ('style.css', ['style']), ('css/', ['style']), ('fonts/', ['style']),
    ('index.html', ['style', 'test_reglages.py', 'test_ecran_allume.py', 'test_theme_defaut.py']),
    ('sw.js', ['test_mise_a_jour.py', 'test_telechargements.py', 'test_fond_ecran.py', 'test_scanner_jsqr.py']),
    ('manifest.json', ['test_prod_test.py']),
    ('nouveautes.json', ['test_mise_a_jour.py']),
    ('conditions.html', ['test_soutien.py', 'test_credits.py', 'test_editeur_incomplet.py']),
    ('confidentialite.html', ['test_credits.py', 'test_editeur_incomplet.py']),
    ('credits.html', ['test_credits.py']), ('NOTICE', ['test_credits.py']),
    ('presentation.html', ['test_presentation.py', 'test_prod_test.py']),
    ('wallpapers/', ['test_fond_ecran.py', 'test_fond_defaut.py', 'test_credits.py']),
    ('icons/', ['test_fiches.py', 'test_contraste.py', 'test_exercice_retire.py', 'test_rameur.py']),
    ('tools/assembler_site.py', ['test_prod_test.py', 'test_demenagement.py']), ('.github/', ['test_prod_test.py']),
    ('tests/drive_mock.py', ['drive']), ('tests/test_drive_sauvegarde_helpers.py', ['drive']),
    ('tests/harness.py', [TOUT]), ('tests/fixture_data.json', [TOUT]),
    ('tests/selection.py', []), ('tests/run_tests.py', []), ('tools/', []),
    ('data.json', [TOUT]),
]
DOC = re.compile(r'(\.md|LICENSE|\.txt)$')


def _git(*args):
    return subprocess.run(['git', *args], cwd=REPO, capture_output=True, text=True).stdout


def reference():
    return 'origin/dev' if _git('rev-parse', '--verify', '--quiet', 'origin/dev').strip() else 'HEAD'


def fichiers_modifies(ref):
    """Fichiers modifiés depuis ref (envoyés ou non), plus les nouveaux fichiers pas encore suivis par git."""
    f = set(_git('diff', '--name-only', ref).split())
    f |= set(_git('ls-files', '--others', '--exclude-standard').split())
    return sorted(f)


def sections_app(ref):
    """Titres des sections de app.js touchées par les modifications."""
    lignes = Path(REPO / 'app.js').read_text(encoding='utf-8').splitlines()
    titres, cour = [], None
    for l in lignes:  # titre = ligne « // N. TITRE » juste après une ligne « // ==== »
        if re.match(r'// (\d+b?\.|FENÊTRE) ', l):
            cour = l[3:].strip()
        titres.append(cour)
    touchees = set()
    for m in re.finditer(r'^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@', _git('diff', '-U0', ref, '--', 'app.js'), re.M):
        debut, n = int(m.group(1)), int(m.group(2) or 1)
        if n == 1 and debut <= len(lignes) and lignes[debut - 1].startswith('const DATA_WRITER_VERSION ='):
            continue  # numéro de version changé par tools/release.py : aucun test à lui seul
        for i in range(max(1, debut), debut + max(n, 1)):
            if i - 1 < len(titres) and titres[i - 1]:
                touchees.add(titres[i - 1])
    return sorted(touchees)


def numero_seul(ref):
    """Vrai si la seule ligne changée de app.js est le numéro de version écrit par tools/release.py."""
    changees = [l[1:] for l in _git('diff', '-U0', ref, '--', 'app.js').splitlines()
                if l[:1] in '+-' and not l.startswith(('+++', '---'))]
    return bool(changees) and all(l.startswith('const DATA_WRITER_VERSION =') for l in changees)


def choisir(ref=None):
    """Renvoie (liste de groupes / tests, raisons). Liste vide = aucun test utile (documentation seulement)."""
    ref = ref or reference()
    choix, raisons, code = [], [], False

    def ajoute(cibles, pourquoi):
        nonlocal code
        if cibles:
            code = True
        for c in cibles:
            if c not in choix:
                choix.append(c)
        raisons.append(f'{pourquoi} -> {", ".join(cibles) or "aucun test"}')

    for f in fichiers_modifies(ref):
        if f == 'app.js':
            if numero_seul(ref):
                raisons.append('app.js -> numéro de version seul, aucun test')
                continue
            for s in sections_app(ref) or ['(section inconnue)']:
                cib = next((c for k, c in SECTIONS if k in s), ['seance', 'programmes'])
                ajoute(cib, f'app.js « {s} »')
        elif re.match(r'tests/test_\w+\.py$', f) and not f.endswith('_helpers.py'):
            ajoute([f[6:]], f)
        elif DOC.search(f):
            raisons.append(f'{f} -> documentation, aucun test')
        else:
            cib = next((c for k, c in FICHIERS if f == k or (k.endswith('/') and f.startswith(k))), None)
            ajoute(cib if cib is not None else [BASE], f)
    if TOUT in choix:
        return [], raisons, True
    if code and BASE not in choix:
        choix.append(BASE)
    if code and DECOUPAGE not in choix:
        choix.append(DECOUPAGE)
    return choix, raisons, False
