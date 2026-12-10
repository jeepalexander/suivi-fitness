"""Pause d'un cardio sur mesure (1.8.194, co-auteur : Claude) : champ « Pause » aussi pour le cardio, 1:00 proposée,
enregistrée, appliquée par le chrono de repos, conservée à la modification et au partage ; ancien cardio sans réglage : 1:30."""
import sys
from harness import Srv, newpage, sync_playwright, ouvrir, debordements, Bilan

CHERCHE = "(n) => { const i = document.getElementById('add-search'); i.value = n; i.dispatchEvent(new Event('input')); }"
b = Bilan()

with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for w, theme in ((390, 'light'), (360, 'dark')):
        tag = f'[{w} {theme}] '
        ctx, pg, errs = newpage(br, w=w, h=844, scheme=theme, pref=theme)
        pg.goto(url); pg.wait_for_timeout(600)
        ouvrir(pg, 'ajout')
        pg.evaluate(CHERCHE, 'Aquabike zen')
        pg.click('.perso-create')
        pg.click('#perso-form [data-v="Cardio"]')
        b.ok(tag + 'cardio : champ « Pause » présent, 1:00 proposée', pg.locator('.perso-pause').count() == 1 and pg.inner_text('.perso-pause-v') == '1:00', pg.inner_text('.perso-pause-v') if pg.locator('.perso-pause').count() else 'absent')
        b.ok(tag + 'formulaire cardio sans débordement', not debordements(pg), debordements(pg))
        pg.click('[data-rest="1"]'); pg.click('[data-rest="1"]')
        b.ok(tag + 'pas de 15 s', pg.inner_text('.perso-pause-v') == '1:30', pg.inner_text('.perso-pause-v'))
        pg.click('#sheet-overlay .sheet-actions .btn:not(.btn-secondary)'); pg.wait_for_timeout(300)
        r = pg.evaluate("(() => { const c = state.customExercises.find(x => x.name === 'Aquabike zen'); return { rest: c.rest, chrono: restDurationFor('Aquabike zen') }; })()")
        b.ok(tag + 'pause enregistrée et appliquée au chrono', r == {'rest': 90, 'chrono': 90}, r)
        # nouveau cardio laissé tel quel : 1:00 enregistrée (et non les 90 s par défaut)
        pg.evaluate(CHERCHE, 'Qigong marché'); pg.click('.perso-create')
        pg.click('#perso-form [data-v="Cardio"]')
        pg.click('#sheet-overlay .sheet-actions .btn:not(.btn-secondary)'); pg.wait_for_timeout(300)
        r = pg.evaluate("(() => ({ rest: state.customExercises.find(x => x.name === 'Qigong marché').rest, chrono: restDurationFor('Qigong marché') }))()")
        b.ok(tag + 'cardio non réglé : 1:00 enregistrée', r == {'rest': 60, 'chrono': 60}, r)
        # ancien cardio (sans pause enregistrée) : le formulaire affiche la pause par défaut de l'app, 1:30, sans la changer
        pg.evaluate("""() => { state.customExercises.push({ id: 123457, name: 'Ancien cardio', group: 'Cardio', mode: 'time' }); normalizePrograms(); saveState(); }""")
        pg.evaluate("openFiche('Ancien cardio')"); pg.click('.fiche-edit-btn')
        b.ok(tag + 'ancien cardio : 1:30 affichée', pg.inner_text('.perso-pause-v') == '1:30', pg.inner_text('.perso-pause-v'))
        pg.click('#sheet-overlay .sheet-actions .btn-secondary')
        # partage et sauvegarde
        pg.evaluate("""() => { const p = getActiveProgram(); const s = p.sessions[0]; s.exercises.push({ exId: CATALOGUE.find(e => e.name === 'Aquabike zen').id, sets: 1 }); }""")
        recu = pg.evaluate("(async () => decodeProgram(await encodeProgram(getActiveProgram())))()")
        b.ok(tag + 'partage : pause du cardio jointe', any(c.get('rest') == 90 and c['group'] == 'Cardio' for c in recu['custom']), recu['custom'])
        garde = pg.evaluate("window.sanitizeImportedState(JSON.parse(JSON.stringify(state))).customExercises.filter(c => c.group === 'Cardio').map(c => c.rest)")
        b.ok(tag + 'import : pause du cardio conservée, hors limites ignorée', garde[:2] == [90, 60], garde)
        b.ok(tag + 'pause hors limites ignorée', pg.evaluate("cleanCustomExercise({ id: 100001, name: 'X', group: 'Cardio', mode: 'time', rest: 9999 }).rest") is None)
        b.ok(tag + 'pas d\'erreur', not errs, errs)
        ctx.close()
    br.close()
sys.exit(b.fin())
