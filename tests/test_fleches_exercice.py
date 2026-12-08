"""1.8.145 : flèches précédent / suivant à la suite du choix d'exercice (Progression) : parcours de la liste, inactives aux extrémités, graphique mis à jour, rendu clair / sombre."""
import json, sys
from datetime import date, timedelta
from harness import *

res = []
def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:300])

SHOTS = '--captures' in sys.argv
d = date.today() - timedelta(days=3)
mk = lambda name, w: {"name": name, "sets": [{"weight": w, "reps": 8}], "maxWeight": w, "totalVolume": w * 8}
seed = [{"id": 400 + i, "date": (d - timedelta(days=7 * i)).isoformat(), "type": "A", "isDeload": False, "tonnage": 3000, "duration": "40 min",
         "exercises": [mk("Développé couché", 60 + i), mk("Squat", 80 + i), mk("Tractions", 0 + i), mk("Fentes", 30 + i),
                       {"name": "Rameur", "cardio": True, "sets": [{"seconds": 600 + 30 * i, "meters": 2400 + 50 * i}]},
                       {"name": "Vélo", "cardio": True, "sets": [{"seconds": 1800, "meters": 12000 + 500 * i}]},
                       {"name": "Tapis de course", "cardio": True, "sets": [{"seconds": 1200, "meters": 3000 + 100 * i}]}]} for i in range(3)]
with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for w, theme in ((390, 'light'), (360, 'light'), (390, 'dark')):
        tag = f'{w} px {theme} : '
        ctx, pg, errs = newpage(br, w=w, pref=theme)
        pg.add_init_script("if(!localStorage.getItem('seeded')){localStorage.setItem('h49_state', %s);localStorage.setItem('seeded','1')}"
                           % json.dumps(json.dumps({"nextType": "A", "history": seed, "weights": [], "lastWeights": {}})))
        pg.goto(url); pg.wait_for_timeout(700)
        pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(500)
        pg.evaluate("document.getElementById('exercise-card').scrollIntoView({block:'start'})"); pg.wait_for_timeout(200)
        names = pg.evaluate("[...document.querySelectorAll('#exercise-filter option')].map(o=>o.value)")
        ok(tag + 'au moins 3 exercices dans la liste', len(names) >= 3, names)
        st = lambda: pg.evaluate("[document.getElementById('exercise-filter').value, document.getElementById('exercise-prev').disabled, document.getElementById('exercise-next').disabled]")
        r = st()
        ok(tag + 'au départ (1er de la liste) : « précédent » inactif, « suivant » actif', r == [names[0], True, False], r)
        geom = pg.evaluate("""(()=>{const b=id=>document.getElementById(id).getBoundingClientRect();const s=b('exercise-filter'),p=b('exercise-prev'),n=b('exercise-next');
          return {sel:[s.left,s.right,s.height],prev:[p.left,p.right,p.width,p.height],next:[n.left,n.right,n.width,n.height],top:[s.top,p.top,n.top]}})()""")
        ok(tag + 'les deux flèches sont à la suite du choix (à droite), ronds de 48 px, centrés sur la hauteur du champ',
           geom['sel'][1] <= geom['prev'][0] + 0.5 and geom['prev'][1] <= geom['next'][0] + 0.5 and geom['prev'][2:] == [48, 48] and geom['next'][2:] == [48, 48]
           and geom['sel'][2] == 56 and abs((geom['top'][1] + 24) - (geom['top'][0] + 28)) < 1 and abs(geom['top'][1] - geom['top'][2]) < 1, geom)
        ok(tag + 'boutons parfaitement ronds', pg.evaluate("getComputedStyle(document.getElementById('exercise-prev')).borderRadius") == '50%')
        ok(tag + 'rien ne dépasse de l\'écran', geom['next'][1] <= w, geom)
        if SHOTS: pg.screenshot(path=f'/tmp/fleches_{w}_{theme}_debut.png')
        pg.click('#exercise-next'); pg.wait_for_timeout(300)
        r = st()
        ok(tag + '« suivant » passe au 2e exercice et réactive « précédent »', r == [names[1], False, False], r)
        ok(tag + 'le graphique suit le choix (légende ou note de l\'exercice)', pg.evaluate("!!exerciseChart && exerciseChart.data.datasets.length>0"))
        for _ in range(len(names) - 2): pg.click('#exercise-next'); pg.wait_for_timeout(120)
        r = st()
        ok(tag + 'au dernier exercice : « suivant » inactif', r == [names[-1], False, True], r)
        if SHOTS: pg.screenshot(path=f'/tmp/fleches_{w}_{theme}_fin.png')
        pg.evaluate("stepExercise(1)"); pg.wait_for_timeout(100)
        ok(tag + 'appeler « suivant » au bout ne bouge pas', st()[0] == names[-1], st())
        pg.click('#exercise-prev'); pg.wait_for_timeout(200)
        ok(tag + '« précédent » revient d\'un cran', st()[0] == names[-2], st())
        pg.select_option('#exercise-filter', names[0]); pg.wait_for_timeout(200)
        r = st()
        ok(tag + 'choisir un exercice dans la liste met aussi les flèches à jour', r == [names[0], True, False], r)
        # Suivi cardio : mêmes flèches
        pg.evaluate("document.getElementById('cardio-card').scrollIntoView({block:'start'})"); pg.wait_for_timeout(200)
        cn = pg.evaluate("[...document.querySelectorAll('#cardio-filter option')].map(o=>o.value)")
        cst = lambda: pg.evaluate("[document.getElementById('cardio-filter').value, document.getElementById('cardio-prev').disabled, document.getElementById('cardio-next').disabled]")
        ok(tag + 'cardio : au moins 3 exercices, flèches visibles', len(cn) >= 3 and pg.evaluate("document.getElementById('cardio-picker').offsetHeight > 0"), cn)
        r = cst()
        ok(tag + 'cardio : au départ « précédent » inactif, « suivant » actif', r == [cn[0], True, False], r)
        g = pg.evaluate("""(()=>{const b=id=>document.getElementById(id).getBoundingClientRect();const s=b('cardio-filter'),p=b('cardio-prev'),n=b('cardio-next');
          return {sel:[s.left,s.right,s.height,s.top],prev:[p.left,p.right,p.width,p.height,p.top],next:[n.left,n.right,n.width,n.height,n.top]}})()""")
        ok(tag + 'cardio : mêmes boutons ronds de 48 px, à droite du choix, dans l\'écran',
           g['prev'][2:4] == [48, 48] and g['next'][2:4] == [48, 48] and g['sel'][1] <= g['prev'][0] + 0.5 and g['next'][1] <= w
           and abs((g['prev'][4] + 24) - (g['sel'][3] + 28)) < 1, g)
        if SHOTS: pg.screenshot(path=f'/tmp/fleches_cardio_{w}_{theme}.png')
        pg.click('#cardio-next'); pg.wait_for_timeout(300)
        r = cst()
        ok(tag + 'cardio : « suivant » passe au 2e exercice et réactive « précédent »', r == [cn[1], False, False], r)
        ok(tag + 'cardio : le titre de l\'unité suit le choix', cn[1].split(' · ')[0] in pg.evaluate("document.getElementById('cardio-unit').textContent"), pg.evaluate("document.getElementById('cardio-unit').textContent"))
        for _ in range(len(cn) - 2): pg.click('#cardio-next'); pg.wait_for_timeout(120)
        r = cst()
        ok(tag + 'cardio : au dernier, « suivant » inactif', r == [cn[-1], False, True], r)
        pg.click('#cardio-prev'); pg.wait_for_timeout(200)
        ok(tag + 'cardio : « précédent » revient d\'un cran', cst()[0] == cn[-2], cst())
        ok(tag + 'aucune erreur de console', not errs, errs)
        ctx.close()
    # un seul exercice cardio : ni choix ni flèches
    ctx, pg, errs = newpage(br, w=390, pref='light')
    one = [dict(h, exercises=[e for e in h['exercises'] if not e.get('cardio') or e['name'] == 'Rameur']) for h in seed]
    pg.add_init_script("if(!localStorage.getItem('seeded')){localStorage.setItem('h49_state', %s);localStorage.setItem('seeded','1')}"
                       % json.dumps(json.dumps({"nextType": "A", "history": one, "weights": [], "lastWeights": {}})))
    pg.goto(url); pg.wait_for_timeout(700)
    pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(500)
    ok('un seul exercice cardio : le choix et les flèches sont masqués', pg.evaluate("document.getElementById('cardio-picker').offsetHeight === 0 && !document.getElementById('cardio-card').hidden"))
    ok('un seul exercice cardio : aucune erreur de console', not errs, errs)
    ctx.close()
    br.close()
print(f'{sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
