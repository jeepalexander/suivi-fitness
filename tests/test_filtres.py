"""1.8.183 : tous les filtres de Progression sont mémorisés (période, programme, poids/cardio, exercice, cardio, charge/volume)."""
import json, sys
from harness import *

res = []
def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:300])

def sess(i, d, t, name, cardio=False):
    ex = {"name": name, "sets": [{"weight": 50, "reps": 10}], "maxWeight": 50, "totalVolume": 500}
    return {"id": 800 + i, "date": d, "type": t, "isDeload": False, "tonnage": 500, "duration": "40 min", "exercises": [ex]}
hist = [sess(0, '2026-11-10', 'A', 'Presse à cuisses'), sess(1, '2026-11-17', 'A', 'Développé couché'), sess(2, '2026-12-01', 'A', 'Presse à cuisses')]

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    ctx, pg, errs = newpage(br, 390, 844)
    pg.add_init_script("if(!localStorage.getItem('seeded')){localStorage.setItem('h49_state', %s);localStorage.setItem('seeded','1')}"
                       % json.dumps(json.dumps({"nextType": "A", "history": hist, "weights": [], "lastWeights": {}})))
    def ouvre():
        pg.goto(base + 'index.html'); pg.wait_for_timeout(800)
        pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(600)
    ouvre()
    ok('au départ : Mois, poids, exercice par défaut, charge max',
       pg.evaluate("statsPeriod") == 'month' and pg.evaluate("heroMode") == 'weight' and pg.evaluate("currentExMetricMode") == 'max')
    pg.click('#period-bar [data-period=year]'); pg.wait_for_timeout(300)
    pg.click('[data-hero=cardio]'); pg.wait_for_timeout(300)
    pg.click('[data-hero=weight]'); pg.wait_for_timeout(300)
    pg.evaluate("setStatsScope('all')"); pg.wait_for_timeout(300)
    pg.select_option('#exercise-filter', 'Développé couché'); pg.evaluate("renderExerciseChart()"); pg.wait_for_timeout(200)
    pg.click('#btn-mode-vol'); pg.wait_for_timeout(300)
    pg.click('[data-hero=cardio]'); pg.wait_for_timeout(300)
    ouvre()
    ok('période Année retrouvée', pg.evaluate("statsPeriod") == 'year' and pg.evaluate("document.querySelector('#period-bar [data-period=year]').classList.contains('active')"))
    ok('bloc violet : Cardio retrouvé', pg.evaluate("heroMode") == 'cardio' and pg.evaluate("document.querySelector('[data-hero=cardio]').classList.contains('active')"))
    ok('programme : « Tous » retrouvé', pg.evaluate("currentStatsScope()") == 'all')
    ok('exercice choisi retrouvé', pg.evaluate("document.getElementById('exercise-filter').value") == 'Développé couché', pg.evaluate("document.getElementById('exercise-filter').value"))
    ok('mode Volume retrouvé, bouton allumé', pg.evaluate("currentExMetricMode") == 'volume' and pg.evaluate("document.getElementById('btn-mode-vol').classList.contains('active') && !document.getElementById('btn-mode-max').classList.contains('active')"))
    pg.evaluate("localStorage.setItem('h49_filtres', JSON.stringify({scope:'inexistant', exercise:'Truc inconnu', hero:'n'}))")
    ouvre()
    ok('valeurs mémorisées devenues invalides : retour aux valeurs par défaut sans erreur',
       pg.evaluate("currentStatsScope()") != 'inexistant' and pg.evaluate("heroMode") == 'weight' and pg.evaluate("!!document.getElementById('exercise-filter').value") and not errs, errs)
    ctx.close(); br.close()
print(f'{sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
