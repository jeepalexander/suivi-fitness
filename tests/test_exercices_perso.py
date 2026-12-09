"""Exercices personnalisés (co-auteur : Claude) : création depuis la recherche, saisie, progression, partage, sauvegarde."""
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
        pg.evaluate(CHERCHE, 'Squat')
        b.ok(tag + 'nom existant : pas de « Créer »', pg.locator('.perso-create').count() == 0)
        pg.evaluate(CHERCHE, "Landmine d'un <b>côté\"")
        pg.click('.perso-create')
        b.ok(tag + 'nom assaini', pg.input_value('#perso-name') == 'Landmine d’un bcôté', pg.input_value('#perso-name'))
        pg.fill('#perso-name', 'Landmine un bras debout à genoux')
        pg.evaluate('() => { window.__msg = []; window.__askHook = o => { window.__msg.push(o.title); return true; }; }')
        pg.click('#sheet-overlay .sheet-actions .btn:not(.btn-secondary)')
        b.ok(tag + 'sans catégorie : message', pg.evaluate('window.__msg') == ['Il manque la catégorie'], pg.evaluate('window.__msg'))
        pg.click('#perso-form [data-v="Épaules"]')
        box = pg.locator('#perso-form [role="checkbox"]')
        b.ok(tag + 'case polyarticulaire décochée', box.get_attribute('aria-checked') == 'false')
        box.click()
        b.ok(tag + 'case cochée', pg.locator('#perso-form [role="checkbox"]').get_attribute('aria-checked') == 'true')
        b.ok(tag + 'formulaire sans débordement', not debordements(pg), debordements(pg))
        pg.click('#sheet-overlay .sheet-actions .btn:not(.btn-secondary)')
        custom = pg.evaluate('state.customExercises')
        b.ok(tag + 'enregistré', len(custom) == 1 and custom[0]['poly'] and custom[0]['group'] == 'Épaules', custom)
        cid = custom[0]['id']
        b.ok(tag + 'coché dans la liste', pg.locator(f'.add-item.on[data-id="{cid}"]').count() == 1)
        pg.click('.add-chips [data-f="Polyarticulaires"]')
        b.ok(tag + 'dans le filtre Polyarticulaires', pg.locator(f'.add-item[data-id="{cid}"]').count() == 1)

        # cardio
        pg.click('.add-chips [data-f="Cardio"]')
        pg.evaluate(CHERCHE, 'Kayak')
        pg.click('.perso-create')
        b.ok(tag + 'cardio : pas de case polyarticulaire', pg.locator('#perso-form [role="checkbox"]').count() == 0)
        pg.click('#perso-form [data-v="pacekm"]')
        pg.click('#sheet-overlay .sheet-actions .btn:not(.btn-secondary)')
        kayak = pg.evaluate("state.customExercises.find(c => c.name === 'Kayak')")
        b.ok(tag + 'cardio enregistré', kayak and kayak['mode'] == 'dist' and kayak['unit'] == 'pacekm', kayak)
        pg.click('#add-actions .btn:not(.btn-danger)'); pg.wait_for_timeout(300)
        pg.click('#ed-save')
        pg.wait_for_timeout(500)

        # après rechargement : toujours là, saisissable dans la séance
        pg.reload(); pg.wait_for_timeout(900)
        b.ok(tag + 'toujours au catalogue après rechargement', pg.evaluate(f'!!CATALOGUE_BY_ID[{cid}] && !!CATALOGUE_BY_ID[{kayak["id"]}]'))
        pg.evaluate("switchTab('programme'); setProgramView('home'); switchTab('seance'); document.querySelectorAll('.ex-toggle').forEach(x => { if (x.getAttribute('aria-expanded') !== 'true') toggleExercise(x) })")
        pg.wait_for_timeout(400)
        texte = pg.inner_text('#tab-seance')
        b.ok(tag + 'dans la séance', 'Landmine un bras' in texte and 'Kayak' in texte, texte[:200])
        coupes = pg.evaluate("[...document.querySelectorAll('.ex-name')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)")
        b.ok(tag + 'noms jamais coupés dans la séance', not coupes, coupes)
        b.ok(tag + 'séance sans débordement', not debordements(pg), debordements(pg))

        # partage : l'exercice part avec le programme
        recu = pg.evaluate("(async () => decodeProgram(await encodeProgram(getActiveProgram())))()")
        b.ok(tag + 'partage : exercices joints', recu and sorted(c['name'] for c in recu['custom']) == ['Kayak', 'Landmine un bras debout à genoux'], recu and recu.get('custom'))
        code = pg.evaluate("(async () => encodeProgram(getActiveProgram()))()")
        c2, autre, e2 = newpage(br, w=w, h=844)
        autre.goto(url); autre.wait_for_timeout(600)
        autre.evaluate("async (c) => { await receiveProgramCode(c); addReceivedProgram(); }", code)
        autre.wait_for_timeout(300)
        b.ok(tag + 'reçu sur un autre téléphone', autre.evaluate("(state.customExercises || []).length === 2 && getPrograms().slice(-1)[0].sessions.some(s => s.exercises.some(e => exInfo(e.exId).name === 'Kayak'))"))
        b.ok(tag + 'pas d\'erreur (réception)', not e2, e2); c2.close()

        # sauvegarde trafiquée : fiches vérifiées à la relecture
        pg.evaluate("state.customExercises.push({id: 5, name: 'x', group: 'Dos'}, {id: 200000, name: 'toString', group: 'Dos'}, {id: 200001, name: '<img src=x>', group: 'Faux'}); normalizePrograms()")
        b.ok(tag + 'fiches invalides écartées', pg.evaluate('state.customExercises.length') == 2)
        b.ok(tag + 'pas d\'erreur', not errs, errs)
        ctx.close()
    br.close()
sys.exit(b.fin())
