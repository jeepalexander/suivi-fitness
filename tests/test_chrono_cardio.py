"""1.8.202 : chrono des exercices tenus (plein écran, décompte, 2e côté, report, volet) ; plus de chrono sur les machines."""
import json
from harness import *

res = []


def check(name, ok, extra=''):
    ok = bool(ok); res.append(ok)
    print(('OK   ' if ok else 'ÉCHEC'), name, extra)


SETUP = """(()=>{const s=state.programs[0].sessions[0];
  s.exercises=['Gainage latéral','Planche','Corde à sauter','Rameur'].map(n=>({exId:CATALOGUE.find(e=>e.name===n).id,sets:2}));
  normalizePrograms();saveState();switchTab('programme');setProgramView('home');switchTab('seance');})()"""
ITEM = '#exercises-list .exercise-item[data-ex="%s"]'
OUVRE = "(()=>{manualOpenExercise=%d;refreshExerciseStates()})()"


with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    for scheme in ('light', 'dark'):
        ctx, pg, errs = newpage(br, 360, 740, scheme=scheme, pref=scheme)
        pg.on('dialog', lambda d: d.accept())
        pg.goto(base + 'index.html'); pg.wait_for_timeout(800)
        pg.evaluate("switchTab('seance')"); pg.evaluate(SETUP); pg.wait_for_timeout(500)
        tag = f'[{scheme}] '
        side, plank, rope, row = (ITEM % n for n in ('Gainage latéral', 'Planche', 'Corde à sauter', 'Rameur'))
        val = lambda it, i=0: pg.input_value(f'{it} .weight-input >> nth={i}')
        recule = lambda s: (pg.evaluate(f'hold.start-={s}*1000'), pg.wait_for_timeout(300))
        depart = lambda: pg.wait_for_function("() => hold && hold.phase === 'run'", timeout=6000)
        pg.evaluate(OUVRE % 0); pg.wait_for_timeout(300)
        check(tag + 'gélule : « Démarrer », champ vide et caché', pg.is_visible(f'{side} .hold-go >> nth=0') and not pg.is_visible(f'{side} .weight-input >> nth=0') and val(side) == '')
        check(tag + 'aucune pastille chrono dans la séance', pg.locator('.cardio-chrono').count() == 0)
        pg.click(f'{side} .btn-check-set >> nth=0'); pg.wait_for_timeout(200)
        check(tag + 'coche sans temps : volet, série non cochée', pg.is_visible('#hold-menu [data-menu="redo"]') and pg.locator(f'{side} .set-row.done').count() == 0)
        pg.click('#hold-menu [data-menu="close"]')
        pg.click(f'{side} .hold-go >> nth=0'); pg.wait_for_timeout(200)
        check(tag + 'plein écran : décompte à 3, côté 1 sur 2', pg.inner_text('.hold-count') == '3' and pg.inner_text('.hold-side') == 'Côté 1 sur 2')
        pg.click('[data-hold="cancel"]'); pg.wait_for_timeout(200)
        check(tag + 'annuler le décompte : réglage, rien d\'inscrit', pg.is_visible('[data-hold="go"]') and val(side) == '')
        pg.click('[data-hold="step"][data-v="60"]'); d = pg.evaluate('hold.duration'); pg.click('[data-hold="plus"]')
        check(tag + 'pas de 1 min : + ajoute 60 s', pg.evaluate('hold.duration') == d + 60)
        pg.click('[data-hold="minus"]'); pg.click('[data-hold="step"][data-v="15"]')
        pg.click('[data-hold="go"]'); depart()
        check(tag + 'rien ne déborde à 360 px', pg.evaluate("(()=>{const s=document.getElementById('hold-screen');return s.scrollWidth<=s.clientWidth&&s.scrollHeight<=s.clientHeight+1})()"))
        recule(200)
        fmt = '%d:%02d' % divmod(d, 60)
        check(tag + 'côté 1 fini : temps inscrit, « Lancer le côté 2 »', pg.is_visible('[data-hold="side2"]') and val(side) == fmt, val(side))
        check(tag + 'côté 1 fini : série pas encore cochée', pg.locator(f'{side} .set-row.done').count() == 0)
        pg.click('[data-hold="side2"]'); depart(); recule(12)
        pg.click('[data-hold="pause"]'); pg.click('#hold-screen [data-hold="close"]'); pg.wait_for_timeout(200)
        check(tag + 'côté 2 arrêté à 12 s : le plus court est gardé, série non cochée', val(side) == '0:12' and pg.locator(f'{side} .set-row.done').count() == 0, val(side))
        check(tag + 'série 2 : toujours « Démarrer »', val(side, 1) == '' and pg.is_visible(f'{side} .hold-go >> nth=1'))
        pg.click(f'{side} .weight-input >> nth=0'); pg.wait_for_timeout(200)
        check(tag + 'temps inscrit touché : Refaire / Corriger / Fermer', pg.inner_text('#hold-menu .sheet').count('Refaire') == 1 and 'Corriger le temps' in pg.inner_text('#hold-menu .sheet'))
        pg.click('#hold-menu [data-menu="redo"]'); pg.wait_for_timeout(200); pg.click('[data-hold="cancel"]'); pg.click('#hold-screen [data-hold="close"]')
        check(tag + 'refaire puis annuler : ancien temps gardé', val(side) == '0:12')
        pg.click(f'{side} .weight-input >> nth=0'); pg.click('#hold-menu [data-menu="edit"]'); pg.keyboard.type('0:33'); pg.keyboard.press('Tab')
        check(tag + 'corriger le temps à la main', val(side) == '0:33', val(side))
        pg.click(f'{side} .btn-check-set >> nth=0'); pg.wait_for_timeout(300)
        check(tag + 'validation avec le temps', pg.locator(f'{side} .set-row.done').count() == 1)
        pg.reload(); pg.wait_for_timeout(800); pg.evaluate("switchTab('seance')"); pg.wait_for_timeout(500)
        check(tag + 'rechargement : 0:33 gardé, série 2 sans temps', val(side) == '0:33' and val(side, 1) == '', (val(side), val(side, 1)))
        pg.evaluate(OUVRE % 2); pg.wait_for_timeout(300)
        pg.click(f'{rope} .hold-go'); depart()
        check(tag + 'corde à sauter : un seul côté', pg.inner_text('.hold-side') == '')
        recule(900)
        check(tag + 'fin : « Terminé » et temps inscrit', pg.inner_text('.hold-side') == 'Terminé' and val(rope) != '', val(rope))
        check(tag + 'fin du chrono : série validée d\'office', pg.locator(f'{rope} .set-row.done').count() == 1)
        pg.click('#hold-screen [data-hold="close"]'); pg.wait_for_timeout(200)
        pg.evaluate(OUVRE % 3); pg.wait_for_timeout(300)
        pg.fill(f'{row} .weight-input', '1:45'); pg.fill(f'{row} .reps-input', '500' if not pg.evaluate("distanceInKm('Rameur')") else '0.5')
        pg.click(f'{row} .btn-check-set'); pg.wait_for_timeout(200); pg.evaluate(OUVRE % 3); pg.wait_for_timeout(300)
        check(tag + 'rameur validé : cadence affichée', pg.is_visible(f'{row} .cardio-cadence'))
        pg.evaluate("document.getElementById('workout-form').requestSubmit()"); pg.wait_for_timeout(400)
        pg.wait_for_timeout(400)
        h = next((x['exercises'] for x in json.loads(pg.evaluate("localStorage.getItem('h49_state')"))['history'] if any(e['name'] == 'Gainage latéral' for e in x['exercises'])), [])
        got = {e['name']: [s.get('seconds') for s in e['sets']] for e in h}
        check(tag + 'séance enregistrée : seuls les temps validés', got.get('Gainage latéral') == [33] and got.get('Rameur') == [105] and 'Planche' not in got, got)
        check(tag + 'aucune erreur JavaScript', not errs, errs)
        ctx.close()
    br.close()

print(f'\n{sum(res)}/{len(res)} contrôles réussis')
sys.exit(0 if all(res) else 1)
