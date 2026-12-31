# SPDX-License-Identifier: PolyForm-Strict-1.0.0
# Copyright (c) 2026 Jean-Philippe Alexander. Co-auteur : Claude (Anthropic).
"""Tableaux de jetons du design system, lus dans style.css (6 déc. 2026).

Lit les blocs `:root { … }` (clair) et `:root[data-theme="dark"] { … }` (sombre) de style.css et écrit
les tableaux Markdown des couleurs, de l'espacement, des rayons, des ombres, des durées et des polices.
Sert à DESIGN_SYSTEM.md du dépôt des spécifications : le document ne peut plus diverger du code.

  python3 tools/design_tokens.py                 # affiche sur la sortie standard
  python3 tools/design_tokens.py --sortie jetons.md
  python3 tools/design_tokens.py --json          # {nom: {clair, sombre, note}}
  python3 tools/design_tokens.py --maj ../suivi-fitness-specifications/DESIGN_SYSTEM.md
                                                 # remplace ce qui est entre <!-- JETONS:DEBUT --> et <!-- JETONS:FIN -->
"""
import argparse, json, os, re, sys

ICI = os.path.dirname(os.path.abspath(__file__))
CSS = os.path.join(ICI, '..', 'style.css')

FAMILLES = [  # (titre, test sur le nom sans « -- »)
    ('Surfaces et bordures', lambda n: n in ('bg', 'card-bg', 'fill', 'soft', 'surface', 'border', 'icon-pastille', 'icon-pastille-rim', 'sand-bg') or n.startswith('set-')),
    ('Texte', lambda n: n.startswith('text') or n in ('todo', 'primary', 'primary-strong', 'on-strong', 'ink')),
    ('Inversés (foncés en clair, clairs en sombre)', lambda n: n.startswith('inv-')),
    ('Blocs forts', lambda n: n.startswith('pill-') or n.startswith('hero-')),
    ('États', lambda n: re.match(r'(accent$|danger|success|on-success|live|warn|info|neutral|update|indigo|postit|record|flame|trophy)', n)),
    ('Séances', lambda n: re.match(r'(accent-[a-f]|sand|on-accent)', n)),
    ('Graphiques et chrono', lambda n: re.match(r'(chart-|timer-|qs-|qr-)', n)),
    ('Halos', lambda n: re.match(r'(nav-|hdr-|fiche-|overlay)', n)),
]

# Rôles des jetons (le code ne les dit pas toujours). Un rôle ici l'emporte sur le commentaire de style.css.
ROLES = {
    'bg': 'fond des écrans', 'card-bg': 'fond des fenêtres (volets, fenêtres centrées)', 'border': 'filets',
    'fill': 'pistes, lignes de liste, filtres ; en sombre dans les fenêtres, vaut `--soft`',
    'soft': 'champs de saisie et boutons secondaires ; en sombre, le gris des gélules en attente',
    'text': 'texte', 'text-muted': 'texte secondaire ; `#B0B0B8` dans les fenêtres en sombre',
    'todo': 'valeurs suggérées pas encore saisies, placeholder du lest',
    'primary': 'encre', 'primary-strong': 'onglet allumé du menu, segment choisi, icônes rondes (plus le fond d\'un bouton depuis la 1.8.140)',
    'on-strong': 'texte posé sur `--primary-strong`',
    'inv-surface': 'anthracite : boutons principaux, bouton +, flèche de retour, menu du bas, gélules, pastilles d\'illustration',
    'inv-row': 'ligne posée sur un fond inversé', 'inv-field': 'champs dans une gélule inversée (série en cours)',
    'inv-text': 'texte sur `--inv-surface`, le même partout', 'inv-muted': 'texte secondaire sur `--inv-surface`',
    'inv-todo': 'valeur suggérée sur `--inv-surface`', 'inv-strong': 'segment ou onglet choisi sur `--inv-surface`',
    'inv-on-strong': 'texte sur `--inv-strong`', 'inv-ring': 'liseré des éléments inversés (sombre)',
    'inv-accent': '« + » rouge sur fond inversé', 'inv-warn': '« En pause depuis… » sur la gélule de Progression',
    'pill-bg': 'tuile du programme actif et tuiles « En mémoire »', 'pill-ink': 'texte sur `--pill-bg`',
    'pill-muted': 'texte secondaire sur `--pill-bg`', 'pill-ico': 'fond des petits boutons sur `--pill-bg`',
    'hero-bg': 'bloc « Poids total soulevé », identique dans les deux thèmes',
    'accent': 'rouge d\'action : démarrer, ajouter, focus clavier', 'success': 'progrès, coche, « C\'est parti »',
    'success-tint': 'fond teinté de succès', 'on-success': 'texte sur `--success`',
    'warn': 'déload (pastille, étiquette, plume)', 'warn-tint': 'fond de la pastille Déload', 'warn-border': 'bord de la pastille Déload',
    'neutral': 'aucun actif', 'danger': 'texte rouge d\'une action irréversible',
    'danger-tint': 'pastille de l\'icône d\'une confirmation de suppression',
    'danger-strong': 'fond du bouton rouge (texte blanc), identique dans les deux thèmes',
    'warn-icon': 'icône d\'un volet d\'attention', 'warn-icon-bg': 'pastille d\'un volet d\'attention',
    'info': 'message d\'information', 'info-icon-bg': 'pastille d\'un volet d\'information',
    'update-ink': 'texte du bouton « Installer »', 'postit-ink': 'texte du post-it',
    'trophy-stem': 'pied de la médaille des trophées',
    'accent-a': 'séance A', 'accent-b': 'séance B', 'accent-c': 'séance C', 'accent-d': 'séance D', 'accent-e': 'séance E', 'accent-f': 'séance F',
    'sand-ink': 'texte et contour de la séance libre', 'sand-muted': 'texte secondaire de la séance libre',
    'timer-base': 'fond du chrono de pause', 'timer-fill': 'bande qui avance (et barre de sauvegarde en clair)', 'timer-text': 'texte du chrono',
    'chart-primary': 'courbe principale', 'chart-success': 'courbe du poids, hausses', 'chart-volume': 'volume',
    'chart-tick': 'graduations', 'chart-grid': 'grille', 'chart-band': 'bande de déload',
    'veil-home': 'voile du fond d\'Programmes (blanc ou sombre selon le thème)', 'veil-page': 'voile des autres écrans', 'z-wallpaper': 'niveaux de superposition, jamais de nombre en dur', 'z-raised': 'idem', 'z-raised-2': 'idem', 'z-header': 'idem', 'z-header-btn': 'idem', 'z-sheet': 'idem', 'z-finish': 'idem', 'z-ask': 'idem', 'z-toast': 'idem',
    'overlay': 'voile derrière tout volet ou fenêtre',
    'sh-btn': 'ombre du bouton principal', 'sh-pill': 'bloc noir', 'sh-red': 'bouton démarrer', 'sh-card': 'cartes, barre de navigation',
    'sh-chip': 'segment actif, « Installer »', 'sh-icon': 'icônes', 'sh-sand': 'démarrer la séance libre',
    'sh-danger': 'bouton rouge de suppression', 'sh-thumb': 'vignettes', 'sh-thumb-lg': 'grandes vignettes', 'sh-badge': 'pastille de l\'éditeur',
    'sh-toast': 'message flottant', 'shadow-sheet': 'volets et fenêtres',
    't-fast': 'retour de toucher', 't-normal': 'changement d\'état',
    'font-body': 'Saira Semi Condensed : texte, boutons, champs', 'font-display': 'Saira Semi Condensed : titres et chiffres', 'font-hand': 'Caveat : accueil, « Bravo ! », post-it',
    'gutter': 'marge latérale des pages (20 px sous 380 px)',
    'radius-field': 'champs et encadrés', 'on-color': 'texte sur une couleur pleine',
}


def bloc(css, ouverture):
    i = css.index(ouverture)
    j = css.index('{', i)
    d, k = 1, j + 1
    while d:
        d += {'{': 1, '}': -1}.get(css[k], 0)
        k += 1
    return css[j + 1:k - 1]


def decls(texte):
    """{nom: (valeur, note)} ; la note est le commentaire de fin de ligne s'il n'y a qu'une déclaration sur la ligne."""
    out = {}
    for ligne in texte.split('\n'):
        note = ''
        m = re.search(r'/\*(.*?)\*/\s*$', ligne)
        corps = ligne
        if m:
            note = re.sub(r'^\s*\d\.\d+\.\d+\s*(\([^)]*\))?\s*:\s*', '', m.group(1)).strip()
            corps = ligne[:m.start()]
        corps = re.sub(r'/\*.*?\*/', '', corps)
        trouvees = re.findall(r'(--[\w-]+)\s*:\s*([^;]+);', corps)
        for nom, val in trouvees:
            out[nom[2:]] = (' '.join(val.split()), note if len(trouvees) == 1 else '')
    return out


def lire():
    css = open(CSS, encoding='utf-8').read()
    clair = decls(bloc(css, ':root {\n  color-scheme: light'))
    sombre = decls(bloc(css, ':root[data-theme="dark"] {'))
    return clair, sombre


def tableau(titre, noms, clair, sombre):
    l = ['### ' + titre, '', '| Jeton | Clair | Sombre | Rôle |', '|---|---|---|---|']
    for n in noms:
        c, nc = clair.get(n, ('', ''))
        s, ns = sombre.get(n, (c, ''))
        s = s if n in sombre else '= clair'
        l.append('| `--%s` | `%s` | %s | %s |' % (n, c, ('`%s`' % s) if s != '= clair' else s, ROLES.get(n, nc or ns).replace('|', '/')))
    return l


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--sortie')
    ap.add_argument('--json', action='store_true')
    ap.add_argument('--maj', help='fichier Markdown à mettre à jour entre les repères JETONS:DEBUT et JETONS:FIN')
    a = ap.parse_args()
    clair, sombre = lire()
    if a.json:
        txt = json.dumps({n: {'clair': clair.get(n, ('',))[0], 'sombre': sombre.get(n, ('',))[0], 'note': clair.get(n, ('', ''))[1]}
                          for n in clair}, ensure_ascii=False, indent=1)
    else:
        deja, out = set(), []
        couleurs = [n for n in clair if re.match(r'#|rgb|hsl|linear|radial|var\(|none', clair[n][0])]
        for titre, test in FAMILLES:
            noms = [n for n in couleurs if n not in deja and test(n)]
            deja.update(noms)
            if noms:
                out += tableau(titre, noms, clair, sombre) + ['']
        reste = [n for n in couleurs if n not in deja]
        if reste:
            out += tableau('Autres', reste, clair, sombre) + ['']
        def simple(titre, test):
            noms = [n for n in clair if n not in couleurs and test(n)]
            if noms:
                out.extend(['### ' + titre, '', '| Jeton | Valeur | Rôle |', '|---|---|---|'] +
                           ['| `--%s` | `%s` | %s |' % (n, clair[n][0], ROLES.get(n, clair[n][1]).replace('|', '/')) for n in noms] + [''])
        simple('Espacements', lambda n: re.match(r'(space|gutter|section-gap)', n))
        simple('Rayons', lambda n: n.startswith('radius'))
        simple('Ombres', lambda n: n.startswith('sh-') or n.startswith('shadow'))
        simple('Durées', lambda n: n.startswith('t-'))
        simple('Polices', lambda n: n.startswith('font'))
        simple('Niveaux', lambda n: n.startswith('z-'))
        txt = '\n'.join(out)
    if a.maj:
        doc = open(a.maj, encoding='utf-8').read()
        deb, fin = '<!-- JETONS:DEBUT -->', '<!-- JETONS:FIN -->'
        i, j = doc.index(deb) + len(deb), doc.index(fin)
        open(a.maj, 'w', encoding='utf-8').write(doc[:i] + '\n' + txt.rstrip() + '\n' + doc[j:])
        print(a.maj, 'jetons mis à jour')
    elif a.sortie:
        open(a.sortie, 'w', encoding='utf-8').write(txt + '\n')
        print(a.sortie, len(txt.split('\n')), 'lignes')
    else:
        sys.stdout.write(txt + '\n')


if __name__ == '__main__':
    main()
