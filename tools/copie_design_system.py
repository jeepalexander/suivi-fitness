# SPDX-License-Identifier: PolyForm-Strict-1.0.0
# Copyright (c) 2026 Jean-Philippe Alexander. Co-auteur : Claude (Anthropic).
"""Copie lisible du design system en ligne, en un seul fichier Markdown (4 déc. 2026).

Le design system en ligne (artifact « Mon Carnet de Salle ») fait foi ; cette copie sert seulement à le lire d'un bloc.
1. Télécharger avec `read_file` (paramètre `paths`) : project/README.md, project/tokens.json et les
   project/components/<Nom>/README.md ; les ranger dans un dossier en gardant cette arborescence
   (<dossier>/README.md, <dossier>/tokens.json, <dossier>/components/<Nom>/README.md).
2. python3 tools/copie_design_system.py <dossier> [--sortie /home/claude/DESIGN_SYSTEM.md]
"""
import argparse, glob, json, os, re

ORDRE = ['ActiveTile', 'MemoryTile', 'Greeting', 'PixelBuddy', 'SessionPill', 'Button', 'NavBar', 'ExerciseRow', 'CardioChrono',
         'QuickPad', 'ExerciseSheet', 'FinishDialog', 'ConfirmSheet', 'ShareProgram', 'MonthlyRecap', 'ProgressHero',
         'ProgressLists', 'Trophees', 'UpdateStatus']


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('dossier')
    ap.add_argument('--sortie', default='/home/claude/DESIGN_SYSTEM.md')
    a = ap.parse_args()
    d = a.dossier
    brand = re.sub(r'(?m)^## ', '### ', open(os.path.join(d, 'README.md')).read())
    tok = json.load(open(os.path.join(d, 'tokens.json')))
    out = ['# Design system « Mon Carnet de Salle » (copie)', '',
           '*Copie générée par `tools/copie_design_system.py` à partir des fichiers en ligne. Le design system en ligne fait foi.*', '',
           'Lien : https://claude.ai/artifact/TVa61jVbRPiedGFtC82mVz', '', '## Livre de marque', '', brand.strip(), '',
           '## Couleurs (`tokens.json`)', '', '| Jeton | Clair | Sombre | Usage |', '|---|---|---|---|']
    for t in tok['color']['tokens']:
        v = t['value']
        l, s = (v.get('light', ''), v.get('dark', '')) if isinstance(v, dict) else (v, v)
        out.append('| `%s` | `%s` | `%s` | %s |' % (t['name'], l, s, t.get('usage', '').replace('|', '/')))
    out += ['', '## Composants', '']
    fiches = sorted(os.path.basename(os.path.dirname(f)) for f in glob.glob(os.path.join(d, 'components', '*', 'README.md')))
    for nom in [n for n in ORDRE if n in fiches] + [n for n in fiches if n not in ORDRE]:
        s = open(os.path.join(d, 'components', nom, 'README.md')).read().strip()
        s = re.sub(r'(?m)^## ', '#### ', re.sub(r'^# ', '### ', s, count=1))
        out += [s, '', '*Fiche `components/%s/`.*' % nom, '']
    open(a.sortie, 'w').write('\n'.join(out) + '\n')
    print(a.sortie, len(fiches), 'fiches')


if __name__ == '__main__':
    main()
