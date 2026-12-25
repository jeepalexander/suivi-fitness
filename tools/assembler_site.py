"""Assemble le site publié (1.7.64, co-auteur : Claude) : la production (main) à la racine, la version de
test (dev) dans dev/. Les tests et fichiers de travail ne sont pas publiés. Dans dev/, le manifeste prend
le nom « Mon Carnet TEST » pour distinguer les deux icônes sur l'écran d'accueil.

1.8.281 (co-auteur : Claude) : l'app garde son icône d'origine (icons/) jusqu'à la migration ; la nouvelle (icons/nouvelle/,
avec ses versions maskable) est réservée à app.moncarnetdesalle.fr, dont le site s'assemble avec --nouvelle.

Usage : python3 tools/assembler_site.py <dossier main> <dossier dev> <dossier site> [--nouvelle]
"""
import json, os, shutil, sys

IGNORE = shutil.ignore_patterns('.git', '.github', 'tests', 'tools', 'docs', 'CLAUDE.md', 'wrangler.jsonc', '__pycache__', '*.pyc', '.gitignore')


def copy(src, dst):
    shutil.copytree(src, dst, ignore=IGNORE, dirs_exist_ok=True)


def nouvelle_icone(dossier):
    nouvelles = os.path.join(dossier, 'icons', 'nouvelle')
    if not os.path.isdir(nouvelles):
        return
    for nom in os.listdir(nouvelles):
        shutil.copyfile(os.path.join(nouvelles, nom), os.path.join(dossier, 'icons', nom))
    man = os.path.join(dossier, 'manifest.json')
    with open(man, encoding='utf-8') as f:
        m = json.load(f)
    m['icons'] = [i for i in m['icons'] if i.get('purpose') != 'maskable'] + [
        {'src': f'icons/icon-maskable-{t}.png', 'sizes': f'{t}x{t}', 'type': 'image/png', 'purpose': 'maskable'} for t in (192, 512)]
    with open(man, 'w', encoding='utf-8') as f:
        json.dump(m, f, ensure_ascii=False, indent=2)
        f.write('\n')


def main(prod, test, site, option=''):
    if os.path.exists(site):
        shutil.rmtree(site)
    copy(prod, site)
    shutil.rmtree(os.path.join(site, 'dev'), ignore_errors=True)
    copy(test, os.path.join(site, 'dev'))
    if option == '--nouvelle':
        nouvelle_icone(site)
        nouvelle_icone(os.path.join(site, 'dev'))
        # Cloudflare avec html_handling "none" : il faut dire quel fichier répond aux adresses de dossier
        with open(os.path.join(site, '_redirects'), 'w', encoding='utf-8') as f:
            f.write('/ /index.html 200\n/dev/ /dev/index.html 200\n/dev /dev/ 301\n')
    for d in (site, os.path.join(site, 'dev')):
        shutil.rmtree(os.path.join(d, 'icons', 'nouvelle'), ignore_errors=True)
    man = os.path.join(site, 'dev', 'manifest.json')
    with open(man, encoding='utf-8') as f:
        m = json.load(f)
    m['name'] = m.get('name', 'Mon Carnet de Salle') + ' (TEST)'
    m['short_name'] = 'Carnet TEST'
    with open(man, 'w', encoding='utf-8') as f:
        json.dump(m, f, ensure_ascii=False, indent=2)
        f.write('\n')
    # 1.8.25 : la version de test n'est pas indexée par les moteurs de recherche (sinon Google la voit
    # comme un doublon de la production : « Page en double sans URL canonique sélectionnée »).
    noindex = '<meta name="robots" content="noindex, nofollow">'
    for root, _, files in os.walk(os.path.join(site, 'dev')):
        for name in files:
            if not name.endswith('.html'):
                continue
            path = os.path.join(root, name)
            with open(path, encoding='utf-8') as f:
                html = f.read()
            if 'name="robots"' in html or '<head>' not in html:
                continue
            with open(path, 'w', encoding='utf-8') as f:
                f.write(html.replace('<head>', '<head>\n  ' + noindex, 1))
    open(os.path.join(site, '.nojekyll'), 'w').close()
    print('site assemblé :', site)


if __name__ == '__main__':
    main(*sys.argv[1:5])
