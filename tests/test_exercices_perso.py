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
        # muscles choisis sur la silhouette, comptés dans « Muscles travaillés »
        pg.evaluate("closeSheet()")
        ouvrir(pg, 'ajout'); pg.fill('#add-search', 'Essai muscles'); pg.wait_for_timeout(200); pg.click('.perso-create'); pg.click('#perso-form [data-v="Pectoraux"]')
        def toucher(vue, muscle):
            pt = pg.evaluate("""async ([v, m]) => { const img = await muscleImage(`${muscleImagesDir()}${v}/${m}_intense.webp`);
                const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
                const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
                const pts = []; for (let y = 0; y < c.height; y += 3) for (let x = 0; x < c.width / 2; x += 3) if (d[(y * c.width + x) * 4 + 3] > 120) pts.push([x, y]);
                const [x, y] = pts[Math.floor(pts.length / 2)] || [0, 0];
                const el = document.querySelector(`#perso-muscles [data-vue="${v}"]`); el.scrollIntoView({ block: 'center' });
                const r = el.getBoundingClientRect(); return [r.left + x / c.width * r.width, r.top + y / c.height * r.height]; }""", [vue, muscle])
            pg.mouse.click(pt[0], pt[1]); pg.wait_for_timeout(500)
        muscles = lambda: sorted(pg.evaluate("persoForm.muscles"))
        b.ok(tag + 'catégorie : ses muscles allumés', muscles() == ['deltoides_avant', 'pectoraux', 'triceps'], muscles())
        b.ok(tag + 'reste pâli, catégorie nette', pg.locator('#perso-muscles img.perso-pale').count() == 2 and pg.locator('#perso-muscles svg mask image').count() == 3, pg.locator('#perso-muscles svg mask image').count())
        toucher('arriere', 'triceps')
        b.ok(tag + 'toucher : éteint', muscles() == ['deltoides_avant', 'pectoraux'], muscles())
        toucher('arriere', 'triceps')
        b.ok(tag + 'second toucher : rallumé', muscles() == ['deltoides_avant', 'pectoraux', 'triceps'], muscles())
        toucher('arriere', 'grand_dorsal')
        b.ok(tag + 'hors catégorie : sans effet', muscles() == ['deltoides_avant', 'pectoraux', 'triceps'], muscles())
        pg.click('#perso-form [data-v="Bras"]')
        b.ok(tag + 'autre catégorie : ses muscles', muscles() == ['avant_bras', 'biceps', 'triceps'], muscles())
        pg.click('#perso-form [data-v="Pectoraux"]')
        toucher('arriere', 'triceps'); toucher('avant', 'deltoides_avant')
        pg.click('#perso-form [data-v="Pectoraux"]')
        b.ok(tag + 'même catégorie retouchée : choix gardé', muscles() == ['pectoraux'], muscles())
        b.ok(tag + 'silhouette sans débordement', not debordements(pg), debordements(pg))
        pg.click('#sheet-overlay .sheet-actions .btn:not(.btn-secondary)'); pg.wait_for_timeout(300)
        b.ok(tag + 'muscles enregistrés et comptés', pg.evaluate("JSON.stringify(muscleParts('Essai muscles'))") == '{"pectoraux":1}')
        pg.evaluate("closeSheet(); addSheet = null")
        b.ok(tag + 'cinq niveaux', pg.evaluate("[0, 1, 5, 10, 15].map(muscleLevel)") == [None, 'un_peu', 'normal', 'intense', 'max'] and pg.locator('.muscle-legend span').count() == 5)
        # pause réglée et modification après coup
        pg.evaluate("state.customExercises = state.customExercises.filter(c => c.id >= 100000); normalizePrograms()")
        lm = "Landmine un bras debout à genoux"
        pg.evaluate("""([id, n]) => {
            state.history.push({ id: 'h-perso', date: '2026-01-05', programId: state.programs[0].id, sessionKey: 'A', type: 'A', exercises: [{ name: n, exId: id, sets: [{ weight: 40, reps: 10 }] }] });
            state.lastWeights[n] = 40; saveState();
        }""", [cid, lm])
        # séance en cours sur cet exercice : la saisie doit survivre au changement de nom
        pg.evaluate("switchTab('seance'); initWorkoutForm()")
        pg.evaluate('''(n) => { const it = [...document.querySelectorAll('#exercises-list .exercise-item')].find(x => x.dataset.ex === n);
            const w = it.querySelector('.weight-input'); w.value = '47'; w.classList.add('active-input'); saveDraft(); }''', lm)
        pg.evaluate("switchTab('programme'); editProgram(state.programs[0].id)")
        i = pg.evaluate(f"draftSession().exercises.findIndex(e => e.exId === {cid})")
        pg.evaluate(f"openExerciseMenu({i})")
        pg.click('#sheet-overlay [aria-label="Modifier l’exercice"]')
        b.ok(tag + 'saisie figée après une séance', pg.locator('.perso-locked').count() == 1 and pg.locator('#perso-form [data-v="bw"]').count() == 0 and pg.locator('#perso-form [data-v="Cardio"]').count() == 0)
        b.ok(tag + 'pause par défaut affichée', pg.inner_text('.perso-pause-v') == '2:00', pg.inner_text('.perso-pause-v'))
        pg.click('[data-rest="1"]'); pg.click('[data-rest="1"]')
        pg.fill('#perso-name', 'Landmine debout')
        b.ok(tag + 'modification sans débordement', not debordements(pg), debordements(pg))
        pg.click('#sheet-overlay .sheet-actions .btn:not(.btn-secondary)'); pg.wait_for_timeout(300)
        r = pg.evaluate("""(n) => ({ nom: state.history.find(h => h.id === 'h-perso').exercises[0].name, charge: state.lastWeights['Landmine debout'], ancien: n in state.lastWeights,
            rest: restDurationFor('Landmine debout'), force: goalPrescription(exInfo('Landmine debout'), 'force').rest, volet: document.getElementById('sheet-overlay').classList.contains('open') })""", lm)
        b.ok(tag + 'nouveau nom suivi, pause enregistrée', r == {'nom': 'Landmine debout', 'charge': 40, 'ancien': False, 'rest': 150, 'force': 150, 'volet': False}, r)
        saisie = pg.evaluate("(() => { const it = [...document.querySelectorAll('#exercises-list .exercise-item')].find(x => x.dataset.ex === 'Landmine debout'); return it && it.querySelector('.weight-input').value; })()")
        b.ok(tag + 'saisie en cours conservée', saisie == '47', saisie)
        pg.evaluate("openFiche('Landmine debout')")
        pg.click('.fiche-edit-btn')
        b.ok(tag + 'modifiable depuis la fiche', pg.input_value('#perso-name') == 'Landmine debout' and pg.inner_text('.perso-pause-v') == '2:30')
        pg.click('#sheet-overlay .sheet-actions .btn-secondary')
        # fiche saisie par l'usager : « Bien faire », « À éviter », mention ; rien dans le partage
        pg.evaluate("openFiche('Landmine debout')")
        b.ok(tag + 'fiche vide : mention seule', pg.locator('.exf-perso span').count() == 1 and pg.locator('.exf-perso small').count() == 0 and pg.locator('.exf-list').count() == 0)
        pg.click('.fiche-edit-btn')
        pg.fill('#perso-how', 'Dos droit.\n\n  Pousse en soufflant <b>.')
        pg.fill('#perso-avoid', 'Cambrer.')
        pg.click('[data-rest="1"]'); pg.click('[data-rest="-1"]')
        b.ok(tag + 'fiche : texte gardé au redessin', pg.input_value('#perso-avoid') == 'Cambrer.')
        b.ok(tag + 'fiche : saisie sans débordement', not debordements(pg), debordements(pg))
        pg.click('#sheet-overlay .sheet-actions .btn:not(.btn-secondary)'); pg.wait_for_timeout(300)
        pg.evaluate("openFiche('Landmine debout')")
        b.ok(tag + 'fiche affichée', pg.locator('.exf-list:not(.avoid) li').all_inner_texts() == ['Dos droit.', 'Pousse en soufflant <b>.'] and pg.locator('.exf-list.avoid li').all_inner_texts() == ['Cambrer.'] and pg.locator('.exf-perso small').count() == 1, pg.locator('.exf-list li').all_inner_texts())
        b.ok(tag + 'fiche sans débordement', not debordements(pg), debordements(pg))
        pg.evaluate("closeFiche(); normalizePrograms()")
        b.ok(tag + 'fiche relue', pg.evaluate("exInfo('Landmine debout').avoid") == 'Cambrer.')
        b.ok(tag + 'fiche non partagée', pg.evaluate("(async () => (await decodeProgram(await encodeProgram(getActiveProgram()))).custom.every(c => !c.how && !c.avoid))()"))
        b.ok(tag + 'catalogue : pas de mention', pg.evaluate("!ficheHtml(exInfo('Squat')).includes('exf-perso')"))
        recu = pg.evaluate("(async () => decodeProgram(await encodeProgram(getActiveProgram())))()")
        b.ok(tag + 'partage : pause jointe', any(c.get('rest') == 150 for c in recu['custom']), recu['custom'])
        b.ok(tag + 'catalogue : pas de « Modifier »', pg.evaluate("!ficheHtml(exInfo('Squat')).includes('fiche-edit-btn')"))
        # menu ⋮ : réattribuer et supprimer
        pg.evaluate("() => { closeSheet(); delete window.__askHook; }")
        def menu(ex_id):
            pg.evaluate("closeSheet(); switchTab('programme'); editProgram(state.programs[0].id)")
            pg.evaluate(f"openExerciseMenu(draftSession().exercises.findIndex(e => e.exId === {ex_id}))")
            pg.wait_for_timeout(400)
        def ok_ask():
            pg.wait_for_timeout(300); pg.click('#ask-overlay [data-ask="ok"]'); pg.wait_for_timeout(400)
        def seed(name, new_id):
            pg.evaluate("""([n, id]) => { const c = { id, name: n, group: 'Épaules', mode: 'weight' }; state.customExercises = [...(state.customExercises || []), c]; registerCustomExercise(c);
                state.programs[0].sessions[0].exercises.push({ exId: id, sets: 3 });
                state.history.push({ id: 'h' + id, date: '2026-02-01', programId: state.programs[0].id, sessionKey: 'A', type: 'A', exercises: [{ name: n, exId: id, sets: [{ weight: 20, reps: 10 }] }] });
                state.lastWeights[n] = 20; saveState(); }""", [name, new_id])
        cible = pg.evaluate("exInfo('Militaire haltères').id")
        presse = pg.evaluate("exInfo('Presse à cuisses').id")
        menu(presse)
        b.ok(tag + 'catalogue avec séances : « Réattribuer », pas de « Supprimer »', pg.locator('#sheet-overlay [aria-label="Réattribuer les séances"]').count() == 1 and pg.locator('#sheet-overlay .ex-tile').count() == 1)
        neuf = pg.evaluate("(() => { const e = CATALOGUE.find(e => !e.cardio && !e.custom && !sessionsWith(e.name) && !state.programs[0].sessions[0].exercises.some(x => x.exId === e.id)); state.programs[0].sessions[0].exercises.push({ exId: e.id, sets: 3 }); return e.id; })()")
        menu(neuf)
        b.ok(tag + 'sans séance : pas de « Réattribuer »', pg.locator('#sheet-overlay [aria-label="Réattribuer les séances"]').count() == 0)
        seed('Essai un', 100101)
        menu(100101)
        b.ok(tag + 'menu d\'un exercice créé', pg.locator('#sheet-overlay .ex-act').count() == 4 and pg.locator('#sheet-overlay .ex-tile').count() == 2 and not debordements(pg), debordements(pg))
        pg.click('#sheet-overlay [aria-label="Réattribuer les séances"]'); ok_ask()
        pg.fill('#reassign-search', 'militaire halt'); pg.click('#reassign-list .add-item >> nth=0'); ok_ask()
        r = pg.evaluate("""([c]) => ({ nom: state.history.find(h => h.id === 'h100101').exercises[0].name, reste: !!(state.customExercises || []).find(x => x.id === 100101),
            prog: state.programs[0].sessions[0].exercises.some(e => e.exId === 100101), cible: state.programs[0].sessions[0].exercises.some(e => e.exId === c), charge: 'Essai un' in state.lastWeights })""", [cible])
        b.ok(tag + 'réattribution : séances, programmes, charges', r == {'nom': 'Militaire haltères', 'reste': False, 'prog': False, 'cible': True, 'charge': False}, r)
        # liste de réattribution : toute la musculation, exercices créés compris
        n = pg.evaluate("(() => { const s = exInfo('Tractions'); const l = reassignTargets(s); return [l.length, CATALOGUE.filter(e => !e.cardio && !e.hidden).length - 1, l.some(e => e.custom)]; })()")
        b.ok(tag + 'liste de réattribution complète', n[0] == n[1] and n[2], n)
        # réattribuer : seulement la séance ouverte
        seed('Essai deux séances', 100110)
        pg.evaluate("""() => { state.programs[0].sessions[1].exercises.push({ exId: 100110, sets: 3 });
            state.history.push({ id: 'hB', date: '2026-02-03', programId: state.programs[0].id, sessionKey: 'B', type: 'B', exercises: [{ name: 'Essai deux séances', exId: 100110, sets: [{ weight: 30, reps: 8 }] }] }); saveState(); }""")
        menu(100110)
        pg.click('#sheet-overlay [aria-label="Réattribuer les séances"]'); ok_ask()
        pg.fill('#reassign-search', 'militaire halt'); pg.click('#reassign-list .add-item >> nth=0'); ok_ask()
        r = pg.evaluate("""() => ({ a: state.history.find(h => h.id === 'h100110').exercises[0].name, b: state.history.find(h => h.id === 'hB').exercises[0].name,
            progA: state.programs[0].sessions[0].exercises.some(e => e.exId === 100110), progB: state.programs[0].sessions[1].exercises.some(e => e.exId === 100110),
            reste: !!state.customExercises.find(x => x.id === 100110), charge: state.lastWeights['Essai deux séances'] })""")
        b.ok(tag + 'réattribution : seulement la séance ouverte', r == {'a': 'Militaire haltères', 'b': 'Essai deux séances', 'progA': False, 'progB': True, 'reste': True, 'charge': 30}, r)
        pg.evaluate("closeSheet()")
        for k, choix, nid in ((1, 'Les garder', 100102), (2, 'Les effacer', 100103), (3, 'Les transférer', 100104)):
            nom = f'Essai {k + 1}'
            seed(nom, nid); menu(nid)
            pg.click('#sheet-overlay .ex-tile:has-text("Supprimer")'); pg.wait_for_timeout(300)
            pg.click(f'#delete-choices .aide-row:has-text("{choix}")')
            if k == 1: b.ok(tag + 'volet de suppression sans débordement', not debordements(pg), debordements(pg))
            ok_ask()
            if choix == 'Les transférer':
                pg.click('#reassign-list .add-item >> nth=0'); ok_ask()
            r = pg.evaluate("""([n, id]) => { const h = state.history.find(h => h.id === 'h' + id); const c = (state.customExercises || []).find(x => x.id === id);
                return { seance: h ? h.exercises[0].name : null, fiche: c ? !!c.hidden : null, prog: state.programs[0].sessions.some(s => s.exercises.some(e => e.exId === id)) }; }""", [nom, nid])
            if choix == 'Les garder':
                b.ok(tag + 'supprimer en gardant', r == {'seance': nom, 'fiche': True, 'prog': False}, r)
                pg.evaluate("closeSheet(); editProgram(state.programs[0].id); openAddExercise()")
                pg.fill('#add-search', nom); pg.wait_for_timeout(200)
                b.ok(tag + 'supprimé : plus proposé, recréable', pg.locator(f'#add-list .add-item[data-id="{nid}"]').count() == 0 and pg.locator('.perso-create').count() == 1)
                pg.click('.perso-create'); pg.click('#sheet-overlay .sheet-actions .btn:not(.btn-secondary)'); pg.wait_for_timeout(300)
                b.ok(tag + 'il revient avec sa fiche', pg.evaluate(f"!state.customExercises.find(x => x.id === {nid}).hidden && addSheet.selected.has({nid})"))
            elif choix == 'Les effacer':
                b.ok(tag + 'supprimer en effaçant', r == {'seance': None, 'fiche': None, 'prog': False}, r)
            else:
                b.ok(tag + 'supprimer en transférant', r['seance'] not in (None, nom) and r['fiche'] is None and not r['prog'], r)
        pg.evaluate("closeSheet()")
        b.ok(tag + 'pas d\'erreur', not errs, errs)
        ctx.close()
    br.close()
sys.exit(b.fin())
