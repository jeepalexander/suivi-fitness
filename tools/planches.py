# SPDX-License-Identifier: PolyForm-Strict-1.0.0
# Copyright (c) 2026 Jean-Philippe Alexander. Co-auteur : Claude (Anthropic).
"""Planches de la maquette « Programme nouvel usager » (4 déc. 2026, pour ne plus réécrire ces scripts à chaque conversation).

1. Captures de l'app (390 × 844, à 104 % comme les autres planches, clair puis sombre) :
     python3 tools/planches.py captures accueil,detail,saisie:Curl biceps:30 --sortie /home/claude/planches
   Scènes : accueil, accueil-bonhomme, detail, detail-bas, reglages-bonhomme, nouvelle-version,
            saisie:<exercice>:<charge>  (volet de saisie rapide, téléphone simulé),
            js:<nom>:<expression JavaScript>  (n'importe quel écran : l'expression est passée à `ouvrir`).
   Une image par scène et par thème : <Nom>.png et <Nom>Sombre.png (nom tiré de la scène, ou `--noms A,B`).

2. Envoyer les PNG avec l'outil `upload_asset` de la maquette (10 au plus par appel) et noter les adresses /_blob/… dans
   un fichier JSON { "<Nom>": "<identifiant du blob>" }.

3. Pages .dc.html et canvas.json (relu juste avant avec `read_file` + `paths`) :
     python3 tools/planches.py pages --canvas canvas.json --blobs blobs.json --planches planches.json \
         --y 39956 --note-id maRangee --note "Titre de la rangée" --sortie /home/claude/planches/project
   planches.json : [ { "nom": "TuileActive", "titre": "58a · …", "version": "1.8.136" }, … ] dans l'ordre de la rangée ;
   un nom qui finit par « Sombre » prend un fond noir. Puis `publish_files` en `patch` (as = project/<fichier>).
   Rangées : x = 100 + 470 × rang ; titre de rangée 260 px au-dessus ; rangée suivante 1260 px plus bas.
"""
import argparse, html, json, os, sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, '..', 'tests'))

GABARIT = """<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>{titre}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
body{{margin:0}}
</style>
</helmet>
<div style="width: 390px; height: 844px; overflow: hidden; background: {fond}">
<img src="/_blob/{blob}" alt="Capture de l'app {version} : {titre}" style="display: block; width: 390px; height: 844px">
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":844}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
"""

SEANCE = """(names => {
  const s = state.programs[0].sessions[0];
  s.exercises = names.map(n => ({ exId: CATALOGUE_BY_NAME[n].id, sets: 3 }));
  localStorage.removeItem('h49_draft'); saveState();
  switchTab('programme'); setProgramView('home'); switchTab('seance');
})(%s)"""

ECRANS_JS = {
    'accueil': "checkDeloadStatus=()=>false; switchTab('programme'); setProgramView('home'); renderProgramOverview()",
    'detail': "checkDeloadStatus=()=>false; switchTab('programme'); setProgramView('home'); programDetailOpen=false; toggleProgramDetail()",
    'reglages-bonhomme': "switchTab('reglages'); document.querySelector('.bonhomme-card').scrollIntoView({block:'center'})",
}
NOMS = {'accueil': 'Accueil', 'accueil-bonhomme': 'AccueilBonhomme', 'detail': 'PageDetail', 'detail-bas': 'PageDetailOrigine',
        'reglages-bonhomme': 'ReglagesBonhomme', 'nouvelle-version': 'NouvelleVersion'}


def nom_scene(scene):
    if scene.startswith('saisie:'):
        _, ex, val = scene.split(':', 2)
        return 'Saisie' + ''.join(w.capitalize() for w in ex.replace('é', 'e').replace('è', 'e').split()) + val.replace(',', '').replace('.', '')
    if scene.startswith('js:'):
        return scene.split(':', 2)[1]
    return NOMS.get(scene, scene)


def captures(args):
    from harness import Srv, sync_playwright, DATA, ouvrir, debordements
    scenes = [s for s in args.scenes.split(',') if s]
    noms = args.noms.split(',') if args.noms else [nom_scene(s) for s in scenes]
    os.makedirs(args.sortie, exist_ok=True)
    news = json.load(open(os.path.join(ICI, '..', 'nouveautes.json')))
    with Srv() as url, sync_playwright() as p:
        br = p.chromium.launch()
        for theme, suf in (('light', ''), ('dark', 'Sombre')):
            for scene, nom in zip(scenes, noms):
                tactile = scene.startswith('saisie:')
                ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, service_workers='block',
                                     color_scheme=theme, has_touch=tactile, is_mobile=tactile)
                ctx.route('**/accounts.google.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
                pg = ctx.new_page()
                errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)))
                init = ("if(!localStorage.getItem('h49_state'))localStorage.setItem('h49_state', %s);"
                        "localStorage.setItem('h49_theme','%s');localStorage.setItem('h49_maj_vue','9');" % (json.dumps(json.dumps(DATA)), theme))
                if scene == 'accueil-bonhomme':
                    init += "localStorage.setItem('h49_bonhomme','on');"
                pg.add_init_script(init)
                pg.goto(url + 'index.html')
                pg.wait_for_timeout(1500)
                if scene.startswith('saisie:'):
                    _, ex, val = scene.split(':', 2)
                    ouvrir(pg, SEANCE % json.dumps([ex]), 600)
                    pg.evaluate("ex => { const i = document.querySelector(`#exercises-list .exercise-item[data-ex=\"${ex}\"]`); if (!i.classList.contains('open')) toggleExercise(i.querySelector('.ex-toggle')); }", ex)
                    pg.wait_for_timeout(150)
                    champ = pg.locator(f'#exercises-list .exercise-item[data-ex="{ex}"] .set-row').nth(0).locator('.weight-input')
                    champ.evaluate('(e,v)=>{e.value=v}', val)
                    champ.scroll_into_view_if_needed()
                    champ.click()
                    pg.wait_for_timeout(500)
                elif scene.startswith('js:'):
                    ouvrir(pg, scene.split(':', 2)[2], 800)
                elif scene in ('accueil-bonhomme',):
                    ouvrir(pg, ECRANS_JS['accueil'], 800)
                elif scene == 'detail-bas':
                    ouvrir(pg, ECRANS_JS['detail'], 800)
                    pg.evaluate("(()=>{const s=document.getElementById('app-scroll')||document.scrollingElement; s.scrollTop=s.scrollHeight;})()")
                    pg.wait_for_timeout(400)
                elif scene == 'nouvelle-version':
                    ouvrir(pg, ECRANS_JS['accueil'], 600)
                    v = sorted(news, key=lambda k: [int(x) for x in k.split('.')])
                    pg.evaluate("([n, a, b]) => { runningVersion=a; activeVersion=b; updateState={version:b, nouveautes:n, depuis:null}; localStorage.removeItem('h49_maj_vue'); maybeShowUpdateNews(); }",
                                [news, v[-6] if len(v) > 5 else v[0], v[-1]])
                    pg.wait_for_timeout(700)
                else:
                    ouvrir(pg, ECRANS_JS[scene], 800)
                pg.evaluate("document.activeElement && document.activeElement.blur()")
                pg.wait_for_timeout(200)
                f = os.path.join(args.sortie, nom + suf + '.png')
                pg.screenshot(path=f)
                print(f, 'débordements :', debordements(pg) or 'aucun', '· erreurs :', errs or 'aucune')
                ctx.close()
        br.close()


def pages(args):
    c = json.load(open(args.canvas))
    blobs = json.load(open(args.blobs))
    planches = json.load(open(args.planches))
    os.makedirs(args.sortie, exist_ok=True)
    for rang, p in enumerate(planches):
        nom, titre = p['nom'], p['titre']
        f = nom + '.dc.html'
        if f in c['boards'] and not args.remplacer:
            sys.exit(f'{f} existe déjà dans canvas.json (--remplacer pour le remplacer)')
        t = html.escape(titre, quote=False)
        open(os.path.join(args.sortie, f), 'w').write(GABARIT.format(
            titre=t, blob=blobs[nom].split('/')[-1], version=p.get('version', ''),
            fond='#000000' if nom.endswith('Sombre') else '#FFFFFF'))
        c['boards'][f] = {'x': 100 + 470 * rang, 'y': args.y, 'w': 390, 'h': 844, 'title': titre}
        if f not in c['order']:
            c['order'].append(f)
    if args.note_id:
        c['notes'][args.note_id] = {'kind': 'title1', 'maxW': max(2800, 470 * len(planches)), 'text': args.note, 'w': 240, 'x': 0, 'y': args.y - 260}
        if args.note_id not in c['noteOrder']:
            c['noteOrder'].append(args.note_id)
    json.dump(c, open(os.path.join(args.sortie, 'canvas.json'), 'w'), ensure_ascii=False)
    print(f"{len(planches)} pages et canvas.json dans {args.sortie} ; rangée suivante à y = {args.y + 1260}, titre à y = {args.y + 1000}")


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest='cmd', required=True)
    a = sp.add_parser('captures')
    a.add_argument('scenes')
    a.add_argument('--noms', default='')
    a.add_argument('--sortie', default='/home/claude/planches')
    b = sp.add_parser('pages')
    for k in ('canvas', 'blobs', 'planches'):
        b.add_argument('--' + k, required=True)
    b.add_argument('--y', type=int, required=True)
    b.add_argument('--note-id', default='')
    b.add_argument('--note', default='')
    b.add_argument('--sortie', default='/home/claude/planches/project')
    b.add_argument('--remplacer', action='store_true')
    args = ap.parse_args()
    captures(args) if args.cmd == 'captures' else pages(args)
